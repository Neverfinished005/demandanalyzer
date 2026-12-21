// Synthetic initial data representing the pharmacy domain (Paracetamol 500mg)
export const initialPlants = [
  { plant_id: 'P01', plant_name: 'Apex Pharma (North)', location: 'Delhi', capacity: 150000, active: true },
  { plant_id: 'P02', plant_name: 'Zenith Labs (South)', location: 'Bengaluru', capacity: 120000, active: true },
  { plant_id: 'P03', plant_name: 'Nova Biotech (East)', location: 'Kolkata', capacity: 100000, active: true },
  { plant_id: 'P04', plant_name: 'Vanguard Corp (West)', location: 'Mumbai', capacity: 140000, active: true },
];

export const initialRegions = [
  { region_id: 'R01', region_name: 'North Region', population: 22000000, climate: 'Extreme', festival_index: 1.10, disease_index: 1.15, latitude: 28.61, longitude: 77.20, closest_plant: 'P01' },
  { region_id: 'R02', region_name: 'South Region', population: 18000000, climate: 'Tropical', festival_index: 1.05, disease_index: 1.05, latitude: 12.97, longitude: 77.59, closest_plant: 'P02' },
  { region_id: 'R03', region_name: 'East Region', population: 15000000, climate: 'Humid', festival_index: 1.12, disease_index: 1.10, latitude: 22.57, longitude: 88.36, closest_plant: 'P03' },
  { region_id: 'R04', region_name: 'West Region', population: 20000000, climate: 'Arid', festival_index: 1.08, disease_index: 1.08, latitude: 19.07, longitude: 72.87, closest_plant: 'P04' },
  { region_id: 'R05', region_name: 'Central Region', population: 12000000, climate: 'Temperate', festival_index: 1.06, disease_index: 1.12, latitude: 23.25, longitude: 77.41, closest_plant: 'P01' }, // Routes to Delhi as closest
];

// 12 Months of historical demand data (in units)
export const historicalDemand = [
  { month: 'Jan', R01: 95000, R02: 78000, R03: 65000, R04: 88000, R05: 52000 },
  { month: 'Feb', R01: 90000, R02: 76000, R03: 62000, R04: 84000, R05: 50000 },
  { month: 'Mar', R01: 85000, R02: 80000, R03: 68000, R04: 81000, R05: 54000 },
  { month: 'Apr', R01: 105000, R02: 85000, R03: 72000, R04: 92000, R05: 60000 },
  { month: 'May', R01: 110000, R02: 90000, R03: 75000, R04: 96000, R05: 63000 },
  { month: 'Jun', R01: 120000, R02: 95000, R03: 80000, R04: 102000, R05: 68000 },
  { month: 'Jul', R01: 130000, R02: 102000, R03: 88000, R04: 110000, R05: 75000 },
  { month: 'Aug', R01: 125000, R02: 98000, R03: 85000, R04: 108000, R05: 72000 },
  { month: 'Sep', R01: 115000, R02: 92000, R03: 78000, R04: 98000, R05: 65000 },
  { month: 'Oct', R01: 125000, R02: 105000, R03: 90000, R04: 112000, R05: 76000 }, // Festival Peak
  { month: 'Nov', R01: 110000, R02: 88000, R03: 74000, R04: 95000, R05: 62000 },
  { month: 'Dec', R01: 100000, R02: 82000, R03: 69000, R04: 90000, R05: 57000 },
];

/**
 * Simplified Linear Regression Forecast
 */
export function linearRegressionForecast(history, steps = 6) {
  const regions = ['R01', 'R02', 'R03', 'R04', 'R05'];
  const forecasts = {};
  
  regions.forEach(r => {
    const y = history.map(h => h[r]);
    const x = Array.from({ length: y.length }, (_, i) => i);
    
    // Calculate slope (m) and intercept (c)
    const n = x.length;
    const sumX = x.reduce((a, b) => a + b, 0);
    const sumY = y.reduce((a, b) => a + b, 0);
    const sumXY = x.reduce((sum, val, idx) => sum + val * y[idx], 0);
    const sumXX = x.reduce((sum, val) => sum + val * val, 0);
    
    const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX);
    const intercept = (sumY - slope * sumX) / n;
    
    const regionForecasts = [];
    for (let i = 0; i < steps; i++) {
      const nextX = n + i;
      // Formula: y = mx + c
      const forecastVal = Math.max(10000, Math.round(slope * nextX + intercept));
      regionForecasts.push(forecastVal);
    }
    forecasts[r] = regionForecasts;
  });
  
  return forecasts;
}

/**
 * Simplified Holt-Winters Multiplicative Seasonality Forecast
 */
export function holtWintersForecast(history, steps = 6) {
  const regions = ['R01', 'R02', 'R03', 'R04', 'R05'];
  const forecasts = {};
  
  // Model parameters (alpha = level, beta = trend, gamma = seasonal)
  const alpha = 0.3;
  const beta = 0.1;
  const gamma = 0.3;
  const period = 12;
  
  regions.forEach(r => {
    const y = history.map(h => h[r]);
    const n = y.length;
    
    // Initial Level (L0)
    let L = y.slice(0, period).reduce((a, b) => a + b, 0) / period;
    
    // Initial Trend (T0)
    // It compares two full seasons, so with less than that use a small default,
    // the same way backend/models.py does
    let T = 200;
    if (n >= period * 2) {
      T = (y.slice(period, period * 2).reduce((a, b) => a + b, 0) / period - L) / period;
    }
    
    // Initial Seasonals (S)
    const S = Array.from({ length: period }, (_, i) => y[i] / L);
    
    // Smooth over history
    for (let i = 0; i < n; i++) {
      const lastL = L;
      const obs = y[i];
      const sIndex = i % period;
      
      L = alpha * (obs / S[sIndex]) + (1 - alpha) * (lastL + T);
      T = beta * (L - lastL) + (1 - beta) * T;
      S[sIndex] = gamma * (obs / L) + (1 - gamma) * S[sIndex];
    }
    
    // Project future steps
    const regionForecasts = [];
    for (let m = 1; m <= steps; m++) {
      const sIndex = (n + m - 1) % period;
      const forecastVal = Math.max(10000, Math.round((L + m * T) * S[sIndex]));
      regionForecasts.push(forecastVal);
    }
    
    forecasts[r] = regionForecasts;
  });
  
  return forecasts;
}

/**
 * Combined forecasting wrapper with simulation multipliers and rules
 */
export function generateDemandForecast(history, regions, modelType, simulationFactors) {
  const steps = 6;
  let rawForecasts;
  
  if (modelType === 'holt-winters') {
    rawForecasts = holtWintersForecast(history, steps);
  } else {
    rawForecasts = linearRegressionForecast(history, steps);
  }
  
  // Apply regional multipliers, seasonal diseases, festivals, and simulation factors
  const finalForecasts = {};
  
  const regionsMap = {};
  regions.forEach(reg => {
    regionsMap[reg.region_id] = reg;
  });
  
  // Parse simulation factors
  const diseaseOutbreak = simulationFactors.diseaseOutbreak || 1.0;
  const festivalSurge = simulationFactors.festivalSurge || 1.0;
  const climateFactor = simulationFactors.climateMultiplier || 1.0;
  const generalGrowth = simulationFactors.generalGrowth || 1.0;
  
  Object.keys(rawForecasts).forEach(rId => {
    const reg = regionsMap[rId];
    if (!reg) return;
    
    // Base multipliers from region structure
    const baseFest = reg.festival_index; // e.g. 1.05
    const baseDis = reg.disease_index;   // e.g. 1.10
    
    finalForecasts[rId] = rawForecasts[rId].map((val, idx) => {
      // Month 1, 2, 6 correspond to indices 0, 1, 5
      let multiplier = 1.0;
      
      // Apply general growth slider
      multiplier *= generalGrowth;
      
      // Festival index: Applied heavily in month 10 (Oct) - if we forecast month 1 (Jan), month 2 (Feb), etc.
      // We can also simulate sliders:
      multiplier *= (1 + (baseFest - 1) * festivalSurge);
      multiplier *= (1 + (baseDis - 1) * diseaseOutbreak);
      
      // Climate factor adjustment
      if (reg.climate === 'Extreme') {
        multiplier *= (1 + 0.08 * climateFactor);
      } else if (reg.climate === 'Tropical' || reg.climate === 'Humid') {
        multiplier *= (1 + 0.04 * climateFactor);
      }
      
      return Math.round(val * multiplier);
    });
  });
  
  return finalForecasts;
}

/**
 * Production Allocation Engine
 */
export function calculateProductionAllocation(forecastedDemands, monthIndex, plants, regions) {
  // Aggregate demand by region for the given monthIndex (0 = 1 month, 1 = 2 months, 5 = 6 months)
  const regionDemands = regions.map(reg => {
    const demand = forecastedDemands[reg.region_id] ? forecastedDemands[reg.region_id][monthIndex] : 0;
    return {
      region_id: reg.region_id,
      region_name: reg.region_name,
      demand: demand,
      closest_plant: reg.closest_plant
    };
  });
  
  // Set up active plants and their capacities
  const activePlants = plants.map(p => ({
    ...p,
    remainingCapacity: p.active ? p.capacity : 0,
    allocatedDemand: 0,
    details: [] // tracking allocations from regions
  }));
  
  // 1st Pass: Allocate demand to closest active plants
  regionDemands.forEach(rd => {
    let targetPlant = activePlants.find(p => p.plant_id === rd.closest_plant);
    
    // If target plant is inactive, find any active plant
    if (!targetPlant || !targetPlant.active) {
      targetPlant = activePlants.find(p => p.active);
    }
    
    if (targetPlant) {
      const allocation = Math.min(rd.demand, targetPlant.remainingCapacity);
      targetPlant.allocatedDemand += allocation;
      targetPlant.remainingCapacity -= allocation;
      rd.demand -= allocation;
      
      targetPlant.details.push({
        region_id: rd.region_id,
        region_name: rd.region_name,
        amount: allocation
      });
    }
  });
  
  // 2nd Pass: Redistribute overflow (unallocated demand) to nearest plants with remaining capacity
  regionDemands.forEach(rd => {
    if (rd.demand > 0) {
      activePlants.forEach(plant => {
        if (plant.active && plant.remainingCapacity > 0 && rd.demand > 0) {
          const allocation = Math.min(rd.demand, plant.remainingCapacity);
          plant.allocatedDemand += allocation;
          plant.remainingCapacity -= allocation;
          rd.demand -= allocation;
          
          plant.details.push({
            region_id: rd.region_id,
            region_name: rd.region_name,
            amount: allocation,
            isOverflow: true
          });
        }
      });
    }
  });
  
  // Collect final statistics
  const unfulfilledDemand = regionDemands.reduce((sum, rd) => sum + rd.demand, 0);
  const totalCapacity = activePlants.reduce((sum, p) => sum + (p.active ? p.capacity : 0), 0);
  const totalAllocated = activePlants.reduce((sum, p) => sum + p.allocatedDemand, 0);
  
  return {
    allocations: activePlants,
    unfulfilledDemand: unfulfilledDemand,
    totalCapacity: totalCapacity,
    totalAllocated: totalAllocated,
    utilizationRate: totalCapacity > 0 ? (totalAllocated / totalCapacity) * 100 : 0
  };
}
