import React, { useState } from 'react';
import { MapPin, Info, Users, CloudRain, ShieldAlert } from 'lucide-react';

export default function InteractiveMap({ regions, forecastedDemands, monthIndex }) {
  const [selectedRegion, setSelectedRegion] = useState(null);

  // Stylized coordinates for India-like shape (North, West, Central, East, South)
  const mapRegions = [
    {
      id: 'R01',
      name: 'North Region',
      path: 'M 180,40 L 260,70 L 250,150 L 170,140 Z',
      labelX: 200,
      labelY: 90,
      pinX: 210,
      pinY: 100,
    },
    {
      id: 'R04',
      name: 'West Region',
      path: 'M 80,160 L 170,140 L 160,230 L 90,260 Z',
      labelX: 125,
      labelY: 190,
      pinX: 130,
      pinY: 200,
    },
    {
      id: 'R05',
      name: 'Central Region',
      path: 'M 170,140 L 250,150 L 230,240 L 160,230 Z',
      labelX: 200,
      labelY: 180,
      pinX: 200,
      pinY: 190,
    },
    {
      id: 'R03',
      name: 'East Region',
      path: 'M 250,150 L 330,170 L 300,240 L 230,240 Z',
      labelX: 275,
      labelY: 185,
      pinX: 280,
      pinY: 195,
    },
    {
      id: 'R02',
      name: 'South Region',
      path: 'M 160,230 L 230,240 L 190,380 L 150,380 Z',
      labelX: 180,
      labelY: 300,
      pinX: 185,
      pinY: 310,
    },
  ];

  const getDemandColor = (regionId) => {
    const demand = forecastedDemands[regionId] ? forecastedDemands[regionId][monthIndex] : 0;
    
    // Color logic: threshold based on demand pressure
    if (demand > 115000) return 'rgba(239, 68, 68, 0.7)'; // High (Red)
    if (demand > 90000) return 'rgba(245, 158, 11, 0.7)'; // Medium (Amber)
    return 'rgba(16, 185, 129, 0.7)'; // Low (Emerald)
  };

  const getDemandStrokeColor = (regionId) => {
    const demand = forecastedDemands[regionId] ? forecastedDemands[regionId][monthIndex] : 0;
    if (demand > 115000) return '#ef4444';
    if (demand > 90000) return '#f59e0b';
    return '#10b981';
  };

  const getActiveRegionData = () => {
    if (!selectedRegion) return null;
    const regionObj = regions.find(r => r.region_id === selectedRegion);
    const demand = forecastedDemands[selectedRegion] ? forecastedDemands[selectedRegion][monthIndex] : 0;
    return { ...regionObj, demand };
  };

  const activeData = getActiveRegionData();

  return (
    <div className="glass-panel" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <div>
          <h3 style={{ fontSize: '18px', color: 'var(--color-text-primary)' }}>Geospatial Demand Pressure</h3>
          <p style={{ fontSize: '13px', color: 'var(--color-text-secondary)', marginTop: '2px' }}>
            Month {monthIndex === 0 ? '1' : monthIndex === 1 ? '2' : '6'} Forecast Overview
          </p>
        </div>
        <div style={{ display: 'flex', gap: '10px', fontSize: '12px' }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#10b981' }}></span> Low
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#f59e0b' }}></span> Mid
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#ef4444' }}></span> High
          </span>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '20px', flex: 1, flexWrap: 'wrap' }}>
        {/* Map SVG Container */}
        <div style={{ flex: '1.2', display: 'flex', justifyContent: 'center', alignItems: 'center', minWidth: '280px', position: 'relative' }}>
          <svg
            viewBox="0 0 400 420"
            style={{ width: '100%', maxHeight: '380px', filter: 'drop-shadow(0 10px 20px rgba(0,0,0,0.4))' }}
          >
            {/* Background grid representation */}
            <defs>
              <pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse">
                <path d="M 20 0 L 0 0 0 20" fill="none" stroke="rgba(255,255,255,0.02)" strokeWidth="1" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#grid)" rx="10" />

            {/* Region Polygons */}
            {mapRegions.map((mr) => {
              const fillColor = getDemandColor(mr.id);
              const strokeColor = getDemandStrokeColor(mr.id);
              const isSelected = selectedRegion === mr.id;

              return (
                <g key={mr.id} cursor="pointer" onClick={() => setSelectedRegion(mr.id)}>
                  <path
                    d={mr.path}
                    fill={fillColor}
                    stroke={isSelected ? '#06b6d4' : strokeColor}
                    strokeWidth={isSelected ? '3' : '1.5'}
                    style={{
                      transition: 'all 0.3s ease',
                      filter: isSelected ? 'drop-shadow(0 0 8px rgba(6,182,212,0.6))' : 'none'
                    }}
                  />
                  {/* Pin Dot */}
                  <circle cx={mr.pinX} cy={mr.pinY} r="4" fill="#fff" />
                  <circle cx={mr.pinX} cy={mr.pinY} r="8" fill="none" stroke="#fff" strokeWidth="1.5" opacity="0.6" />
                  
                  {/* Label Text */}
                  <text
                    x={mr.labelX}
                    y={mr.labelY}
                    fill="#fff"
                    fontSize="11px"
                    fontWeight="bold"
                    textAnchor="middle"
                    style={{ pointerEvents: 'none', textShadow: '0 2px 4px rgba(0,0,0,0.8)' }}
                  >
                    {mr.name.replace(' Region', '')}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Region Detail Sidebar/Info Panel */}
        <div style={{ flex: '0.8', minWidth: '220px' }}>
          {activeData ? (
            <div className="glass-panel" style={{ padding: '1rem', height: '100%', border: '1px solid rgba(6, 182, 212, 0.2)', background: 'rgba(15, 23, 42, 0.5)' }}>
              <h4 style={{ color: 'var(--color-primary)', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '16px' }}>
                <MapPin size={16} /> {activeData.region_name}
              </h4>
              <div style={{ marginTop: '1rem', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Users size={14} color="var(--color-text-secondary)" />
                  <div>
                    <span style={{ fontSize: '11px', color: 'var(--color-text-secondary)', display: 'block' }}>Population</span>
                    <span style={{ fontSize: '13px', fontWeight: 'bold' }}>{activeData.population.toLocaleString()}</span>
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <CloudRain size={14} color="var(--color-text-secondary)" />
                  <div>
                    <span style={{ fontSize: '11px', color: 'var(--color-text-secondary)', display: 'block' }}>Climate Type</span>
                    <span style={{ fontSize: '13px', fontWeight: 'bold' }}>{activeData.climate}</span>
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <ShieldAlert size={14} color="var(--color-text-secondary)" />
                  <div>
                    <span style={{ fontSize: '11px', color: 'var(--color-text-secondary)', display: 'block' }}>Active Demand</span>
                    <span style={{ fontSize: '14px', fontWeight: 'bold', color: getDemandStrokeColor(activeData.region_id) }}>
                      {activeData.demand.toLocaleString()} units
                    </span>
                  </div>
                </div>
                <div style={{ borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '10px', marginTop: '5px' }}>
                  <span style={{ fontSize: '11px', color: 'var(--color-text-secondary)', display: 'block', marginBottom: '4px' }}>Indices</span>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px' }}>
                    <span>Festival Index: <strong>{(activeData.festival_index).toFixed(2)}x</strong></span>
                    <span>Flu Index: <strong>{(activeData.disease_index).toFixed(2)}x</strong></span>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', height: '100%', color: 'var(--color-text-secondary)', textAlign: 'center', padding: '2rem', border: '1px dashed rgba(255,255,255,0.05)', borderRadius: '12px' }}>
              <Info size={24} style={{ marginBottom: '8px' }} />
              <p style={{ fontSize: '13px' }}>Click on any region in the map to inspect live metrics & stats.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
