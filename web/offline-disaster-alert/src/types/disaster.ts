export type HazardLevel = "low" | "moderate" | "high";

export interface ZoneInput {
  zone_id: string;
  slope_deg: number;
  elevation_m: number;
  avg_daily_monsoon_rainfall_mm: number;
}

export interface MLInput {
  region_id: string;
  zones: ZoneInput[];
}

export interface ZoneOutput1 {
  zone_id: string;
  susceptibility_score: number;
  hazard_level: HazardLevel;
}

export interface VillageOutput2 {
  zone_id: string;
  village: string;
  hazard_level: HazardLevel;
  impact_score: number;
  access_difficulty: number;
  access_roads: string[];
}

export type FinalOutput = {
  output_1: {
    region_id: string;
    zones: ZoneOutput1[];
    regional_hazard_level: HazardLevel;
    message: string;
  };
  output_2: {
    region_id: string;
    most_affected_village: string;
    villages: VillageOutput2[];
  };
  output_3: {
    region_id: string;
    priority_order: string[];
    first_priority_access_roads: string[];
    message: string;
  };
};

export interface DisasterRecord extends FinalOutput {
  _id: string;
  region_id: string;
  zones: ZoneInput[];
  ml_source: "live" | "mock";
  createdAt: string;
  updatedAt: string;
}
