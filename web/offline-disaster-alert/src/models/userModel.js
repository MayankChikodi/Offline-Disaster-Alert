import mongoose from "mongoose";

const HAZARD_LEVELS = ["low", "moderate", "high"];

const zoneInputSchema = new mongoose.Schema(
  {
    zone_id: {
      type: String,
      required: [true, "zone_id is required"],
      trim: true,
    },
    slope_deg: {
      type: Number,
      required: [true, "slope_deg is required"],
    },
    elevation_m: {
      type: Number,
      required: [true, "elevation_m is required"],
    },
    avg_daily_monsoon_rainfall_mm: {
      type: Number,
      required: [true, "avg_daily_monsoon_rainfall_mm is required"],
    },
  },
  { _id: false }
);

const output1ZoneSchema = new mongoose.Schema(
  {
    zone_id: { type: String, required: true, trim: true },
    susceptibility_score: { type: Number, required: true },
    hazard_level: { type: String, enum: HAZARD_LEVELS, required: true },
  },
  { _id: false }
);

const output2VillageSchema = new mongoose.Schema(
  {
    zone_id: { type: String, required: true, trim: true },
    village: { type: String, required: true, trim: true },
    hazard_level: { type: String, enum: HAZARD_LEVELS, required: true },
    impact_score: { type: Number, required: true },
    access_difficulty: { type: Number, required: true },
    access_roads: { type: [String], default: [] },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    region_id: {
      type: String,
      required: [true, "region_id is required"],
      trim: true,
      index: true,
    },
    zones: {
      type: [zoneInputSchema],
      required: [true, "zones array is required"],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: "At least one zone is required",
      },
    },
    output_1: {
      region_id: { type: String, required: true, trim: true },
      zones: { type: [output1ZoneSchema], required: true },
      regional_hazard_level: {
        type: String,
        enum: HAZARD_LEVELS,
        required: true,
      },
      message: { type: String, required: true },
    },
    output_2: {
      region_id: { type: String, required: true, trim: true },
      most_affected_village: { type: String, required: true, trim: true },
      villages: { type: [output2VillageSchema], required: true },
    },
    output_3: {
      region_id: { type: String, required: true, trim: true },
      priority_order: { type: [String], required: true },
      first_priority_access_roads: { type: [String], default: [] },
      message: { type: String, required: true },
    },
    ml_source: {
      type: String,
      enum: ["live", "mock"],
      default: "live",
    },
  },
  { timestamps: true }
);

const User = mongoose.models.users || mongoose.model("users", userSchema);

export default User;
