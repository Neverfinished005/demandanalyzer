"""
Demand Analysis & Production Planning - ML/Statistical Models
Team Vengeance | Semester 5 Project

Implements:
  - Holt-Winters Triple Exponential Smoothing (seasonal forecasting)
  - Linear Regression (trend-based forecasting)
  - Rule-based adjustments for festivals, disease outbreaks, and climate
"""

import numpy as np
from typing import Dict, List


# ────────────────────────────────────────────
# Holt-Winters Triple Exponential Smoothing
# ────────────────────────────────────────────

def holt_winters_forecast(
    history: List[float],
    steps: int = 6,
    alpha: float = 0.3,
    beta: float = 0.1,
    gamma: float = 0.3,
    period: int = 12
) -> List[float]:
    """
    Multiplicative Holt-Winters forecast.

    Parameters
    ----------
    history : list of float
        Historical demand values (at least one full season).
    steps : int
        Number of future periods to forecast.
    alpha, beta, gamma : float
        Smoothing parameters for level, trend, and seasonality.
    period : int
        Length of one seasonal cycle.

    Returns
    -------
    list of float
        Forecasted demand for each future step.
    """
    n = len(history)
    y = np.array(history, dtype=float)

    # Initialise level (L) as mean of first season
    L = float(np.mean(y[:period]))

    # Initialise trend (T)
    if n >= 2 * period:
        L2 = float(np.mean(y[period: 2 * period]))
        T = (L2 - L) / period
    else:
        T = 200.0  # safe fallback for short series

    # Initialise seasonal indices (S)
    S = [float(y[i] / L) if L != 0 else 1.0 for i in range(period)]

    # Smooth over observed history
    for i in range(n):
        s_idx = i % period
        obs = y[i]

        prev_L = L
        L = alpha * (obs / S[s_idx]) + (1 - alpha) * (prev_L + T)
        T = beta * (L - prev_L) + (1 - beta) * T
        S[s_idx] = gamma * (obs / L) + (1 - gamma) * S[s_idx]

    # Project future values
    forecasts = []
    for m in range(1, steps + 1):
        s_idx = (n + m - 1) % period
        val = max(10_000, round((L + m * T) * S[s_idx]))
        forecasts.append(val)

    return forecasts


# ────────────────────────────────────────────
# Linear Regression Trend Forecast
# ────────────────────────────────────────────

def linear_regression_forecast(
    history: List[float],
    steps: int = 6
) -> List[float]:
    """
    Simple linear regression forecast (y = mx + c).

    Parameters
    ----------
    history : list of float
        Historical demand values.
    steps : int
        Number of future periods to forecast.

    Returns
    -------
    list of float
        Forecasted demand for each future step.
    """
    n = len(history)
    x = np.arange(n, dtype=float)
    y = np.array(history, dtype=float)

    sum_x = x.sum()
    sum_y = y.sum()
    sum_xy = (x * y).sum()
    sum_xx = (x * x).sum()

    slope = (n * sum_xy - sum_x * sum_y) / (n * sum_xx - sum_x ** 2)
    intercept = (sum_y - slope * sum_x) / n

    forecasts = []
    for i in range(steps):
        val = max(10_000, round(slope * (n + i) + intercept))
        forecasts.append(val)

    return forecasts


# ────────────────────────────────────────────
# Rule-based adjustments
# ────────────────────────────────────────────

def apply_adjustments(
    raw_forecasts: Dict[str, List[float]],
    regions: List[dict],
    sim_factors: dict
) -> Dict[str, List[float]]:
    """
    Apply regional + simulation multipliers on top of raw forecasts.

    sim_factors keys:
        diseaseOutbreak, festivalSurge, climateMultiplier, generalGrowth
    """
    disease = sim_factors.get("diseaseOutbreak", 1.0)
    festival = sim_factors.get("festivalSurge", 1.0)
    climate_mult = sim_factors.get("climateMultiplier", 1.0)
    growth = sim_factors.get("generalGrowth", 1.0)

    region_map = {r["region_id"]: r for r in regions}
    adjusted: Dict[str, List[float]] = {}

    for r_id, values in raw_forecasts.items():
        reg = region_map.get(r_id)
        if reg is None:
            adjusted[r_id] = values
            continue

        base_fest = reg.get("festival_index", 1.0)
        base_dis = reg.get("disease_index", 1.0)
        climate_type = reg.get("climate", "Temperate")

        new_values = []
        for v in values:
            m = growth
            m *= 1 + (base_fest - 1) * festival
            m *= 1 + (base_dis - 1) * disease

            if climate_type == "Extreme":
                m *= 1 + 0.08 * climate_mult
            elif climate_type in ("Tropical", "Humid"):
                m *= 1 + 0.04 * climate_mult

            new_values.append(round(v * m))

        adjusted[r_id] = new_values

    return adjusted


# ────────────────────────────────────────────
# Production Allocation Engine
# ────────────────────────────────────────────

def allocate_production(
    forecasts: Dict[str, List[float]],
    month_index: int,
    plants: List[dict],
    regions: List[dict]
) -> dict:
    """
    Distribute regional demand to manufacturing plants based on proximity
    and capacity, with overflow redistribution.
    """
    region_demands = []
    for reg in regions:
        demand = forecasts.get(reg["region_id"], [0] * 6)
        d = demand[month_index] if month_index < len(demand) else 0
        region_demands.append({
            "region_id": reg["region_id"],
            "region_name": reg["region_name"],
            "demand": d,
            "closest_plant": reg.get("closest_plant", plants[0]["plant_id"] if plants else ""),
        })

    active_plants = []
    for p in plants:
        active_plants.append({
            **p,
            "remaining_capacity": p["capacity"] if p.get("active", True) else 0,
            "allocated_demand": 0,
            "details": [],
        })

    # Pass 1: assign to closest plant
    for rd in region_demands:
        target = next((p for p in active_plants if p["plant_id"] == rd["closest_plant"] and p.get("active", True)), None)
        if target is None:
            target = next((p for p in active_plants if p.get("active", True)), None)
        if target:
            alloc = min(rd["demand"], target["remaining_capacity"])
            target["allocated_demand"] += alloc
            target["remaining_capacity"] -= alloc
            rd["demand"] -= alloc
            target["details"].append({
                "region_id": rd["region_id"],
                "region_name": rd["region_name"],
                "amount": alloc,
            })

    # Pass 2: redistribute overflow
    for rd in region_demands:
        if rd["demand"] > 0:
            for plant in active_plants:
                if plant.get("active", True) and plant["remaining_capacity"] > 0 and rd["demand"] > 0:
                    alloc = min(rd["demand"], plant["remaining_capacity"])
                    plant["allocated_demand"] += alloc
                    plant["remaining_capacity"] -= alloc
                    rd["demand"] -= alloc
                    plant["details"].append({
                        "region_id": rd["region_id"],
                        "region_name": rd["region_name"],
                        "amount": alloc,
                        "is_overflow": True,
                    })

    unfulfilled = sum(rd["demand"] for rd in region_demands)
    total_cap = sum(p["capacity"] for p in active_plants if p.get("active", True))
    total_alloc = sum(p["allocated_demand"] for p in active_plants)

    return {
        "allocations": active_plants,
        "unfulfilled_demand": unfulfilled,
        "total_capacity": total_cap,
        "total_allocated": total_alloc,
        "utilization_rate": (total_alloc / total_cap * 100) if total_cap > 0 else 0,
    }
