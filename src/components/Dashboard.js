import React from 'react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, BarChart, Bar, Cell } from 'recharts';
import { Activity, ShieldAlert, TrendingUp, Cpu } from 'lucide-react';

export default function Dashboard({
  plants,
  regions,
  forecastedDemands,
  allocationData,
  monthIndex,
  historicalDemand
}) {
  const totalForecastedDemand = Object.values(forecastedDemands).reduce(
    (sum, val) => sum + (val ? val[monthIndex] : 0), 0
  );

  const totalCapacity    = allocationData.totalCapacity;
  const totalAllocated   = allocationData.totalAllocated;
  const unfulfilledDemand = allocationData.unfulfilledDemand;
  const utilizationRate  = allocationData.utilizationRate.toFixed(1);

  // ── Chart data ───────────────────────────────
  const getHistoricalTrendData = () => {
    const historyData = historicalDemand.map(hd => ({
      name: hd.month,
      Demand: Object.keys(hd).filter(k => k !== 'month').reduce((s, k) => s + hd[k], 0),
    }));

    const forecastMonths = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    const predictionData = Array.from({ length: 6 }, (_, i) => ({
      name: `F-${forecastMonths[(12 + i) % 12]}`,
      Forecast: Object.values(forecastedDemands).reduce(
        (s, arr) => s + (arr ? arr[i] : 0), 0
      ),
    }));

    return [...historyData, ...predictionData];
  };

  const trendData      = getHistoricalTrendData();
  const regionChartData = regions.map(reg => ({
    name: reg.region_name.replace(' Region', ''),
    Demand: forecastedDemands[reg.region_id]?.[monthIndex] ?? 0,
  }));

  const NEON_COLORS = ['#39ff14','#00ff88','#aaff00','#00ffcc','#80ff00'];

  // Custom tooltip
  const CustomTooltip = ({ active, payload, label }) => {
    if (!active || !payload?.length) return null;
    return (
      <div style={{
        background: 'rgba(5,5,5,0.95)',
        border: '1px solid rgba(57,255,20,0.3)',
        borderRadius: '10px',
        padding: '10px 14px',
        boxShadow: '0 0 20px rgba(57,255,20,0.15)',
        fontFamily: 'var(--font-mono)',
        fontSize: '12px',
        color: 'var(--color-text-primary)',
      }}>
        <div style={{ color: 'var(--color-text-muted)', marginBottom: 4 }}>{label}</div>
        {payload.map(p => (
          <div key={p.name} style={{ color: '#39ff14' }}>
            {p.name}: <strong>{(p.value || 0).toLocaleString()}</strong>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.6rem' }}>

      {/* ── Page Header ─────────────────────────── */}
      <div>
        <div className="section-header">
          <span className="section-dot" />
          <h2 style={{ fontSize: '22px', fontWeight: '800' }}>
            Clinical Operations Dashboard
          </h2>
        </div>
        <p style={{ color: 'var(--color-text-muted)', fontSize: '13px', marginTop: '-8px', fontFamily: 'var(--font-mono)' }}>
          Real-time demand forecasting &amp; supply planning · Paracetamol 500mg
        </p>
        <div className="section-accent-line" />
      </div>

      {/* ── KPI Cards ───────────────────────────── */}
      <div className="grid-cols-3">

        {/* Card 1 */}
        <div className="glass-panel glass-panel-hover" style={{ padding: '1.4rem' }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '1rem' }}>
            <div style={{
              padding: '10px',
              borderRadius: '10px',
              background: 'rgba(57,255,20,0.08)',
              border: '1px solid rgba(57,255,20,0.2)',
              color: 'var(--color-primary)',
              boxShadow: '0 0 12px rgba(57,255,20,0.15)',
            }}>
              <TrendingUp size={20} />
            </div>
            <span style={{ fontSize: '10px', fontFamily: 'var(--font-mono)', color: 'var(--color-text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
              MONTH {monthIndex + 1}
            </span>
          </div>
          <div style={{ fontSize: '26px', fontWeight: '800', fontFamily: 'var(--font-display)', color: 'var(--color-primary)', textShadow: '0 0 20px rgba(57,255,20,0.4)', lineHeight: 1.1 }}>
            {totalForecastedDemand.toLocaleString()}
          </div>
          <div style={{ fontSize: '11px', color: 'var(--color-text-muted)', marginTop: '4px', fontFamily: 'var(--font-mono)' }}>
            forecasted demand · units
          </div>
        </div>

        {/* Card 2 */}
        <div className="glass-panel glass-panel-hover" style={{ padding: '1.4rem' }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '1rem' }}>
            <div style={{
              padding: '10px',
              borderRadius: '10px',
              background: 'rgba(0,255,136,0.08)',
              border: '1px solid rgba(0,255,136,0.2)',
              color: 'var(--color-secondary)',
              boxShadow: '0 0 12px rgba(0,255,136,0.15)',
            }}>
              <Activity size={20} />
            </div>
            <span style={{ fontSize: '10px', fontFamily: 'var(--font-mono)', color: 'var(--color-text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
              CAPACITY
            </span>
          </div>
          <div style={{ fontSize: '26px', fontWeight: '800', fontFamily: 'var(--font-display)', color: 'var(--color-secondary)', textShadow: '0 0 20px rgba(0,255,136,0.4)', lineHeight: 1.1 }}>
            {utilizationRate}%
          </div>
          <div style={{ fontSize: '11px', color: 'var(--color-text-muted)', marginTop: '4px', fontFamily: 'var(--font-mono)' }}>
            {totalAllocated.toLocaleString()} / {totalCapacity.toLocaleString()} units
          </div>
          {/* Mini bar */}
          <div style={{ marginTop: '12px', height: '4px', background: 'rgba(255,255,255,0.06)', borderRadius: '3px', overflow: 'hidden' }}>
            <div style={{
              height: '100%',
              width: `${Math.min(100, utilizationRate)}%`,
              background: 'linear-gradient(90deg, #39ff14, #00ff88)',
              borderRadius: '3px',
              boxShadow: '0 0 8px rgba(57,255,20,0.5)',
              transition: 'width 0.6s ease',
            }} />
          </div>
        </div>

        {/* Card 3 */}
        <div
          className={`glass-panel glass-panel-hover ${unfulfilledDemand > 0 ? 'pulse-danger' : ''}`}
          style={{
            padding: '1.4rem',
            borderColor: unfulfilledDemand > 0 ? 'rgba(255,45,85,0.35)' : 'var(--border-color)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '1rem' }}>
            <div style={{
              padding: '10px',
              borderRadius: '10px',
              background: unfulfilledDemand > 0 ? 'rgba(255,45,85,0.1)' : 'rgba(57,255,20,0.08)',
              border: `1px solid ${unfulfilledDemand > 0 ? 'rgba(255,45,85,0.3)' : 'rgba(57,255,20,0.2)'}`,
              color: unfulfilledDemand > 0 ? 'var(--color-danger)' : 'var(--color-primary)',
            }}>
              <ShieldAlert size={20} />
            </div>
            <span className={`badge ${unfulfilledDemand > 0 ? 'badge-danger' : 'badge-success'}`}>
              {unfulfilledDemand > 0 ? 'SHORTAGE' : 'STABLE'}
            </span>
          </div>
          <div style={{
            fontSize: '26px', fontWeight: '800', fontFamily: 'var(--font-display)',
            color: unfulfilledDemand > 0 ? 'var(--color-danger)' : 'var(--color-primary)',
            lineHeight: 1.1,
          }}>
            {unfulfilledDemand > 0 ? unfulfilledDemand.toLocaleString() : '0'}
          </div>
          <div style={{ fontSize: '11px', color: 'var(--color-text-muted)', marginTop: '4px', fontFamily: 'var(--font-mono)' }}>
            unfulfilled demand · units
          </div>
        </div>
      </div>

      {/* ── Charts ──────────────────────────────── */}
      <div className="grid-cols-3">

        {/* Area Chart — span 2 */}
        <div className="glass-panel" style={{ padding: '1.6rem', gridColumn: 'span 2' }}>
          <h3 style={{ fontSize: '14px', fontWeight: '700', color: 'var(--color-text-primary)', marginBottom: '1.4rem', fontFamily: 'var(--font-display)' }}>
            18-Month Demand Lifecycle Trend
          </h3>
          <div style={{ height: '280px' }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendData}>
                <defs>
                  <linearGradient id="grad-demand" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="#39ff14" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#39ff14" stopOpacity={0.01} />
                  </linearGradient>
                  <linearGradient id="grad-forecast" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="#00ff88" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#00ff88" stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="name" stroke="var(--color-text-muted)" fontSize={10} tickLine={false} axisLine={false} fontFamily="var(--font-mono)" />
                <YAxis stroke="var(--color-text-muted)" fontSize={10} tickLine={false} axisLine={false} fontFamily="var(--font-mono)" />
                <Tooltip content={<CustomTooltip />} />
                <Area type="monotone" dataKey="Demand"   stroke="#39ff14" strokeWidth={2} fill="url(#grad-demand)"   dot={false} />
                <Area type="monotone" dataKey="Forecast" stroke="#00ff88" strokeWidth={2} fill="url(#grad-forecast)" dot={false} strokeDasharray="5 3" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Bar Chart */}
        <div className="glass-panel" style={{ padding: '1.6rem' }}>
          <h3 style={{ fontSize: '14px', fontWeight: '700', color: 'var(--color-text-primary)', marginBottom: '1.4rem', fontFamily: 'var(--font-display)' }}>
            Demand by Region
          </h3>
          <div style={{ height: '280px' }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={regionChartData} layout="vertical">
                <XAxis type="number" stroke="var(--color-text-muted)" fontSize={10} tickLine={false} axisLine={false} fontFamily="var(--font-mono)" />
                <YAxis dataKey="name" type="category" stroke="var(--color-text-muted)" fontSize={10} tickLine={false} axisLine={false} width={68} fontFamily="var(--font-mono)" />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="Demand" radius={[0, 5, 5, 0]}>
                  {regionChartData.map((_, index) => (
                    <Cell key={index} fill={NEON_COLORS[index % NEON_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* ── Plant Status Table ───────────────────── */}
      <div className="glass-panel" style={{ padding: '1.6rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '1.2rem' }}>
          <Cpu size={16} color="var(--color-primary)" style={{ filter: 'drop-shadow(0 0 6px var(--color-primary-glow))' }} />
          <h3 style={{ fontSize: '14px', fontWeight: '700', color: 'var(--color-text-primary)', fontFamily: 'var(--font-display)' }}>
            Manufacturing Plant Status &amp; Allocations
          </h3>
        </div>
        <table className="custom-table">
          <thead>
            <tr>
              <th>Plant ID</th>
              <th>Plant Name</th>
              <th>Location</th>
              <th>Allocated</th>
              <th>Capacity</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {allocationData.allocations.map(plant => {
              const util = plant.capacity > 0 ? (plant.allocated_demand / plant.capacity) * 100 : 0;
              let label = 'Inactive', cls = 'badge-muted';
              if (plant.active) {
                if (util > 95)      { label = 'Overloaded';    cls = 'badge-danger';  }
                else if (util > 60) { label = 'Optimal';       cls = 'badge-success'; }
                else                { label = 'Underutilized'; cls = 'badge-warning'; }
              }
              return (
                <tr key={plant.plant_id}>
                  <td style={{ fontWeight: '700', color: 'var(--color-primary)', fontFamily: 'var(--font-mono)', textShadow: '0 0 8px rgba(57,255,20,0.3)' }}>
                    {plant.plant_id}
                  </td>
                  <td>{plant.plant_name}</td>
                  <td style={{ color: 'var(--color-text-secondary)' }}>{plant.location}</td>
                  <td style={{ fontFamily: 'var(--font-mono)' }}>{(plant.allocated_demand || 0).toLocaleString()} u</td>
                  <td style={{ fontFamily: 'var(--font-mono)' }}>{plant.capacity.toLocaleString()} u</td>
                  <td><span className={`badge ${cls}`}>{label} · {util.toFixed(0)}%</span></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
