import React, { useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useLocation } from 'react-router-dom';
import { 
  Activity, LayoutDashboard, FileText, Users, Settings, 
  ChevronDown, ChevronRight, Menu, Brain, ShieldAlert, LineChart, FileOutput, HeartHandshake
} from 'lucide-react';
import TranscriptAnalyzer from './components/TranscriptAnalyzer';
import PatientsView from './components/PatientsView';
import Dashboard from './components/Dashboard';
import './index.css';

function Sidebar() {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [openSections, setOpenSections] = useState({
    analysis: true,
    patient: true,
    institution: true
  });
  const location = useLocation();

  const toggleSection = (section) => {
    setOpenSections(prev => ({ ...prev, [section]: !prev[section] }));
  };

  const NavItem = ({ to, icon: Icon, label, isActive }) => (
    <Link 
      to={to} 
      className={`nav-link btn ${isActive ? 'btn-primary' : 'btn-outline'}`} 
      style={{ 
        justifyContent: isCollapsed ? 'center' : 'flex-start', 
        padding: isCollapsed ? '10px' : '10px 16px',
        border: 'none',
        width: '100%',
        marginTop: '4px'
      }}
      title={isCollapsed ? label : ''}
    >
      <Icon size={18} />
      {!isCollapsed && <span style={{ fontSize: '0.9rem' }}>{label}</span>}
    </Link>
  );

  return (
    <aside className="sidebar glass-panel" style={{ 
      width: isCollapsed ? '80px' : '280px', 
      margin: '16px', 
      display: 'flex', 
      flexDirection: 'column', 
      gap: '24px',
      transition: 'width 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
      overflowY: 'auto',
      overflowX: 'hidden'
    }}>
      <div className="brand" style={{ display: 'flex', alignItems: 'center', justifyContent: isCollapsed ? 'center' : 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <Activity color="var(--accent-primary)" size={28} />
          {!isCollapsed && <h2 className="text-gradient" style={{ margin: 0, fontSize: '1.5rem' }}>MindLens</h2>}
        </div>
        <button onClick={() => setIsCollapsed(!isCollapsed)} style={{ background: 'transparent', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}>
          <Menu size={20} />
        </button>
      </div>
      
      <nav style={{ display: 'flex', flexDirection: 'column', gap: '24px', flex: 1, marginTop: '12px' }}>
        
        {/* INSTITUTION */}
        <div>
          {!isCollapsed && (
            <div onClick={() => toggleSection('institution')} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-muted)', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em', cursor: 'pointer', marginBottom: '8px', padding: '0 8px' }}>
              <span>Institution</span>
              {openSections.institution ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
            </div>
          )}
          {(openSections.institution || isCollapsed) && (
            <NavItem to="/" icon={LayoutDashboard} label="8. Aggregate Analytics" isActive={location.pathname === '/'} />
          )}
        </div>

        {/* ANALYSIS */}
        <div>
          {!isCollapsed && (
            <div onClick={() => toggleSection('analysis')} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-muted)', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em', cursor: 'pointer', marginBottom: '8px', padding: '0 8px' }}>
              <span>Session Analysis</span>
              {openSections.analysis ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
            </div>
          )}
          {(openSections.analysis || isCollapsed) && (
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <NavItem to="/analyze" icon={FileText} label="1. Transcript Analyzer" isActive={location.pathname === '/analyze'} />
              {!isCollapsed && (
                <div style={{ paddingLeft: '24px', display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '12px' }}>
                   <Link to="/analyze" state={{ activeTab: 'arc' }} style={{ textDecoration: 'none', fontSize: '0.85rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '8px' }}><LineChart size={14}/> 2. Emotion Arc</Link>
                   <Link to="/analyze" state={{ activeTab: 'signals' }} style={{ textDecoration: 'none', fontSize: '0.85rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '8px' }}><ShieldAlert size={14}/> 3. Risk Signals</Link>
                   <Link to="/analyze" state={{ activeTab: 'distortions' }} style={{ textDecoration: 'none', fontSize: '0.85rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '8px' }}><Brain size={14}/> 4. Cognitive Distortions</Link>
                </div>
              )}
            </div>
          )}
        </div>

        {/* PATIENTS */}
        <div>
          {!isCollapsed && (
            <div onClick={() => toggleSection('patient')} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-muted)', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em', cursor: 'pointer', marginBottom: '8px', padding: '0 8px' }}>
              <span>Patient Management</span>
              {openSections.patient ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
            </div>
          )}
          {(openSections.patient || isCollapsed) && (
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <NavItem to="/patients" icon={Users} label="5. Longitudinal Tracker" isActive={location.pathname === '/patients'} />
              {!isCollapsed && (
                <div style={{ paddingLeft: '24px', display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '12px' }}>
                   <Link to="/patients" state={{ activeTab: 'summary' }} style={{ textDecoration: 'none', fontSize: '0.85rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '8px' }}><FileOutput size={14}/> 6. Summary Reports</Link>
                   <Link to="/patients" state={{ activeTab: 'alliance' }} style={{ textDecoration: 'none', fontSize: '0.85rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '8px' }}><HeartHandshake size={14}/> 7. Therapeutic Alliance</Link>
                </div>
              )}
            </div>
          )}
        </div>

      </nav>
      
      <div style={{ marginTop: 'auto' }}>
        <button className="btn btn-outline" style={{ width: '100%', justifyContent: isCollapsed ? 'center' : 'flex-start', padding: isCollapsed ? '10px' : '10px 16px', border: 'none' }}>
          <Settings size={18} />
          {!isCollapsed && <span>Settings</span>}
        </button>
      </div>
    </aside>
  );
}

function App() {
  return (
    <Router>
      <div className="app-container" style={{ display: 'flex', minHeight: '100vh', overflow: 'hidden' }}>
        <Sidebar />

        {/* Main Content */}
        <main style={{ flex: 1, padding: '32px 48px 32px 16px', overflowY: 'auto', height: '100vh' }}>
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
