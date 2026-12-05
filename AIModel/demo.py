"""Four-layer Offline-Disaster-Alert prototype for the Region R demo."""

import argparse
import json
import math
from pathlib import Path

import pandas as pd
from xgboost import XGBClassifier

ROOT = Path(__file__).resolve().parent
MODEL_PATH = ROOT / "layer1_model.json"
RAW_MODEL_PATH = ROOT / "layer1_model_mm_day.json"
RAW_RAINFALL_COLUMN = "avg_daily_monsoon_rainfall_mm"

# Local demo fixtures. Exposure and access scores are illustrative, on a 0–1 scale. Here we have defined the region, we have only one for now for demo purpose, let this only be.
REGIONS = {
    "R": {
        "A": {
            "village": "Village A",
            "exposure": 0.90,
            "access_difficulty": 0.70,
            "access_roads": ["Road X", "Road Y"],
        },
        "B": {
            "village": "Village B",
            "exposure": 0.35,
            "access_difficulty": 0.30,
            "access_roads": [],
        },
    },
}

# Backend integration
# DEMO_REQUEST is the sample input for running demo.py by itself.
# In the app, use the incoming JSON body as `request` on each call.
# Load the trained model from RAW_MODEL_PATH once at backend startup.
#
# Each zone in the request must include zone_id, slope_deg, elevation_m,
# and avg_daily_monsoon_rainfall_mm. Use region_id "R" and zone IDs "A"
# and "B" for the hackathon. Send both zones together to rank both villages.
#
# Run the pipeline with the incoming request:
#     rainfall_values = read_rainfall(request)
#     result = run_pipeline(
#         request, model, rainfall_values, rainfall_feature=RAW_RAINFALL_COLUMN
#     )
#
# Return result as one JSON response with output_1, output_2, and output_3.
DEMO_REQUEST = {
    "region_id": "R",
    "zones": [
        {"zone_id": "A", "slope_deg": 38, "elevation_m": 1450},
        {"zone_id": "B", "slope_deg": 16, "elevation_m": 950},
    ],
}
# Illustrative values already on the CSV's standardized rainfall scale.
DEMO_RAINFALL_Z = [1.0, -1.0]


def predict_risk(request, model, rainfall_values, rainfall_feature="Rainfall_z"):
    """Layer 1. Score each zone using the trained classifier."""
    rows = pd.DataFrame({
        "slope_deg": [float(zone["slope_deg"]) for zone in request["zones"]],
        "elevation_m": [float(zone["elevation_m"]) for zone in request["zones"]],
        rainfall_feature: rainfall_values,
    })
    scores = model.predict_proba(rows)[:, 1]
    return {
        "region_id": request["region_id"].strip(),
        "zones": [
            {"zone_id": zone["zone_id"].strip(), "susceptibility_score": float(score)}
            for zone, score in zip(request["zones"], scores)
        ],
    }


def refine_hazard(risk):
    """Layer 2. Group the susceptibility scores into demo hazard levels."""
    zones = []
    for zone in risk["zones"]:
        score = zone["susceptibility_score"]
        if score >= 0.65:
            level = "high"
        elif score >= 0.35:
            level = "moderate"
        else:
            level = "low"

        zones.append({**zone, "hazard_level": level})

    region = risk["region_id"]
    highest = max(zones, key=lambda zone: zone["susceptibility_score"])
    return {
        "region_id": region,
        "zones": zones,
        "regional_hazard_level": highest["hazard_level"],
        "message": f"Region {region} has a {highest['hazard_level']} demo hazard level.",
    }


def analyse_impact(hazard, local_zones):
    """Layer 3. Join zones to villages and estimate impact from local exposure."""
    villages = []
    for zone in hazard["zones"]:
        local = local_zones[zone["zone_id"]]
        villages.append({
            "zone_id": zone["zone_id"],
            "village": local["village"],
            "hazard_level": zone["hazard_level"],
            "impact_score": zone["susceptibility_score"] * local["exposure"],
            "access_difficulty": local["access_difficulty"],
            "access_roads": local["access_roads"],
        })

    villages.sort(key=lambda village: (-village["impact_score"], village["zone_id"]))
    return {
        "region_id": hazard["region_id"],
        "most_affected_village": villages[0]["village"],
        "villages": villages,
    }


def prioritise_response(impact):
    """Layer 4. Rank villages by estimated impact and access difficulty."""
    ranked = sorted(
        impact["villages"],
        key=lambda village: (
            -(0.8 * village["impact_score"] + 0.2 * village["access_difficulty"]),
            village["zone_id"],
        ),
    )
    order = [village["village"] for village in ranked]
    first = ranked[0]
    message = f"Demo rescue priority: {' → '.join(order)}."
    if first["access_roads"]:
        roads = " and ".join(first["access_roads"])
        message += f" Mapped access to {first['village']}: {roads}."

    return {
        "region_id": impact["region_id"],
        "priority_order": order,
        "first_priority_access_roads": first["access_roads"],
        "message": message,
    }


def get_zone_metadata(region_id, zone_id):
    """Return configured village/road metadata, or sensible defaults for custom zones."""
    region_zones = REGIONS.get(region_id, {})
    if zone_id in region_zones:
        return region_zones[zone_id]
    return {
        "village": f"Village {zone_id}",
        "exposure": 0.65,
        "access_difficulty": 0.50,
        "access_roads": [f"{zone_id}_MAIN_RD"],
    }


def run_pipeline(request, model, rainfall_values, rainfall_feature="Rainfall_z"):
    region_id = request["region_id"]
    local_zones = {
        zone["zone_id"]: get_zone_metadata(region_id, zone["zone_id"])
        for zone in request["zones"]
    }
    risk = predict_risk(request, model, rainfall_values, rainfall_feature)
    hazard = refine_hazard(risk)
    impact = analyse_impact(hazard, local_zones)
    response = prioritise_response(impact)
    return {"output_1": hazard, "output_2": impact, "output_3": response}


def read_rainfall(request):
    if not isinstance(request, dict):
        raise ValueError("Request body must be a JSON object.")

    region = request.get("region_id")
    if not isinstance(region, str) or not region.strip():
        raise ValueError("region_id must be a non-empty string.")

    zones = request.get("zones")
    if not isinstance(zones, list) or not zones:
        raise ValueError("zones must be a nonempty list.")

    seen = set()
    rainfall_values = []
    for idx, zone in enumerate(zones):
        if not isinstance(zone, dict):
            raise ValueError(f"zones[{idx}] must be an object.")

        zone_id = zone.get("zone_id")
        if not isinstance(zone_id, str) or not zone_id.strip():
            raise ValueError(f"zones[{idx}].zone_id must be a non-empty string.")
        zone_id = zone_id.strip()

        if zone_id in seen:
            raise ValueError(f"Repeated zone_id: {zone_id!r}.")
        seen.add(zone_id)

        try:
            slope = float(zone["slope_deg"])
            elevation = float(zone["elevation_m"])
            rainfall = float(zone[RAW_RAINFALL_COLUMN])
        except (KeyError, TypeError, ValueError) as exc:
            raise ValueError(
                f"Zone {zone_id!r} must include numeric slope_deg, elevation_m, and {RAW_RAINFALL_COLUMN}."
            ) from exc

        if not math.isfinite(elevation) or not 0 <= slope <= 90:
            raise ValueError(f"Invalid slope or elevation in zone {zone_id!r}.")
        if not math.isfinite(rainfall) or rainfall < 0:
            raise ValueError(f"Invalid rainfall in zone {zone_id!r}.")

        rainfall_values.append(rainfall)
    return rainfall_values


def standardize_rainfall(request, mean, std):
    return [(rainfall - mean) / std for rainfall in read_rainfall(request)]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input", type=Path, help="Use your region input JSON.")
    parser.add_argument("--rainfall-mean", type=float, help="Original training mean in mm/day.")
    parser.add_argument("--rainfall-std", type=float, help="Original training SD in mm/day.")
    args = parser.parse_args()

    rainfall_feature = "Rainfall_z"
    model_path = MODEL_PATH
    train_command = "python main.py"
    if args.input is None:
        request = DEMO_REQUEST
        rainfall_values = DEMO_RAINFALL_Z
    else:
        mean = args.rainfall_mean
        std = args.rainfall_std
        try:
            request = json.loads(args.input.read_text(encoding="utf-8-sig"))
            if mean is None and std is None:
                rainfall_values = read_rainfall(request)
                rainfall_feature = RAW_RAINFALL_COLUMN
                model_path = RAW_MODEL_PATH
                train_command = "python main.py --raw-rainfall"
            else:
                if mean is None or std is None or not math.isfinite(mean) or not 0 < std < math.inf:
                    raise ValueError("Provide both verified rainfall statistics or omit both.")
                rainfall_values = standardize_rainfall(request, mean, std)
        except (OSError, KeyError, TypeError, ValueError) as error:
            parser.error(f"Invalid input: {error}")

    if not model_path.is_file():
        parser.error(f"Missing {model_path.name}. Run {train_command} once to train it.")

    model = XGBClassifier(n_jobs=2)
    model.load_model(model_path)

    print(json.dumps(run_pipeline(request, model, rainfall_values, rainfall_feature), indent=2))


if __name__ == "__main__":
    main()
