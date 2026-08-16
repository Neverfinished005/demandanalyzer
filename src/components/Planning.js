import React from 'react';
import { Download, CheckCircle, AlertTriangle, Layers } from 'lucide-react';

export default function Planning({
  plants,
  regions,
  allocationData,
  monthIndex,
  setMonthIndex
}) {
  const totalForecasted = allocationData.totalAllocated + allocationData.unfulfilledDemand;

  // CSV Exporter handler
  const exportToCSV = () => {
    const monthName = monthIndex === 0 ? '1-Month' : monthIndex === 1 ? '2-Month' : '6-Month';
    
    // Headers
    let csvContent = 'data:text/csv;charset=utf-8,';
    csvContent += 'Plant ID,Plant Name,Location,Total Capacity (Units),Allocated Production (Units),Remaining Capacity (Units),Utilization Rate (%),Status\n';
    
    // Rows
    allocationData.allocations.forEach(plant => {
      const util = plant.capacity > 0 ? ((plant.allocatedDemand / plant.capacity) * 100).toFixed(1) : '0';
      let status = 'Inactive';
      if (plant.active) {
        status = util > 95 ? 'Overloaded' : util > 60 ? 'Optimal' : 'Underutilized';
      }
      
      const row = [
        plant.plant_id,
        `"${plant.plant_name}"`,
        plant.location,
        plant.capacity,
        plant.allocatedDemand,
        plant.remainingCapacity,
        util,
        status
      ].join(',');
      
      csvContent += row + '\n';
    });

    // Unfulfilled demand row
    csvContent += `\nUnfulfilled Shortage Demand,,,${allocationData.unfulfilledDemand},,,\n`;
    
    // Trigger download
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `production_plan_${monthName}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      
      {/* Page Header and Month Picker */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h2 style={{ fontSize: '24px', fontWeight: '800', fontFamily: 'var(--font-display)', color: 'var(--color-text-primary)' }}>
            Production Allocation Planning
          </h2>
          <p style={{ color: 'var(--color-text-secondary)', fontSize: '14px', marginTop: '2px' }}>
            Allocate forecasted demand to active plants and manage supply surpluses or deficits.
          </p>
        </div>

        {/* Month selector tabs */}
        <div style={{ display: 'inline-flex', padding: '4px', borderRadius: '12px', background: 'var(--bg-sidebar)', border: '1px solid rgba(255,255,255,0.05)' }}>
          {[
            { label: '1 Month', idx: 0 },
            { label: '2 Months', idx: 1 },
            { label: '6 Months', idx: 5 }
          ].map((item) => (
            <button 
              key={item.idx}
              onClick={() => setMonthIndex(item.idx)}
              style={{
                padding: '8px 16px',
                borderRadius: '8px',
                border: 'none',
                fontSize: '13px',
                fontWeight: '600',
                cursor: 'pointer',
                backgroundColor: monthIndex === item.idx ? 'var(--color-primary)' : 'transparent',
                color: monthIndex === item.idx ? '#fff' : 'var(--color-text-secondary)',
                transition: 'all 0.2s ease'
              }}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Summary Banner */}
      <div 
        className="glass-panel" 
        style={{ 
          padding: '1.5rem', 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'center', 
          flexWrap: 'wrap', 
          gap: '1.5rem',
          background: 'linear-gradient(90deg, rgba(20, 27, 45, 0.8), rgba(15, 23, 42, 0.8))',
          borderLeft: `4px solid ${allocationData.unfulfilledDemand > 0 ? 'var(--color-danger)' : 'var(--color-primary)'}`
        }}
      >
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          {allocationData.unfulfilledDemand > 0 ? (
            <AlertTriangle size={28} color="var(--color-danger)" />
          ) : (
            <CheckCircle size={28} color="var(--color-success)" />
          )}
          <div>
            <h4 style={{ fontSize: '16px', color: 'var(--color-text-primary)' }}>
              {allocationData.unfulfilledDemand > 0 
                ? 'Supply Deficit Detected' 
                : 'Supply Plan Fully Balanced'}
            </h4>
            <p style={{ fontSize: '13px', color: 'var(--color-text-secondary)', marginTop: '2px' }}>
              {allocationData.unfulfilledDemand > 0 
                ? `Active plants are under capacity by ${allocationData.unfulfilledDemand.toLocaleString()} units.` 
                : 'All regional demand successfully routed within active manufacturing limits.'}
            </p>
          </div>
        </div>

        <button onClick={exportToCSV} className="glow-btn">
          <Download size={16} /> Export Production Plan
        </button>
      </div>

      {/* Main Allocation Details */}
      <div className="glass-panel" style={{ padding: '1.5rem' }}>
        <h3 style={{ fontSize: '16px', color: 'var(--color-text-primary)', marginBottom: '1.2rem' }}>
          Plant Load Routing Sheets
        </h3>
        
        <table className="custom-table">
          <thead>
            <tr>
              <th>Plant Details</th>
              <th>Status</th>
              <th>Production Capacity</th>
              <th>Allocated Load</th>
              <th>Remaining Capacity</th>
              <th>Regional Allocations</th>
            </tr>
          </thead>
          <tbody>
            {allocationData.allocations.map((plant) => {
              const util = plant.capacity > 0 ? (plant.allocatedDemand / plant.capacity) * 100 : 0;
              let statusLabel = 'Inactive';
              let statusColor = 'var(--color-text-muted)';
              
              if (plant.active) {
                if (util > 95) {
                  statusLabel = 'Overloaded';
                  statusColor = 'var(--color-danger)';
                } else if (util > 60) {
                  statusLabel = 'Optimal';
                  statusColor = 'var(--color-success)';
                } else {
                  statusLabel = 'Underutilized';
                  statusColor = 'var(--color-warning)';
                }
              }

              return (
                <tr key={plant.plant_id}>
                  {/* Plant ID & Name */}
                  <td>
                    <div style={{ fontWeight: 'bold', fontSize: '14px' }}>{plant.plant_name}</div>
                    <div style={{ fontSize: '11px', color: 'var(--color-text-secondary)' }}>ID: {plant.plant_id} | Location: {plant.location}</div>
                  </td>
                  
                  {/* Status */}
                  <td>
                    <span style={{ fontSize: '11px', fontWeight: 'bold', color: statusColor }}>
                      ● {statusLabel}
                    </span>
                  </td>

                  {/* Capacity */}
                  <td>{plant.capacity.toLocaleString()} units</td>

                  {/* Allocated Load */}
                  <td style={{ fontWeight: 'bold' }}>{plant.allocatedDemand.toLocaleString()} units</td>

                  {/* Remaining Capacity */}
                  <td style={{ color: plant.remainingCapacity === 0 ? 'var(--color-text-secondary)' : 'var(--color-primary)' }}>
                    {plant.remainingCapacity.toLocaleString()} units
                  </td>

                  {/* Routing break up */}
                  <td>
                    {plant.details && plant.details.length > 0 ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                        {plant.details.map((detail, idx) => (
                          <div 
                            key={idx} 
                            style={{ 
                              fontSize: '11px', 
                              backgroundColor: detail.isOverflow ? 'rgba(245,158,11,0.05)' : 'rgba(255,255,255,0.02)',
                              border: detail.isOverflow ? '1px dashed rgba(245,158,11,0.2)' : '1px solid rgba(255,255,255,0.03)',
                              borderRadius: '4px',
                              padding: '2px 6px',
                              display: 'flex',
                              justifyContent: 'space-between',
                              color: detail.isOverflow ? 'var(--color-warning)' : 'var(--color-text-primary)'
                            }}
                          >
                            <span>{detail.region_name}</span>
                            <span>{detail.amount.toLocaleString()}</span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <span style={{ fontSize: '12px', color: 'var(--color-text-muted)', fontStyle: 'italic' }}>No Allocations</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Scenario Logic/Summary Cards */}
      <div className="grid-cols-2">
        
        {/* allocation details */}
        <div className="glass-panel" style={{ padding: '1.5rem' }}>
          <h4 style={{ fontSize: '16px', color: 'var(--color-text-primary)', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Layers size={18} color="var(--color-primary)" /> Routing Methodology
          </h4>
          <p style={{ fontSize: '13px', color: 'var(--color-text-secondary)', lineHeight: '1.6' }}>
            The planning system operates under an **optimised proximity allocation model**:
          </p>
          <ul style={{ fontSize: '13px', color: 'var(--color-text-secondary)', marginLeft: '1.2rem', marginTop: '8px', lineHeight: '1.6', display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <li><strong>Primary Pass:</strong> Demand is automatically routed to the closest active plant matching the region's geographical identifier.</li>
            <li><strong>Secondary Pass:</strong> If a plant's capacity is fully saturated (100% load), the excess overflow is dynamically routed to the nearest active plant with remaining capacity.</li>
            <li><strong>Alert State:</strong> If total demand across all regions exceeds aggregate manufacturing capacities, a <strong>Supply Shortage Alert</strong> is triggered.</li>
          </ul>
        </div>

        {/* plan balance */}
        <div className="glass-panel" style={{ padding: '1.5rem' }}>
          <h4 style={{ fontSize: '16px', color: 'var(--color-text-primary)', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <AlertTriangle size={18} color="var(--color-warning)" /> Load Balance Summary
          </h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '8px' }}>
              <span color="var(--color-text-secondary)">Total Forecasted Demand:</span>
              <span style={{ fontWeight: 'bold' }}>{totalForecasted.toLocaleString()} units</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '8px' }}>
              <span color="var(--color-text-secondary)">Active Capacity Limit:</span>
              <span style={{ fontWeight: 'bold' }}>{allocationData.totalCapacity.toLocaleString()} units</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '8px' }}>
              <span color="var(--color-text-secondary)">Allocated Output:</span>
              <span style={{ fontWeight: 'bold', color: 'var(--color-success)' }}>{allocationData.totalAllocated.toLocaleString()} units</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
              <span color="var(--color-text-secondary)">Unfulfilled (Shortage):</span>
              <span style={{ fontWeight: 'bold', color: allocationData.unfulfilledDemand > 0 ? 'var(--color-danger)' : 'var(--color-success)' }}>
                {allocationData.unfulfilledDemand.toLocaleString()} units
              </span>
            </div>
          </div>
        </div>

      </div>

    </div>
  );
}
