import React, { useState } from 'react';
import { Plus, ToggleLeft, ToggleRight, Download, Upload, Info, RefreshCw } from 'lucide-react';

export default function DataInput({
  plants,
  setPlants,
  regions,
  setRegions,
  resetToDefault
}) {
  // Local Form states
  const [newPlant, setNewPlant] = useState({ name: '', location: '', capacity: '' });
  const [editingRegion, setEditingRegion] = useState({
    region_id: 'R01',
    population: '',
    climate: 'Extreme',
    festival_index: '1.0',
    disease_index: '1.0'
  });

  // Handle adding a plant
  const handleAddPlant = (e) => {
    e.preventDefault();
    if (!newPlant.name || !newPlant.location || !newPlant.capacity) {
      alert('Please fill all fields');
      return;
    }

    const nextId = `P0${plants.length + 1}`;
    const plantObj = {
      plant_id: nextId,
      plant_name: newPlant.name,
      location: newPlant.location,
      capacity: parseInt(newPlant.capacity, 10),
      active: true
    };

    setPlants([...plants, plantObj]);
    setNewPlant({ name: '', location: '', capacity: '' });
  };

  // Toggle plant activity
  const togglePlantActive = (plantId) => {
    setPlants(
      plants.map(p => p.plant_id === plantId ? { ...p, active: !p.active } : p)
    );
  };

  // Handle editing region data
  const handleEditRegion = (e) => {
    e.preventDefault();
    setRegions(
      regions.map(r => r.region_id === editingRegion.region_id ? {
        ...r,
        population: editingRegion.population ? parseInt(editingRegion.population, 10) : r.population,
        climate: editingRegion.climate,
        festival_index: parseFloat(editingRegion.festival_index),
        disease_index: parseFloat(editingRegion.disease_index)
      } : r)
    );
    alert('Region parameters updated successfully!');
  };

  // Trigger loading details of region to edit
  const loadRegionToEdit = (regionId) => {
    const reg = regions.find(r => r.region_id === regionId);
    if (reg) {
      setEditingRegion({
        region_id: reg.region_id,
        population: reg.population.toString(),
        climate: reg.climate,
        festival_index: reg.festival_index.toString(),
        disease_index: reg.disease_index.toString()
      });
    }
  };

  // CSV Template Exporters
  const downloadPlantTemplate = () => {
    let csv = 'data:text/csv;charset=utf-8,';
    csv += 'plant_id,plant_name,location,capacity,active\n';
    plants.forEach(p => {
      csv += `${p.plant_id},"${p.plant_name}",${p.location},${p.capacity},${p.active}\n`;
    });
    triggerDownload(csv, 'production_units_template.csv');
  };

  const downloadRegionTemplate = () => {
    let csv = 'data:text/csv;charset=utf-8,';
    csv += 'region_id,region_name,population,climate,festival_index,disease_index,closest_plant\n';
    regions.forEach(r => {
      csv += `${r.region_id},"${r.region_name}",${r.population},${r.climate},${r.festival_index},${r.disease_index},${r.closest_plant}\n`;
    });
    triggerDownload(csv, 'regions_template.csv');
  };

  const triggerDownload = (csvContent, filename) => {
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // CSV Upload File Parser (Simple Parser)
  const handleCSVUpload = (e, targetType) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target.result;
      const lines = text.split('\n').map(line => line.trim()).filter(line => line.length > 0);
      if (lines.length <= 1) {
        alert('Invalid CSV structure (empty or missing data rows)');
        return;
      }

      // Read headers
      const headers = lines[0].split(',').map(h => h.trim().replace(/['"]/g, ''));
      
      try {
        const rows = lines.slice(1).map(line => {
          // simple split by comma, ignoring commas inside quotes
          const regex = /(".*?"|[^",\s]+)(?=\s*,|\s*$)/g;
          const matches = line.match(regex) || line.split(',');
          const rowObj = {};
          headers.forEach((header, idx) => {
            let val = matches[idx] ? matches[idx].trim().replace(/['"]/g, '') : '';
            rowObj[header] = val;
          });
          return rowObj;
        });

        if (targetType === 'plants') {
          const parsedPlants = rows.map(r => ({
            plant_id: r.plant_id || `P0${Math.floor(Math.random() * 100)}`,
            plant_name: r.plant_name || 'Unnamed Plant',
            location: r.location || 'Unknown',
            capacity: parseInt(r.capacity, 10) || 100000,
            active: r.active === 'true' || r.active === true
          }));
          setPlants(parsedPlants);
          alert('Plants loaded successfully from CSV!');
        } else if (targetType === 'regions') {
          const parsedRegions = rows.map(r => ({
            region_id: r.region_id,
            region_name: r.region_name || 'Unnamed Region',
            population: parseInt(r.population, 10) || 10000000,
            climate: r.climate || 'Temperate',
            festival_index: parseFloat(r.festival_index) || 1.0,
            disease_index: parseFloat(r.disease_index) || 1.0,
            closest_plant: r.closest_plant || 'P01'
          }));
          setRegions(parsedRegions);
          alert('Regions loaded successfully from CSV!');
        }
      } catch (err) {
        console.error(err);
        alert('Failed to parse CSV. Please ensure the format matches the templates.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h2 style={{ fontSize: '24px', fontWeight: '800', fontFamily: 'var(--font-display)', color: 'var(--color-text-primary)' }}>
            Data Intake & Configurations
          </h2>
          <p style={{ color: 'var(--color-text-secondary)', fontSize: '14px', marginTop: '2px' }}>
            Add manufacturing plants, edit regional indices, or upload bulk files via CSV.
          </p>
        </div>
        
        {/* Reset button */}
        <button 
          onClick={resetToDefault}
          style={{
            padding: '8px 16px',
            borderRadius: '10px',
            border: '1px dashed var(--color-primary)',
            background: 'transparent',
            color: 'var(--color-primary)',
            fontSize: '13px',
            fontWeight: '600',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '6px'
          }}
        >
          <RefreshCw size={14} /> Reset Defaults
        </button>
      </div>

      <div className="grid-cols-2">
        {/* Section 1: Plants Management */}
        <div className="glass-panel" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <h3 style={{ fontSize: '16px', color: 'var(--color-text-primary)' }}>Manufacturing Facilities</h3>
          
          {/* List existing */}
          <div style={{ maxHeight: '200px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {plants.map((plant) => (
              <div 
                key={plant.plant_id}
                style={{ 
                  display: 'flex', 
                  justifyContent: 'space-between', 
                  alignItems: 'center', 
                  padding: '10px 16px', 
                  background: 'rgba(255,255,255,0.02)', 
                  border: '1px solid rgba(255,255,255,0.05)',
                  borderRadius: '10px'
                }}
              >
                <div>
                  <span style={{ fontWeight: 'bold', fontSize: '13px' }}>{plant.plant_name}</span>
                  <span style={{ display: 'block', fontSize: '11px', color: 'var(--color-text-secondary)' }}>
                    Loc: {plant.location} | Cap: {plant.capacity.toLocaleString()} units
                  </span>
                </div>
                <button 
                  onClick={() => togglePlantActive(plant.plant_id)}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', color: plant.active ? 'var(--color-primary)' : 'var(--color-text-muted)' }}
                >
                  {plant.active ? <ToggleRight size={28} /> : <ToggleLeft size={28} />}
                </button>
              </div>
            ))}
          </div>

          {/* Add plant form */}
          <form onSubmit={handleAddPlant} style={{ borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '1.5rem', display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <span style={{ fontSize: '13px', fontWeight: '600', color: 'var(--color-text-secondary)' }}>Add Production Plant</span>
            <div style={{ display: 'flex', gap: '10px' }}>
              <input 
                type="text" 
                placeholder="Plant Name" 
                className="form-input" 
                value={newPlant.name}
                onChange={e => setNewPlant({ ...newPlant, name: e.target.value })}
              />
              <input 
                type="text" 
                placeholder="Location" 
                className="form-input" 
                value={newPlant.location}
                onChange={e => setNewPlant({ ...newPlant, location: e.target.value })}
              />
            </div>
            <div style={{ display: 'flex', gap: '10px' }}>
              <input 
                type="number" 
                placeholder="Monthly Capacity" 
                className="form-input" 
                value={newPlant.capacity}
                onChange={e => setNewPlant({ ...newPlant, capacity: e.target.value })}
              />
              <button type="submit" className="glow-btn" style={{ padding: '8px 16px', height: '40px', flexShrink: 0 }}>
                <Plus size={16} /> Add Plant
              </button>
            </div>
          </form>
        </div>

        {/* Section 2: Regions Configuration */}
        <div className="glass-panel" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 style={{ fontSize: '16px', color: 'var(--color-text-primary)' }}>Regional Factor Indices</h3>
            {/* Quick picker */}
            <select 
              className="form-input" 
              style={{ width: '150px', padding: '6px 12px' }}
              value={editingRegion.region_id}
              onChange={e => loadRegionToEdit(e.target.value)}
            >
              {regions.map(r => (
                <option key={r.region_id} value={r.region_id}>{r.region_name}</option>
              ))}
            </select>
          </div>

          <form onSubmit={handleEditRegion} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div>
              <label style={{ fontSize: '12px', color: 'var(--color-text-secondary)', display: 'block', marginBottom: '6px' }}>Population Size</label>
              <input 
                type="number" 
                className="form-input" 
                value={editingRegion.population}
                placeholder="20,000,000"
                onChange={e => setEditingRegion({ ...editingRegion, population: e.target.value })}
              />
            </div>

            <div style={{ display: 'flex', gap: '10px' }}>
              <div style={{ flex: 1 }}>
                <label style={{ fontSize: '12px', color: 'var(--color-text-secondary)', display: 'block', marginBottom: '6px' }}>Climate Type</label>
                <select 
                  className="form-input"
                  value={editingRegion.climate}
                  onChange={e => setEditingRegion({ ...editingRegion, climate: e.target.value })}
                >
                  <option value="Extreme">Extreme (high variability)</option>
                  <option value="Tropical">Tropical</option>
                  <option value="Humid">Humid</option>
                  <option value="Arid">Arid</option>
                  <option value="Temperate">Temperate</option>
                </select>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '10px' }}>
              <div style={{ flex: 1 }}>
                <label style={{ fontSize: '12px', color: 'var(--color-text-secondary)', display: 'block', marginBottom: '6px' }}>Festival Index (base)</label>
                <input 
                  type="number" 
                  step="0.01" 
                  className="form-input" 
                  value={editingRegion.festival_index}
                  onChange={e => setEditingRegion({ ...editingRegion, festival_index: e.target.value })}
                />
              </div>
              <div style={{ flex: 1 }}>
                <label style={{ fontSize: '12px', color: 'var(--color-text-secondary)', display: 'block', marginBottom: '6px' }}>Flu/Disease Index (base)</label>
                <input 
                  type="number" 
                  step="0.01" 
                  className="form-input" 
                  value={editingRegion.disease_index}
                  onChange={e => setEditingRegion({ ...editingRegion, disease_index: e.target.value })}
                />
              </div>
            </div>

            <button type="submit" className="glow-btn" style={{ marginTop: '10px' }}>
              Save Region Indices
            </button>
          </form>
        </div>
      </div>

      {/* CSV Intake Panel */}
      <div className="glass-panel" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        <h3 style={{ fontSize: '16px', color: 'var(--color-text-primary)' }}>Bulk CSV Import & Exports</h3>
        
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1.5rem' }}>
          
          {/* Plants csv */}
          <div style={{ padding: '1rem', border: '1px solid rgba(255,255,255,0.03)', borderRadius: '12px', background: 'rgba(0,0,0,0.1)' }}>
            <span style={{ fontSize: '14px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>Plant Capacity Files</span>
            <span style={{ fontSize: '12px', color: 'var(--color-text-secondary)', display: 'block', marginBottom: '1rem' }}>
              Upload list of factories with ID, name, location, and capacity limits.
            </span>
            <div style={{ display: 'flex', gap: '10px' }}>
              <button onClick={downloadPlantTemplate} style={{ border: '1px solid rgba(255,255,255,0.1)', padding: '8px 12px', borderRadius: '8px', fontSize: '12px', color: '#fff', cursor: 'pointer', background: 'none', display: 'flex', alignItems: 'center', gap: '4px' }}>
                <Download size={14} /> Template
              </button>
              <label style={{ border: '1px solid var(--color-primary)', padding: '8px 12px', borderRadius: '8px', fontSize: '12px', color: 'var(--color-primary)', cursor: 'pointer', background: 'rgba(6,182,212,0.05)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                <Upload size={14} /> Upload CSV
                <input type="file" accept=".csv" style={{ display: 'none' }} onChange={(e) => handleCSVUpload(e, 'plants')} />
              </label>
            </div>
          </div>

          {/* Regions csv */}
          <div style={{ padding: '1rem', border: '1px solid rgba(255,255,255,0.03)', borderRadius: '12px', background: 'rgba(0,0,0,0.1)' }}>
            <span style={{ fontSize: '14px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>Regional Metrics Files</span>
            <span style={{ fontSize: '12px', color: 'var(--color-text-secondary)', display: 'block', marginBottom: '1rem' }}>
              Bulk upload target region attributes including population, climate, and indices.
            </span>
            <div style={{ display: 'flex', gap: '10px' }}>
              <button onClick={downloadRegionTemplate} style={{ border: '1px solid rgba(255,255,255,0.1)', padding: '8px 12px', borderRadius: '8px', fontSize: '12px', color: '#fff', cursor: 'pointer', background: 'none', display: 'flex', alignItems: 'center', gap: '4px' }}>
                <Download size={14} /> Template
              </button>
              <label style={{ border: '1px solid var(--color-primary)', padding: '8px 12px', borderRadius: '8px', fontSize: '12px', color: 'var(--color-primary)', cursor: 'pointer', background: 'rgba(6,182,212,0.05)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                <Upload size={14} /> Upload CSV
                <input type="file" accept=".csv" style={{ display: 'none' }} onChange={(e) => handleCSVUpload(e, 'regions')} />
              </label>
            </div>
          </div>

        </div>

        <div style={{ display: 'flex', gap: '8px', alignItems: 'center', background: 'rgba(6,182,212,0.05)', padding: '10px 16px', borderRadius: '10px', fontSize: '12px', border: '1px solid rgba(6,182,212,0.15)' }}>
          <Info size={16} color="var(--color-primary)" style={{ flexShrink: 0 }} />
          <span>
            Uploading a CSV replaces the current database states in the browser memory, instantly refreshing forecasts. Headers must match templates exactly.
          </span>
        </div>
      </div>

    </div>
  );
}
