"""
Demand Analysis & Production Planning - FastAPI Backend
Team Vengeance | Semester 5 Project

Start with:
    pip install -r requirements.txt
    uvicorn main:app --reload --port 8000
"""

from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional, Dict

from models import (
    holt_winters_forecast,
    linear_regression_forecast,
    apply_adjustments,
    allocate_production,
)
from ml_trainer import (
    train_model,
    predict_from_model,
    get_model_metadata,
)

app = FastAPI(
    title="Demand Analysis & Production Planning API",
    description="Team Vengeance — Pharmaceutical demand forecasting and supply chain optimiser",
    version="1.0.0",
)

# Allow React dev server
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ────────────────────────────
# Pydantic Schemas
# ────────────────────────────

class Plant(BaseModel):
    plant_id: str
    plant_name: str
    location: str
    capacity: int
    active: bool = True


class Region(BaseModel):
    region_id: str
    region_name: str
    population: int
    climate: str
    festival_index: float = 1.0
    disease_index: float = 1.0
    closest_plant: str = ""


class SimulationFactors(BaseModel):
    diseaseOutbreak: float = 1.0
    festivalSurge: float = 1.0
    climateMultiplier: float = 1.0
    generalGrowth: float = 1.0


class ForecastRequest(BaseModel):
    history: Dict[str, List[float]]   # region_id -> list of historical values
    regions: List[Region]
    model_type: str = "holt-winters"  # "holt-winters" | "linear-regression"
    simulation_factors: SimulationFactors = SimulationFactors()


class AllocationRequest(BaseModel):
    forecasts: Dict[str, List[float]]
    month_index: int = 0
    plants: List[Plant]
    regions: List[Region]


# ────────────────────────────
# Endpoints
# ────────────────────────────

@app.get("/api/health")
async def health_check():
    """Health check endpoint — used by the React frontend to detect if backend is online."""
    return {"status": "ok", "engine": "python-fastapi", "team": "vengeance"}


@app.post("/api/forecast")
async def forecast(req: ForecastRequest):
    """
    Generate demand forecasts for each region.

    Accepts a dictionary of region_id -> historical demand arrays,
    runs the chosen model, and applies rule-based adjustments.
    """
    raw_forecasts: Dict[str, List[float]] = {}

    for region_id, hist in req.history.items():
        if req.model_type == "holt-winters":
            raw_forecasts[region_id] = holt_winters_forecast(hist, steps=6)
        else:
            raw_forecasts[region_id] = linear_regression_forecast(hist, steps=6)

    # Apply regional + simulation adjustments
    region_dicts = [r.dict() for r in req.regions]
    sim_dict = req.simulation_factors.dict()

    adjusted = apply_adjustments(raw_forecasts, region_dicts, sim_dict)

    return {"forecasts": adjusted, "model": req.model_type}


@app.post("/api/allocate")
async def allocate(req: AllocationRequest):
    """
    Distribute forecasted demand to manufacturing plants.
    """
    plant_dicts = [p.dict() for p in req.plants]
    region_dicts = [r.dict() for r in req.regions]

    result = allocate_production(req.forecasts, req.month_index, plant_dicts, region_dicts)
    return result


# ──────────────────────────────────────────────────────────────────────────────
# CSV-based ML Training & Prediction Endpoints
# ──────────────────────────────────────────────────────────────────────────────

class PredictCSVRequest(BaseModel):
    """
    A list of row dicts to predict demand for.
    Each dict should have: month, and optionally region_id,
    population, festival_index, disease_index, climate_code / climate.
    """
    rows: List[Dict]
    model_type: Optional[str] = None   # ignored — uses saved model


@app.post("/api/train")
async def train_csv_model(
    file: UploadFile = File(...),
    model_type: str = "random-forest",
):
    """
    Upload a CSV file and train a scikit-learn model on it.

    model_type options:
      - random-forest       (default, recommended)
      - gradient-boosting   (more accurate, slower)
      - linear-regression
      - ridge

    CSV must have at least: month, demand
    Optionally:  region_id, population, festival_index, disease_index, climate_code
    """
    if not file.filename.endswith(".csv"):
        raise HTTPException(status_code=400, detail="Only .csv files are accepted.")

    csv_bytes = await file.read()
    if len(csv_bytes) == 0:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")

    try:
        metadata = train_model(csv_bytes, model_type=model_type)
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Training failed: {e}")

    return {
        "status": "success",
        "message": f"Model '{model_type}' trained successfully on {metadata['n_samples']} rows.",
        "metadata": metadata,
    }


@app.get("/api/model-info")
async def model_info():
    """Return metadata of the currently trained CSV model (if any)."""
    meta = get_model_metadata()
    if meta is None:
        return {"trained": False, "message": "No model trained yet. Use POST /api/train to train one."}
    return {"trained": True, **meta}


@app.post("/api/predict-csv")
async def predict_csv(req: PredictCSVRequest):
    """
    Use the trained CSV model to predict demand for given rows.

    Example request body:
    {
      "rows": [
        { "month": 1, "region_id": "R01", "population": 22000000, "festival_index": 1.10 },
        { "month": 2, "region_id": "R01", "population": 22000000, "festival_index": 1.10 }
      ]
    }
    """
    if not req.rows:
        raise HTTPException(status_code=400, detail="rows list is empty.")

    try:
        result = predict_from_model(req.rows)
    except FileNotFoundError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Prediction failed: {e}")

    return result


@app.get("/")
async def root():
    return {
        "project": "Demand Analysis & Production Planning",
        "team": "Vengeance",
        "members": ["Rudra Vable", "Rishabh Brahmane", "Dhairya Patel"],
        "docs": "/docs",
    }
