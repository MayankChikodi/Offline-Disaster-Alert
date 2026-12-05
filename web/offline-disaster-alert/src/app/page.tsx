"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import axios from "axios";
import type { DisasterRecord, MLInput, ZoneInput } from "@/types/disaster";

const createEmptyZone = (): ZoneInput => ({
  zone_id: "",
  slope_deg: 0,
  elevation_m: 0,
  avg_daily_monsoon_rainfall_mm: 0,
});

export default function Home() {
  const [regionId, setRegionId] = useState("R");
  const [zones, setZones] = useState<ZoneInput[]>([
    {
      zone_id: "A",
      slope_deg: 38,
      elevation_m: 1450,
      avg_daily_monsoon_rainfall_mm: 11,
    },
    {
      zone_id: "B",
      slope_deg: 16,
      elevation_m: 950,
      avg_daily_monsoon_rainfall_mm: 5,
    },
  ]);

  const [loading, setLoading] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<DisasterRecord | null>(null);
  const [history, setHistory] = useState<DisasterRecord[]>([]);
  const [historyLoading, setHistoryLoading] = useState(true);

  const fetchHistory = useCallback(async (): Promise<DisasterRecord[]> => {
    try {
      const res = await axios.get<{ success: boolean; data: DisasterRecord[] }>(
        "/api/home?limit=10"
      );
      if (res.data.success) {
        setHistory(res.data.data);
        return res.data.data;
      }
    } catch (err) {
      console.error("Failed to load history:", err);
    } finally {
      setHistoryLoading(false);
    }
    return [];
  }, []);

  useEffect(() => {
    let active = true;
    axios
      .get<{ success: boolean; data: DisasterRecord[] }>("/api/home?limit=10")
      .then((res) => {
        if (active && res.data.success) {
          setHistory(res.data.data);
        }
      })
      .catch((err) => {
        console.error("Failed to load history:", err);
        if (active) {
          setError("Could not load saved assessments from MongoDB.");
        }
      })
      .finally(() => {
        if (active) {
          setHistoryLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const handleZoneChange = (
    index: number,
    field: keyof ZoneInput,
    value: string
  ) => {
    setZones((prev) =>
      prev.map((zone, i) => {
        if (i !== index) return zone;
        if (field === "zone_id") {
          return { ...zone, zone_id: value };
        }
        return { ...zone, [field]: value === "" ? 0 : Number(value) };
      })
    );
  };

  const addZone = () => {
    setZones((prev) => [...prev, createEmptyZone()]);
  };

  const removeZone = (index: number) => {
    setZones((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== index) : prev));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const payload: MLInput = {
      region_id: regionId.trim(),
      zones: zones.map((z) => ({
        zone_id: z.zone_id.trim(),
        slope_deg: Number(z.slope_deg),
        elevation_m: Number(z.elevation_m),
        avg_daily_monsoon_rainfall_mm: Number(z.avg_daily_monsoon_rainfall_mm),
      })),
    };

    try {
      const res = await axios.post<{
        success: boolean;
        data?: DisasterRecord;
        error?: string;
      }>("/api/home", payload);

      if (res.data.success && res.data.data) {
        const storedRecords = await fetchHistory();
        const fromDb =
          storedRecords.find((item) => item._id === res.data.data?._id) ??
          res.data.data;
        setResult(fromDb);
      } else {
        setError(res.data.error ?? "Unexpected response from server.");
      }
    } catch (err) {
      if (axios.isAxiosError(err)) {
        const msg =
          (err.response?.data as { error?: string } | undefined)?.error ??
          err.message;
        setError(msg);
      } else {
        setError("Failed to submit assessment.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    setError(null);
    setDeletingId(id);
    try {
      const res = await axios.delete<{ success: boolean; error?: string }>(
        `/api/home?id=${encodeURIComponent(id)}`
      );
      if (res.data.success) {
        if (result?._id === id) {
          setResult(null);
        }
        await fetchHistory();
      } else {
        setError(res.data.error ?? "Failed to delete record.");
      }
    } catch (err) {
      if (axios.isAxiosError(err)) {
        const msg =
          (err.response?.data as { error?: string } | undefined)?.error ??
          err.message;
        setError(msg);
      } else {
        setError("Failed to delete record.");
      }
    } finally {
      setDeletingId(null);
    }
  };

  const handleClearAll = async () => {
    setError(null);
    setDeletingId("all");
    try {
      const res = await axios.delete<{ success: boolean; error?: string }>(
        "/api/home?all=true"
      );
      if (res.data.success) {
        setResult(null);
        setHistory([]);
      } else {
        setError(res.data.error ?? "Failed to clear records.");
      }
    } catch (err) {
      if (axios.isAxiosError(err)) {
        const msg =
          (err.response?.data as { error?: string } | undefined)?.error ??
          err.message;
        setError(msg);
      } else {
        setError("Failed to clear records.");
      }
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center bg-zinc-50 text-zinc-900 p-4 gap-6">
      <nav className="w-full max-w-5xl flex justify-center border border-zinc-300 bg-white rounded p-3">
        <ul className="flex gap-6 font-semibold">
          <li>
            <Link href="/" className="hover:underline">
              home
            </Link>
          </li>
          <li>
            <Link href="/bluetooth" className="hover:underline">
              bluetooth
            </Link>
          </li>
          <li>
            <Link href="/aboutUs" className="hover:underline">
              about us
            </Link>
          </li>
        </ul>
      </nav>

      <header className="text-center">
        <h1 className="text-2xl font-bold">Disaster Alert App</h1>
        <p className="text-sm text-zinc-600">
          Submit regional zone data to run hazard assessment and store results.
        </p>
      </header>

      <main className="w-full max-w-5xl grid grid-cols-1 md:grid-cols-2 gap-6">
        <section className="p-4 border border-zinc-300 bg-white rounded">
          <h2 className="text-lg font-semibold mb-4">Input Data</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="region_id"
                className="block text-sm font-medium text-zinc-700"
              >
                region_id
              </label>
              <input
                type="text"
                id="region_id"
                required
                value={regionId}
                onChange={(e) => setRegionId(e.target.value)}
                placeholder="R"
                className="mt-1 block w-full border border-zinc-300 rounded px-3 py-2"
              />
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-zinc-700">
                  Zones ({zones.length})
                </span>
                <button
                  type="button"
                  onClick={addZone}
                  className="text-sm px-3 py-1 border border-zinc-400 rounded hover:bg-zinc-100"
                >
                  + Add Zone
                </button>
              </div>

              {zones.map((zone, idx) => (
                <div
                  key={idx}
                  className="p-3 border border-zinc-200 rounded space-y-3 bg-zinc-50"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase text-zinc-500">
                      Zone #{idx + 1}
                    </span>
                    {zones.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeZone(idx)}
                        className="text-xs text-red-600 hover:underline"
                      >
                        Remove
                      </button>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor={`zone_id_${idx}`}
                      className="block text-sm font-medium text-zinc-700"
                    >
                      zone_id
                    </label>
                    <input
                      type="text"
                      id={`zone_id_${idx}`}
                      required
                      value={zone.zone_id}
                      onChange={(e) =>
                        handleZoneChange(idx, "zone_id", e.target.value)
                      }
                      placeholder="A_UPHILL"
                      className="mt-1 block w-full border border-zinc-300 rounded px-3 py-1.5 bg-white"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor={`slope_deg_${idx}`}
                      className="block text-sm font-medium text-zinc-700"
                    >
                      slope_deg
                    </label>
                    <input
                      type="number"
                      step="any"
                      id={`slope_deg_${idx}`}
                      required
                      value={zone.slope_deg}
                      onChange={(e) =>
                        handleZoneChange(idx, "slope_deg", e.target.value)
                      }
                      className="mt-1 block w-full border border-zinc-300 rounded px-3 py-1.5 bg-white"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor={`elevation_m_${idx}`}
                      className="block text-sm font-medium text-zinc-700"
                    >
                      elevation_m
                    </label>
                    <input
                      type="number"
                      step="any"
                      id={`elevation_m_${idx}`}
                      required
                      value={zone.elevation_m}
                      onChange={(e) =>
                        handleZoneChange(idx, "elevation_m", e.target.value)
                      }
                      className="mt-1 block w-full border border-zinc-300 rounded px-3 py-1.5 bg-white"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor={`rainfall_${idx}`}
                      className="block text-sm font-medium text-zinc-700"
                    >
                      avg_daily_monsoon_rainfall_mm
                    </label>
                    <input
                      type="number"
                      step="any"
                      id={`rainfall_${idx}`}
                      required
                      value={zone.avg_daily_monsoon_rainfall_mm}
                      onChange={(e) =>
                        handleZoneChange(
                          idx,
                          "avg_daily_monsoon_rainfall_mm",
                          e.target.value
                        )
                      }
                      className="mt-1 block w-full border border-zinc-300 rounded px-3 py-1.5 bg-white"
                    />
                  </div>
                </div>
              ))}
            </div>

            {error && (
              <p className="text-sm text-red-600 border border-red-200 bg-red-50 p-2 rounded">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-semibold py-2 px-4 rounded"
            >
              {loading ? "Running Assessment..." : "Submit"}
            </button>
          </form>
        </section>

        <section className="p-4 border border-zinc-300 bg-white rounded space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Output</h2>
            {result && (
              <div className="flex items-center gap-2">
                <span className="text-xs px-2 py-0.5 rounded bg-zinc-200 text-zinc-700">
                  source: {result.ml_source}
                </span>
                <button
                  type="button"
                  disabled={deletingId === result._id}
                  onClick={() => handleDelete(result._id)}
                  className="text-xs px-2 py-0.5 rounded border border-red-300 text-red-600 hover:bg-red-50 disabled:opacity-50"
                >
                  {deletingId === result._id ? "Deleting..." : "Delete"}
                </button>
              </div>
            )}
          </div>

          {!result ? (
            <p className="text-sm text-zinc-500">
              Submit the form or select a saved record below to view output_1,
              output_2, and output_3.
            </p>
          ) : (
            <div className="space-y-4 text-sm">
              <div className="p-3 border border-zinc-200 rounded">
                <h3 className="font-semibold mb-1">
                  output_1 — Regional Hazard:{" "}
                  <span className="uppercase">
                    {result.output_1.regional_hazard_level}
                  </span>
                </h3>
                <p className="text-zinc-700 mb-2">{result.output_1.message}</p>
                <ul className="space-y-1">
                  {result.output_1.zones.map((z) => (
                    <li key={z.zone_id}>
                      {z.zone_id}: score {z.susceptibility_score} (
                      {z.hazard_level})
                    </li>
                  ))}
                </ul>
              </div>

              <div className="p-3 border border-zinc-200 rounded">
                <h3 className="font-semibold mb-1">
                  output_2 — Most Affected Village:{" "}
                  {result.output_2.most_affected_village}
                </h3>
                <ul className="space-y-1">
                  {result.output_2.villages.map((v) => (
                    <li key={`${v.zone_id}-${v.village}`}>
                      {v.village} ({v.zone_id}) — {v.hazard_level}, impact:{" "}
                      {v.impact_score}, access difficulty: {v.access_difficulty}
                      , roads: {v.access_roads.join(", ")}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="p-3 border border-zinc-200 rounded">
                <h3 className="font-semibold mb-1">
                  output_3 — Priority & Access
                </h3>
                <p className="text-zinc-700 mb-1">{result.output_3.message}</p>
                <p>
                  Priority order: {result.output_3.priority_order.join(" → ")}
                </p>
                <p>
                  First priority access roads:{" "}
                  {result.output_3.first_priority_access_roads.join(", ")}
                </p>
              </div>
            </div>
          )}

          <div className="pt-4 border-t border-zinc-200">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-semibold">
                Recent Saved Assessments (MongoDB)
              </h3>
              {history.length > 0 && (
                <button
                  type="button"
                  disabled={deletingId === "all"}
                  onClick={handleClearAll}
                  className="text-xs text-red-600 hover:underline disabled:opacity-50"
                >
                  {deletingId === "all" ? "Clearing..." : "Clear All"}
                </button>
              )}
            </div>
            {historyLoading ? (
              <p className="text-xs text-zinc-500">Loading...</p>
            ) : history.length === 0 ? (
              <p className="text-xs text-zinc-500">No saved records yet.</p>
            ) : (
              <ul className="space-y-1 text-xs">
                {history.map((item) => (
                  <li
                    key={item._id}
                    className="flex items-center justify-between gap-2 p-1.5 rounded hover:bg-zinc-100 border border-transparent hover:border-zinc-200"
                  >
                    <button
                      type="button"
                      onClick={() => setResult(item)}
                      className="text-left flex-1"
                    >
                      Region <strong>{item.region_id}</strong> —{" "}
                      {item.output_1.regional_hazard_level} (
                      {item.zones.length} zone
                      {item.zones.length === 1 ? "" : "s"}) ·{" "}
                      {new Date(item.createdAt).toLocaleString()}
                    </button>
                    <button
                      type="button"
                      disabled={deletingId === item._id}
                      onClick={() => handleDelete(item._id)}
                      className="text-red-600 hover:underline shrink-0 disabled:opacity-50"
                    >
                      {deletingId === item._id ? "Deleting..." : "Delete"}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
