import React, { useState, useEffect } from 'react';
import {
  initialPlants,
  initialRegions,
  historicalDemand,
  generateDemandForecast,
  calculateProductionAllocation
} from './utils/forecasting';
import Dashboard from './components/Dashboard';
import Forecast from './components/Forecast';
import Planning from './components/Planning';
import DataInput from './components/DataInput';
import Simulation from './components/Simulation';
import InteractiveMap from './components/InteractiveMap';

import {
  LayoutDashboard,
  TrendingUp,
  Layers,
  Sliders,
  Database,
  Users,
  HeartPulse,
  Sun,
  Moon,
  Zap
} from 'lucide-react';

function App() {
  // ── Theme ──────────────────────────────────────
  const [theme, setTheme] = useState('dark');

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  const toggleTheme = () => setTheme(t => t === 'dark' ? 'bright' : 'dark');

  // ── Navigation ─────────────────────────────────
  const [activeTab, setActiveTab] = useState('dashboard');

  // ── Data States ────────────────────────────────
  const [plants, setPlants] = useState(initialPlants);
  const [regions, setRegions] = useState(initialRegions);
  const [modelType, setModelType] = useState('holt-winters');
  const [monthIndex, setMonthIndex] = useState(0);

  const [simulationFactors, setSimulationFactors] = useState({
    diseaseOutbreak: 1.0,
    festivalSurge: 1.0,
    climateMultiplier: 1.0,
    generalGrowth: 1.0
  });

  // ── Backend Status ─────────────────────────────
  const [backendOnline, setBackendOnline] = useState(false);
  const [loadingBackend, setLoadingBackend] = useState(true);

  useEffect(() => {
    fetch('http://localhost:8000/api/health')
      .then(res => { if (res.ok) setBackendOnline(true); })
      .catch(() => setBackendOnline(false))
      .finally(() => setLoadingBackend(false));
  }, []);

  // ── Computed Data ──────────────────────────────
  const baselineDemands = generateDemandForecast(
    historicalDemand, regions, modelType,
    { diseaseOutbreak: 1.0, festivalSurge: 1.0, climateMultiplier: 1.0, generalGrowth: 1.0 }
  );

  const forecastedDemands = generateDemandForecast(
    historicalDemand, regions, modelType, simulationFactors
  );

  const allocationData = calculateProductionAllocation(
    forecastedDemands, monthIndex, plants, regions
  );

  const resetToDefault = () => {
    setPlants(initialPlants);
    setRegions(initialRegions);
    setModelType('holt-winters');
    setMonthIndex(0);
    setSimulationFactors({
      diseaseOutbreak: 1.0,
      festivalSurge: 1.0,
      climateMultiplier: 1.0,
      generalGrowth: 1.0
    });
  };

  // ── Nav items ─────────────────────────────────
  const navItems = [
    { id: 'dashboard', label: 'Dashboard',          icon: <LayoutDashboard size={17} /> },
    { id: 'forecast',  label: 'Forecasting Models', icon: <TrendingUp size={17} />      },
    { id: 'planning',  label: 'Production Planning',icon: <Layers size={17} />          },
    { id: 'simulation',label: 'Scenario Simulator', icon: <Sliders size={17} />         },
    { id: 'datainput', label: 'Data Intake',        icon: <Database size={17} />        },
  ];

  // ── Tab page titles ────────────────────────────
  const pageTitles = {
    dashboard:  { title: 'Clinical Operations Dashboard', sub: 'paracetamol_500mg · real-time' },
    forecast:   { title: 'Demand Forecasting Models',     sub: 'holt-winters · linear-regression' },
    planning:   { title: 'Production Planning Engine',    sub: 'capacity · allocation · scheduling' },
    simulation: { title: 'Scenario Simulator',            sub: 'monte-carlo · sensitivity-analysis' },
    datainput:  { title: 'Data Intake Portal',            sub: 'plants · regions · configuration' },
  };

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return (
          <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '1.8rem' }}>
            <Dashboard
              plants={plants} regions={regions}
              forecastedDemands={forecastedDemands}
              allocationData={allocationData}
              monthIndex={monthIndex}
              historicalDemand={historicalDemand}
            />
            <InteractiveMap
              regions={regions}
              forecastedDemands={forecastedDemands}
              monthIndex={monthIndex}
            />
          </div>
        );
      case 'forecast':
        return (
          <div className="fade-in">
            <Forecast
              regions={regions}
              forecastedDemands={forecastedDemands}
              modelType={modelType}
              setModelType={setModelType}
            />
          </div>
        );
      case 'planning':
        return (
          <div className="fade-in">
            <Planning
              plants={plants} regions={regions}
              allocationData={allocationData}
              monthIndex={monthIndex}
              setMonthIndex={setMonthIndex}
            />
          </div>
        );
      case 'simulation':
        return (
          <div className="fade-in">
            <Simulation
              regions={regions}
              forecastedDemands={forecastedDemands}
              baselineDemands={baselineDemands}
              simulationFactors={simulationFactors}
              setSimulationFactors={setSimulationFactors}
              monthIndex={monthIndex}
            />
          </div>
        );
      case 'datainput':
        return (
          <div className="fade-in">
            <DataInput
              plants={plants} setPlants={setPlants}
              regions={regions} setRegions={setRegions}
              resetToDefault={resetToDefault}
            />
          </div>
        );
      default:
        return null;
    }
  };

  const pt = pageTitles[activeTab] || {};

  return (
    <div className="app-container">

      {/* ── SIDEBAR ─────────────────────────────── */}
      <aside className="sidebar">
        {/* Brand */}
        <div className="sidebar-brand">
          <div className="brand-icon">
            <HeartPulse size={20} />
          </div>
          <div>
            <div className="brand-title">DemandAI</div>
            <div className="brand-sub">Team Vengeance</div>
          </div>
        </div>

        {/* Nav */}
        <nav className="sidebar-nav">
          <div className="nav-section-label">Navigation</div>
          {navItems.map(tab => (
            <button
              key={tab.id}
              className={`nav-btn ${activeTab === tab.id ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
            >
              <span className="nav-icon">{tab.icon}</span>
              {tab.label}
            </button>
          ))}
        </nav>

        {/* Footer */}
        <div className="sidebar-footer">
          <span className="team-label">Project Team</span>
          {['Rudra Vable', 'Rishabh Brahmane', 'Dhairya Patel'].map(name => (
            <div key={name} className="team-member">
              <Users size={11} />
              {name}
            </div>
          ))}
        </div>
      </aside>

      {/* ── TOP BAR ─────────────────────────────── */}
      <header className="top-bar">
        <div className="top-bar-left">
          <Zap size={16} color="var(--color-primary)" style={{ filter: 'drop-shadow(0 0 6px var(--color-primary-glow))' }} />
          <div>
            <div className="top-bar-title">{pt.title}</div>
            <div className="top-bar-sub">{pt.sub}</div>
          </div>
        </div>

        <div className="top-bar-right">
          {/* Backend status */}
          <div className={`status-pill ${backendOnline ? 'online' : 'offline'}`}>
            <span className="status-dot" />
            {loadingBackend
              ? 'Connecting…'
              : backendOnline
                ? 'Python Engine'
                : 'JS Fallback'}
          </div>

          {/* Theme toggle */}
          <div className="theme-toggle-wrap">
            <Moon size={13} color="var(--color-text-muted)" />
            <label className="theme-switch" title="Toggle theme">
              <input
                type="checkbox"
                checked={theme === 'bright'}
                onChange={toggleTheme}
              />
              <span className="theme-slider" />
            </label>
            <Sun size={13} color="var(--color-text-muted)" />
            <span className="theme-label">{theme === 'dark' ? 'Dark' : 'Bright'}</span>
          </div>
        </div>
      </header>

      {/* ── MAIN CONTENT ────────────────────────── */}
      <main className="main-content">
        {renderContent()}
      </main>
    </div>
  );
}

export default App;
