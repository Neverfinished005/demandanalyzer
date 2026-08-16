import React from 'react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend, CartesianGrid } from 'recharts';
import { BrainCircuit, Calculator } from 'lucide-react';

export default function Forecast({
  regions,
  forecastedDemands,
  modelType,
  setModelType
}) {
  // Process data for the 6-month forecast chart
  const months = ['Month 1', 'Month 2', 'Month 3', 'Month 4', 'Month 5', 'Month 6'];
  const chartData = months.map((m, idx) => {
    const dataPoint = { name: m };
    regions.forEach(r => {
      dataPoint[r.region_name] = forecastedDemands[r.region_id] ? forecastedDemands[r.region_id][idx] : 0;
    });
    return dataPoint;
  });

  const COLORS = ['#06b6d4', '#3b82f6', '#a855f7', '#f59e0b', '#10b981'];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      
      {/* Page Header and Model Selector */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h2 style={{ fontSize: '24px', fontWeight: '800', fontFamily: 'var(--font-display)', color: 'var(--color-text-primary)' }}>
            Demand Forecasting Analysis
          </h2>
          <p style={{ color: 'var(--color-text-secondary)', fontSize: '14px', marginTop: '2px' }}>
            Compare predictive statistical models and evaluate 6-month regional trends.
          </p>
        </div>
        
        {/* Toggle Mode */}
        <div style={{ display: 'inline-flex', padding: '4px', borderRadius: '12px', background: 'var(--bg-sidebar)', border: '1px solid rgba(255,255,255,0.05)' }}>
          <button 
            onClick={() => setModelType('holt-winters')}
            style={{
              padding: '8px 16px',
              borderRadius: '8px',
              border: 'none',
              fontSize: '13px',
              fontWeight: '600',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              backgroundColor: modelType === 'holt-winters' ? 'var(--color-primary)' : 'transparent',
              color: modelType === 'holt-winters' ? '#fff' : 'var(--color-text-secondary)',
              transition: 'all 0.2s ease'
            }}
          >
            <BrainCircuit size={14} /> Holt-Winters
          </button>
          <button 
            onClick={() => setModelType('linear-regression')}
            style={{
              padding: '8px 16px',
              borderRadius: '8px',
              border: 'none',
              fontSize: '13px',
              fontWeight: '600',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              backgroundColor: modelType === 'linear-regression' ? 'var(--color-primary)' : 'transparent',
              color: modelType === 'linear-regression' ? '#fff' : 'var(--color-text-secondary)',
              transition: 'all 0.2s ease'
            }}
          >
            <Calculator size={14} /> Linear Regression
          </button>
        </div>
      </div>

      {/* Main Forecast Trend Chart */}
      <div className="glass-panel" style={{ padding: '1.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
          <h3 style={{ fontSize: '16px', color: 'var(--color-text-primary)' }}>6-Month Forecast Progression (Paracetamol 500mg)</h3>
          <span style={{ fontSize: '12px', color: 'var(--color-text-secondary)', fontStyle: 'italic' }}>
            Model Applied: {modelType === 'holt-winters' ? 'Triple Exponential Smoothing' : 'Linear Regression Trendline'}
          </span>
        </div>
        <div style={{ height: '350px' }}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.02)" />
              <XAxis dataKey="name" stroke="var(--color-text-muted)" fontSize={11} tickLine={false} />
              <YAxis stroke="var(--color-text-muted)" fontSize={11} tickLine={false} />
              <Tooltip 
                contentStyle={{ backgroundColor: 'var(--bg-sidebar)', borderColor: 'rgba(255,255,255,0.1)', color: '#fff', borderRadius: '10px' }}
              />
              <Legend verticalAlign="top" height={36} wrapperStyle={{ fontSize: '12px' }} />
              {regions.map((reg, idx) => (
                <Line 
                  key={reg.region_id}
                  type="monotone" 
                  dataKey={reg.region_name} 
                  stroke={COLORS[idx % COLORS.length]} 
                  strokeWidth={2.5}
                  dot={{ r: 4 }}
                  activeDot={{ r: 6 }}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Forecast Data Table */}
      <div className="glass-panel" style={{ padding: '1.5rem' }}>
        <h3 style={{ fontSize: '16px', color: 'var(--color-text-primary)', marginBottom: '1.2rem' }}>Forecast Quantities Breakdown by Target Month</h3>
        <table className="custom-table">
          <thead>
            <tr>
              <th>Region</th>
              <th>Climate</th>
              <th>Population</th>
              <th>Month 1 Forecast</th>
              <th>Month 2 Forecast</th>
              <th>Month 6 Forecast</th>
            </tr>
          </thead>
          <tbody>
            {regions.map((reg) => {
              const demands = forecastedDemands[reg.region_id] || [0, 0, 0, 0, 0, 0];
              return (
                <tr key={reg.region_id}>
                  <td style={{ fontWeight: 'bold' }}>{reg.region_name}</td>
                  <td>{reg.climate}</td>
                  <td>{reg.population.toLocaleString()}</td>
                  <td style={{ color: 'var(--color-primary)', fontWeight: 'bold' }}>
                    {demands[0].toLocaleString()} units
                  </td>
                  <td style={{ color: 'var(--color-secondary)', fontWeight: 'bold' }}>
                    {demands[1].toLocaleString()} units
                  </td>
                  <td style={{ color: 'var(--color-accent)', fontWeight: 'bold' }}>
                    {demands[5].toLocaleString()} units
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
