import React from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer, CartesianGrid } from 'recharts';
import { Sliders, RefreshCw, Zap, TrendingUp } from 'lucide-react';

export default function Simulation({
  regions,
  forecastedDemands, // current simulated forecasts
  baselineDemands,   // initial baseline forecasts (no sliders applied)
  simulationFactors,
  setSimulationFactors,
  monthIndex
}) {
  
  // Calculate total baseline vs simulated demand for target month index
  const totalBaseline = Object.values(baselineDemands).reduce(
    (sum, val) => sum + (val ? val[monthIndex] : 0),
    0
  );

  const totalSimulated = Object.values(forecastedDemands).reduce(
    (sum, val) => sum + (val ? val[monthIndex] : 0),
    0
  );

  const netDifference = totalSimulated - totalBaseline;

  // Process data for the comparison chart
  const comparisonChartData = regions.map(reg => {
    const baseline = baselineDemands[reg.region_id] ? baselineDemands[reg.region_id][monthIndex] : 0;
    const simulated = forecastedDemands[reg.region_id] ? forecastedDemands[reg.region_id][monthIndex] : 0;
    return {
      name: reg.region_name.replace(' Region', ''),
      Baseline: baseline,
      Simulated: simulated
    };
  });

  // Slider change handler
  const handleSliderChange = (key, val) => {
    setSimulationFactors({
      ...simulationFactors,
      [key]: parseFloat(val)
    });
  };

  // Reset sliders
  const resetSliders = () => {
    setSimulationFactors({
      diseaseOutbreak: 1.0,
      festivalSurge: 1.0,
      climateMultiplier: 1.0,
      generalGrowth: 1.0
    });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      
      {/* Page Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h2 style={{ fontSize: '24px', fontWeight: '800', fontFamily: 'var(--font-display)', color: 'var(--color-text-primary)' }}>
            What-If Scenario Simulator
          </h2>
          <p style={{ color: 'var(--color-text-secondary)', fontSize: '14px', marginTop: '2px' }}>
            Simulate environmental shifts, epidemics, or cultural spikes and see immediate impacts on production.
          </p>
        </div>

        <button 
          onClick={resetSliders}
          style={{
            padding: '8px 16px',
            borderRadius: '10px',
            border: '1px solid rgba(255,255,255,0.08)',
            background: 'var(--bg-sidebar)',
            color: '#fff',
            fontSize: '13px',
            fontWeight: '600',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '6px'
          }}
        >
          <RefreshCw size={14} /> Reset Scenarios
        </button>
      </div>

      {/* Main Grid split: Sliders on left, chart on right */}
      <div className="grid-cols-3">
        
        {/* Sliders Console */}
        <div className="glass-panel" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <h3 style={{ fontSize: '16px', color: 'var(--color-text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Sliders size={18} color="var(--color-primary)" /> Simulation Controls
          </h3>

          {/* Slider 1: Disease Outbreak */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', fontSize: '13px' }}>
              <span>Flu Outbreak Level</span>
              <span style={{ color: 'var(--color-primary)', fontWeight: 'bold' }}>
                {simulationFactors.diseaseOutbreak.toFixed(1)}x
              </span>
            </div>
            <input 
              type="range" 
              min="0.5" 
              max="2.5" 
              step="0.1" 
              value={simulationFactors.diseaseOutbreak} 
              onChange={e => handleSliderChange('diseaseOutbreak', e.target.value)} 
            />
            <span style={{ fontSize: '10px', color: 'var(--color-text-muted)', display: 'block', marginTop: '4px' }}>
              Simulates localized disease spikes (e.g. flu season).
            </span>
          </div>

          {/* Slider 2: Festivals */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', fontSize: '13px' }}>
              <span>Festival Season Peak</span>
              <span style={{ color: 'var(--color-primary)', fontWeight: 'bold' }}>
                {simulationFactors.festivalSurge.toFixed(1)}x
              </span>
            </div>
            <input 
              type="range" 
              min="0.5" 
              max="2.5" 
              step="0.1" 
              value={simulationFactors.festivalSurge} 
              onChange={e => handleSliderChange('festivalSurge', e.target.value)} 
            />
            <span style={{ fontSize: '10px', color: 'var(--color-text-muted)', display: 'block', marginTop: '4px' }}>
              Simulates cultural festival surges.
            </span>
          </div>

          {/* Slider 3: Climate Change */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', fontSize: '13px' }}>
              <span>Climate Extremity Shift</span>
              <span style={{ color: 'var(--color-primary)', fontWeight: 'bold' }}>
                {simulationFactors.climateMultiplier.toFixed(1)}x
              </span>
            </div>
            <input 
              type="range" 
              min="0.5" 
              max="2.5" 
              step="0.1" 
              value={simulationFactors.climateMultiplier} 
              onChange={e => handleSliderChange('climateMultiplier', e.target.value)} 
            />
            <span style={{ fontSize: '10px', color: 'var(--color-text-muted)', display: 'block', marginTop: '4px' }}>
              Simulates weather extremity shifts affecting medicine distribution.
            </span>
          </div>

          {/* Slider 4: General Growth */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', fontSize: '13px' }}>
              <span>General Market Growth</span>
              <span style={{ color: 'var(--color-primary)', fontWeight: 'bold' }}>
                {simulationFactors.generalGrowth.toFixed(1)}x
              </span>
            </div>
            <input 
              type="range" 
              min="0.8" 
              max="1.5" 
              step="0.05" 
              value={simulationFactors.generalGrowth} 
              onChange={e => handleSliderChange('generalGrowth', e.target.value)} 
            />
            <span style={{ fontSize: '10px', color: 'var(--color-text-muted)', display: 'block', marginTop: '4px' }}>
              Simulates macro population growth or sales expansions.
            </span>
          </div>

        </div>

        {/* Visual Comparison Chart */}
        <div className="glass-panel" style={{ padding: '1.5rem', gridColumn: 'span 2', display: 'flex', flexDirection: 'column' }}>
          <h3 style={{ fontSize: '16px', color: 'var(--color-text-primary)', marginBottom: '1.5rem' }}>
            Baseline vs Simulated Regional Demand Comparison
          </h3>

          <div style={{ height: '300px', flex: 1 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={comparisonChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.02)" />
                <XAxis dataKey="name" stroke="var(--color-text-muted)" fontSize={11} tickLine={false} />
                <YAxis stroke="var(--color-text-muted)" fontSize={11} tickLine={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: 'var(--bg-sidebar)', borderColor: 'rgba(255,255,255,0.1)', color: '#fff', borderRadius: '10px' }}
                />
                <Legend verticalAlign="top" height={36} wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="Baseline" fill="rgba(255, 255, 255, 0.15)" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Simulated" fill="var(--color-primary)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>

      {/* Bottom Row: Net Impact Indicators */}
      <div className="grid-cols-2">
        {/* Net Change Card */}
        <div className="glass-panel" style={{ padding: '1.5rem', display: 'flex', gap: '1rem', alignItems: 'center' }}>
          <div style={{ padding: '12px', borderRadius: '12px', background: netDifference >= 0 ? 'rgba(6,182,212,0.1)' : 'rgba(16,185,129,0.1)', color: netDifference >= 0 ? 'var(--color-primary)' : 'var(--color-success)' }}>
            <Zap size={24} />
          </div>
          <div>
            <span style={{ fontSize: '12px', color: 'var(--color-text-secondary)', display: 'block' }}>Net Demand Impact</span>
            <span style={{ fontSize: '20px', fontWeight: 'bold', fontFamily: 'var(--font-display)', color: netDifference >= 0 ? 'var(--color-warning)' : 'var(--color-success)' }}>
              {netDifference >= 0 ? '+' : ''}{netDifference.toLocaleString()} units
            </span>
          </div>
        </div>

        {/* Forecast Target Total Card */}
        <div className="glass-panel" style={{ padding: '1.5rem', display: 'flex', gap: '1rem', alignItems: 'center' }}>
          <div style={{ padding: '12px', borderRadius: '12px', background: 'rgba(168,85,247,0.1)', color: 'var(--color-accent)' }}>
            <TrendingUp size={24} />
          </div>
          <div>
            <span style={{ fontSize: '12px', color: 'var(--color-text-secondary)', display: 'block' }}>Simulated Aggregate Demand</span>
            <span style={{ fontSize: '20px', fontWeight: 'bold', fontFamily: 'var(--font-display)' }}>
              {totalSimulated.toLocaleString()} units <span style={{ fontSize: '12px', color: 'var(--color-text-muted)', fontWeight: 'normal' }}>(was {totalBaseline.toLocaleString()} units)</span>
            </span>
          </div>
        </div>
      </div>

    </div>
  );
}
