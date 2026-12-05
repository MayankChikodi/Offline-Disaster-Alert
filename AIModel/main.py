"""Train and save the Layer 1 landslide susceptibility model."""

import argparse
import sys
from pathlib import Path

import pandas as pd
from sklearn.metrics import roc_auc_score
from sklearn.model_selection import GroupShuffleSplit
from xgboost import XGBClassifier

ROOT = Path(__file__).resolve().parent
CSV_PATH = ROOT / "landslide_modelling_dataset_12409.csv"
MODEL_PATH = ROOT / "layer1_model.json"
FEATURES = ["slope_deg", "elevation_m", "Rainfall_z"]
RAW_RAINFALL_COLUMN = "avg_daily_monsoon_rainfall_mm"
# CHIRPS v2 monthly totals for June–September 2010–2025, divided by 1,952 days.
# Sampled at the coordinates in the Mendeley modelling CSV (DOI 10.17632/mxpg845z62.2).
RAW_RAINFALL_PATH = ROOT / "rainfall_mm_day.csv"
RAW_MODEL_PATH = ROOT / "layer1_model_mm_day.json"


def train_layer1(raw_rainfall=False):
    if not CSV_PATH.is_file():
        raise SystemExit(f"Place {CSV_PATH.name} beside main.py before training.")

    rows = pd.read_csv(CSV_PATH)
    features = FEATURES
    model_path = MODEL_PATH
    if raw_rainfall:
        if not RAW_RAINFALL_PATH.is_file():
            raise SystemExit(f"Place {RAW_RAINFALL_PATH.name} beside main.py.")
        rainfall = pd.read_csv(RAW_RAINFALL_PATH)
        if set(rows["sample_id"]) != set(rainfall["sample_id"]):
            raise SystemExit("The rainfall table must match the sample IDs in the original CSV.")
        rows = rows.merge(rainfall, on="sample_id", validate="one_to_one")
        features = [*FEATURES[:2], RAW_RAINFALL_COLUMN]
        model_path = RAW_MODEL_PATH

    rows = rows.dropna(subset=features + ["class", "latitude", "longitude"])
    rows = rows.drop_duplicates(subset=features + ["class"])

    lat_block = (rows["latitude"] * 4).astype(int)
    lon_block = (rows["longitude"] * 4).astype(int)
    groups = lat_block.astype(str) + ":" + lon_block.astype(str)
    splitter = GroupShuffleSplit(n_splits=1, test_size=0.2, random_state=42)
    train_idx, test_idx = next(splitter.split(rows, groups=groups))
    train = rows.iloc[train_idx]
    test = rows.iloc[test_idx]

    model = XGBClassifier(
        n_estimators=150, max_depth=4, random_state=42, n_jobs=2
    )
    model.fit(train[features], train["class"])
    scores = model.predict_proba(test[features])[:, 1]
    auc = roc_auc_score(test["class"], scores)
    print(f"Layer 1 spatial holdout ROC-AUC: {auc:.3f}", file=sys.stderr)
    model.save_model(model_path)
    print(f"Saved {model_path.name}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--raw-rainfall", action="store_true", help="Train the separate mm/day model."
    )
    train_layer1(raw_rainfall=parser.parse_args().raw_rainfall)
