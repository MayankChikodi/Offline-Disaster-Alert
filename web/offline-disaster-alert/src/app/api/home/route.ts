import { NextRequest, NextResponse } from "next/server";
import axios from "axios";
import mongoose from "mongoose";
import { connect } from "@/dbConfig/dbconfig";
import User from "@/models/userModel";
import type {
  FinalOutput,
  HazardLevel,
  MLInput,
  ZoneInput,
} from "@/types/disaster";

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function validateMLInput(body: unknown): {
  valid: boolean;
  data?: MLInput;
  error?: string;
} {
  if (!body || typeof body !== "object") {
    return { valid: false, error: "Request body must be a JSON object." };
  }

  const raw = body as Record<string, unknown>;
  if (typeof raw.region_id !== "string" || raw.region_id.trim().length === 0) {
    return { valid: false, error: "region_id must be a non-empty string." };
  }

  if (!Array.isArray(raw.zones) || raw.zones.length === 0) {
    return {
      valid: false,
      error: "zones must be a non-empty array of zone objects.",
    };
  }

  const normalizedZones: ZoneInput[] = [];
  for (let i = 0; i < raw.zones.length; i++) {
    const z = raw.zones[i] as Record<string, unknown> | null;
    if (!z || typeof z !== "object") {
      return { valid: false, error: `zones[${i}] must be an object.` };
    }

    if (typeof z.zone_id !== "string" || z.zone_id.trim().length === 0) {
      return {
        valid: false,
        error: `zones[${i}].zone_id must be a non-empty string.`,
      };
    }

    const slope = Number(z.slope_deg);
    const elevation = Number(z.elevation_m);
    const rainfall = Number(z.avg_daily_monsoon_rainfall_mm);

    if (!isFiniteNumber(slope)) {
      return {
        valid: false,
        error: `zones[${i}].slope_deg must be a valid number.`,
      };
    }
    if (!isFiniteNumber(elevation)) {
      return {
        valid: false,
        error: `zones[${i}].elevation_m must be a valid number.`,
      };
    }
    if (!isFiniteNumber(rainfall)) {
      return {
        valid: false,
        error: `zones[${i}].avg_daily_monsoon_rainfall_mm must be a valid number.`,
      };
    }

    normalizedZones.push({
      zone_id: z.zone_id.trim(),
      slope_deg: slope,
      elevation_m: elevation,
      avg_daily_monsoon_rainfall_mm: rainfall,
    });
  }

  return {
    valid: true,
    data: {
      region_id: raw.region_id.trim(),
      zones: normalizedZones,
    },
  };
}

function isValidFinalOutput(data: unknown): data is FinalOutput {
  if (!data || typeof data !== "object") return false;
  const d = data as Record<string, unknown>;
  return Boolean(
    d.output_1 &&
      typeof d.output_1 === "object" &&
      d.output_2 &&
      typeof d.output_2 === "object" &&
      d.output_3 &&
      typeof d.output_3 === "object"
  );
}

function scoreToHazard(score: number): HazardLevel {
  if (score >= 0.7) return "high";
  if (score >= 0.4) return "moderate";
  return "low";
}

function generateMockMLOutput(input: MLInput): FinalOutput {
  const scoredZones = input.zones.map((z) => {
    const slopeFactor = Math.min(Math.max(z.slope_deg / 60, 0), 1);
    const rainFactor = Math.min(
      Math.max(z.avg_daily_monsoon_rainfall_mm / 30, 0),
      1
    );
    const elevFactor = Math.min(Math.max(z.elevation_m / 3000, 0), 1);
    const rawScore = 0.5 * slopeFactor + 0.35 * rainFactor + 0.15 * elevFactor;
    const susceptibility_score = Number(
      Math.min(Math.max(rawScore, 0.05), 0.99).toFixed(2)
    );
    return {
      zone: z,
      susceptibility_score,
      hazard_level: scoreToHazard(susceptibility_score),
    };
  });

  const maxScore = Math.max(...scoredZones.map((z) => z.susceptibility_score));
  const regional_hazard_level = scoreToHazard(maxScore);

  const villages = scoredZones
    .map((item) => {
      const impact_score = Number(
        Math.min(item.susceptibility_score * 100, 99).toFixed(1)
      );
      const access_difficulty = Number(
        Math.min(
          (item.zone.slope_deg / 50) * 0.7 + (item.zone.elevation_m / 3000) * 0.3,
          1
        ).toFixed(2)
      );
      return {
        zone_id: item.zone.zone_id,
        village: `${item.zone.zone_id}_VILLAGE`,
        hazard_level: item.hazard_level,
        impact_score,
        access_difficulty,
        access_roads: [`${item.zone.zone_id}_MAIN_RD`, `${input.region_id}_HIGHWAY`],
      };
    })
    .sort((a, b) => b.impact_score - a.impact_score);

  const mostAffected = villages[0];
  const priority_order = villages.map((v) => v.village);

  return {
    output_1: {
      region_id: input.region_id,
      zones: scoredZones.map((s) => ({
        zone_id: s.zone.zone_id,
        susceptibility_score: s.susceptibility_score,
        hazard_level: s.hazard_level,
      })),
      regional_hazard_level,
      message: `Mock assessment for region ${input.region_id}: overall hazard is ${regional_hazard_level}.`,
    },
    output_2: {
      region_id: input.region_id,
      most_affected_village: mostAffected.village,
      villages,
    },
    output_3: {
      region_id: input.region_id,
      priority_order,
      first_priority_access_roads: mostAffected.access_roads,
      message: `Prioritize ${mostAffected.village} via ${mostAffected.access_roads.join(", ")}.`,
    },
  };
}

async function callMLModel(
  payload: MLInput
): Promise<{ output: FinalOutput; source: "live" | "mock" }> {
  const mlUrl = process.env.ML_MODEL_URL?.trim();

  if (!mlUrl) {
    console.warn(
      "ML_MODEL_URL is not set; using mock ML output until ML service is connected."
    );
    return { output: generateMockMLOutput(payload), source: "mock" };
  }

  try {
    const response = await axios.post<FinalOutput>(mlUrl, payload, {
      headers: { "Content-Type": "application/json" },
      timeout: 15000,
    });

    if (!isValidFinalOutput(response.data)) {
      throw new Error(
        "ML service returned an unexpected payload shape (missing output_1, output_2, or output_3)."
      );
    }

    return { output: response.data, source: "live" };
  } catch (err) {
    if (axios.isAxiosError(err) && !err.response) {
      console.warn(
        `ML service unreachable at ${mlUrl} (${err.code ?? err.message}); falling back to mock ML output.`
      );
      return { output: generateMockMLOutput(payload), source: "mock" };
    }
    throw err;
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validation = validateMLInput(body);

    if (!validation.valid || !validation.data) {
      return NextResponse.json(
        { success: false, error: validation.error },
        { status: 400 }
      );
    }

    const inputData = validation.data;
    const { output, source } = await callMLModel(inputData);

    await connect();

    const savedRecord = await User.create({
      region_id: inputData.region_id,
      zones: inputData.zones,
      output_1: output.output_1,
      output_2: output.output_2,
      output_3: output.output_3,
      ml_source: source,
    });

    const storedRecord = await User.findById(savedRecord._id).lean();
    if (!storedRecord) {
      throw new Error("Record was created but could not be read back from MongoDB.");
    }

    return NextResponse.json(
      {
        success: true,
        data: storedRecord,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/home error:", error);
    if (axios.isAxiosError(error) && error.response) {
      const status = error.response.status;
      const data = error.response.data as
        | { detail?: string; error?: string }
        | undefined;
      const detail = data?.detail ?? data?.error ?? error.message;
      return NextResponse.json(
        { success: false, error: detail },
        { status: status >= 400 && status < 500 ? 400 : 502 }
      );
    }
    const message =
      error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json(
      { success: false, error: message },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    await connect();

    const { searchParams } = new URL(request.url);
    const regionId = searchParams.get("region_id")?.trim();
    const rawLimit = Number(searchParams.get("limit") ?? 20);
    const limit =
      Number.isFinite(rawLimit) && rawLimit > 0
        ? Math.min(Math.floor(rawLimit), 100)
        : 20;

    const filter = regionId ? { region_id: regionId } : {};

    const records = await User.find(filter)
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();

    return NextResponse.json(
      {
        success: true,
        data: records,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("GET /api/home error:", error);
    const message =
      error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json(
      { success: false, error: message },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    await connect();

    const { searchParams } = new URL(request.url);
    const deleteAll = searchParams.get("all") === "true";

    if (deleteAll) {
      const res = await User.deleteMany({});
      return NextResponse.json(
        {
          success: true,
          deletedCount: res.deletedCount ?? 0,
        },
        { status: 200 }
      );
    }

    const id = searchParams.get("id")?.trim();
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { success: false, error: "Valid assessment id is required." },
        { status: 400 }
      );
    }

    const deleted = await User.findByIdAndDelete(id).lean();
    if (!deleted) {
      return NextResponse.json(
        { success: false, error: "Assessment not found." },
        { status: 404 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        deletedId: id,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("DELETE /api/home error:", error);
    const message =
      error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json(
      { success: false, error: message },
      { status: 500 }
    );
  }
}
