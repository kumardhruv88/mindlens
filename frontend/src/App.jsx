import React, { useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import { Activity, LayoutDashboard, FileText, Users, Settings } from 'lucide-react';
import TranscriptAnalyzer from './components/TranscriptAnalyzer';
import PatientsView from './components/PatientsView';
import Dashboard from './components/Dashboard';
import './index.css';

function App() {
  return (
    <Router>
      <div className="app-container" style={{ display: 'flex', minHeight: '100vh' }}>
        {/* Sidebar */}
        <aside className="sidebar glass-panel" style={{ width: '250px', margin: '16px', display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <div className="brand" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <Activity color="var(--accent-primary)" size={28} />
            <h2 className="text-gradient" style={{ margin: 0, fontSize: '1.5rem' }}>MindLens</h2>
          </div>
          
          <nav style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <Link to="/" className="nav-link btn btn-outline" style={{ justifyContent: 'flex-start' }}>
              <LayoutDashboard size={18} />
              Dashboard
            </Link>
            <Link to="/analyze" className="nav-link btn btn-primary" style={{ justifyContent: 'flex-start' }}>
              <FileText size={18} />
              Analyze Transcript
            </Link>
            <Link to="/patients" className="nav-link btn btn-outline" style={{ justifyContent: 'flex-start' }}>
              <Users size={18} />
              Patients
            </Link>
          </nav>
          
          <div style={{ marginTop: 'auto' }}>
            <button className="btn btn-outline" style={{ width: '100%', justifyContent: 'flex-start' }}>
              <Settings size={18} />
              Settings
            </button>
          </div>
        </aside>

        {/* Main Content */}
        <main style={{ flex: 1, padding: '32px 48px 32px 16px', overflowY: 'auto' }}>
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/analyze" element={<TranscriptAnalyzer />} />
            <Route path="/patients" element={<PatientsView />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}

export default App;
