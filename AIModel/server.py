"""FastAPI HTTP server wrapping the four-layer Offline-Disaster-Alert ML pipeline."""

from contextlib import asynccontextmanager
from typing import List

import uvicorn
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from xgboost import XGBClassifier

from demo import RAW_MODEL_PATH, RAW_RAINFALL_COLUMN, read_rainfall, run_pipeline


class ZoneInput(BaseModel):
    zone_id: str = Field(..., min_length=1)
    slope_deg: float
    elevation_m: float
    avg_daily_monsoon_rainfall_mm: float


class MLInput(BaseModel):
    region_id: str = Field(..., min_length=1)
    zones: List[ZoneInput] = Field(..., min_length=1)


_model: XGBClassifier | None = None


@asynccontextmanager
async def lifespan(_app: FastAPI):
    global _model
    if not RAW_MODEL_PATH.is_file():
        raise RuntimeError(
            f"Missing {RAW_MODEL_PATH.name}. Run `python main.py --raw-rainfall` in AIModel first."
        )
    clf = XGBClassifier(n_jobs=2)
    clf.load_model(RAW_MODEL_PATH)
    _model = clf
    yield
    _model = None


app = FastAPI(
    title="Offline Disaster Alert ML Service",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)


@app.get("/health")
def health():
    return {"status": "ok", "model_loaded": _model is not None}


@app.post("/predict")
def predict(payload: MLInput):
    if _model is None:
        raise HTTPException(status_code=503, detail="ML model is not loaded yet.")

    request_dict = payload.model_dump()
    try:
        rainfall_values = read_rainfall(request_dict)
        result = run_pipeline(
            request_dict,
            _model,
            rainfall_values,
            rainfall_feature=RAW_RAINFALL_COLUMN,
        )
        return result
    except ValueError as err:
        raise HTTPException(status_code=400, detail=str(err)) from err


if __name__ == "__main__":
    uvicorn.run("server:app", host="127.0.0.1", port=8000, reload=False)
