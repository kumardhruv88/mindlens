import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity, LayoutDashboard, FileText, Users, Settings,
  ChevronDown, ChevronRight, Menu, Brain, ShieldAlert, LineChart,
  FileOutput, HeartHandshake, Info, X, Database, Cpu, BarChart2,
  BookOpen, ExternalLink, Github
} from 'lucide-react';
import TranscriptAnalyzer from './components/TranscriptAnalyzer';
import PatientsView from './components/PatientsView';
import Dashboard from './components/Dashboard';
import AboutPage from './components/AboutPage';
import SettingsPage from './components/SettingsPage';
import './index.css';

function Sidebar() {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [openSections, setOpenSections] = useState({ analysis: true, patient: true, institution: true });
  const location = useLocation();

  const toggleSection = (section) =>
    setOpenSections(prev => ({ ...prev, [section]: !prev[section] }));

  const NavItem = ({ to, icon: Icon, label, isActive, state }) => (
    <Link
      to={to}
      state={state}
      className={`nav-link btn ${isActive ? 'btn-primary' : 'btn-ghost'}`}
      style={{
        justifyContent: isCollapsed ? 'center' : 'flex-start',
        padding: isCollapsed ? '10px' : '10px 14px',
        border: 'none',
        width: '100%',
        marginTop: '2px',
        gap: '10px',
        fontSize: '0.875rem',
        letterSpacing: '0.01em',
        textDecoration: 'none',
        fontWeight: isActive ? 500 : 400,
      }}
      title={isCollapsed ? label : ''}
    >
      <Icon size={16} strokeWidth={isActive ? 2 : 1.5} />
      {!isCollapsed && <span>{label}</span>}
    </Link>
  );

  const SubNavItem = ({ to, icon: Icon, label, state }) => (
    <Link
      to={to}
      state={state}
      style={{
        textDecoration: 'none',
        fontSize: '0.8rem',
        color: 'var(--text-muted)',
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        padding: '5px 8px',
        borderRadius: '6px',
        transition: 'color 0.2s',
      }}
      className="sub-nav-link"
    >
      <Icon size={13} strokeWidth={1.5} />
      {label}
    </Link>
  );

  const SectionHeader = ({ label, section }) => (
    !isCollapsed ? (
      <div
        onClick={() => toggleSection(section)}
        style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          color: 'var(--text-muted)', fontSize: '0.7rem', textTransform: 'uppercase',
          letterSpacing: '0.08em', cursor: 'pointer', marginBottom: '6px', padding: '0 6px',
          fontWeight: 500,
        }}
      >
        <span>{label}</span>
        {openSections[section] ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
      </div>
    ) : null
  );

  return (
    <aside
      className="sidebar"
      style={{
        width: isCollapsed ? '68px' : '260px',
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        gap: '0',
        transition: 'width 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
        overflowY: 'auto',
        overflowX: 'hidden',
        borderRight: '1px solid var(--border-subtle)',
        background: 'var(--bg-sidebar)',
        flexShrink: 0,
      }}
    >
      {/* Brand */}
      <div style={{
        display: 'flex', alignItems: 'center',
        justifyContent: isCollapsed ? 'center' : 'space-between',
        padding: isCollapsed ? '20px 16px' : '20px 20px 16px',
        borderBottom: '1px solid var(--border-subtle)',
      }}>
        {!isCollapsed && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{
              width: '28px', height: '28px', borderRadius: '8px',
              background: 'linear-gradient(135deg, #38bdf8, #818cf8)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <Activity size={16} color="#fff" strokeWidth={2} />
            </div>
            <span style={{ fontSize: '1.1rem', fontWeight: 600, letterSpacing: '-0.02em', color: 'var(--text-primary)' }}>
              MindLens
            </span>
          </div>
        )}
        {isCollapsed && (
          <div style={{
            width: '32px', height: '32px', borderRadius: '8px',
            background: 'linear-gradient(135deg, #38bdf8, #818cf8)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <Activity size={18} color="#fff" strokeWidth={2} />
          </div>
        )}
        {!isCollapsed && (
          <button
            onClick={() => setIsCollapsed(true)}
            style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '4px', borderRadius: '4px' }}
          >
            <Menu size={16} />
          </button>
        )}
      </div>

      {isCollapsed && (
        <button
          onClick={() => setIsCollapsed(false)}
          style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '12px', margin: '8px auto 0' }}
        >
          <Menu size={16} />
        </button>
      )}

      <nav style={{ display: 'flex', flexDirection: 'column', flex: 1, padding: '16px 12px', gap: '20px' }}>
        {/* Institution */}
        <div>
          <SectionHeader label="Institution" section="institution" />
          {(openSections.institution || isCollapsed) && (
            <NavItem to="/" icon={LayoutDashboard} label="Aggregate Analytics" isActive={location.pathname === '/'} />
          )}
        </div>

        {/* Session Analysis */}
        <div>
          <SectionHeader label="Session Analysis" section="analysis" />
          {(openSections.analysis || isCollapsed) && (
            <div>
              <NavItem to="/analyze" icon={FileText} label="Transcript Analyzer" isActive={location.pathname === '/analyze'} />
              {!isCollapsed && openSections.analysis && (
                <div style={{ paddingLeft: '14px', display: 'flex', flexDirection: 'column', gap: '2px', marginTop: '4px', marginLeft: '6px', borderLeft: '1px solid var(--border-subtle)' }}>
                  <SubNavItem to="/analyze" state={{ activeTab: 'arc' }} icon={LineChart} label="Emotion Arc" />
                  <SubNavItem to="/analyze" state={{ activeTab: 'signals' }} icon={ShieldAlert} label="Risk Signals" />
                  <SubNavItem to="/analyze" state={{ activeTab: 'distortions' }} icon={Brain} label="Cognitive Distortions" />
                </div>
              )}
            </div>
          )}
        </div>

        {/* Patient Management */}
        <div>
          <SectionHeader label="Patient Management" section="patient" />
          {(openSections.patient || isCollapsed) && (
            <div>
              <NavItem to="/patients" icon={Users} label="Longitudinal Tracker" isActive={location.pathname === '/patients'} />
              {!isCollapsed && openSections.patient && (
                <div style={{ paddingLeft: '14px', display: 'flex', flexDirection: 'column', gap: '2px', marginTop: '4px', marginLeft: '6px', borderLeft: '1px solid var(--border-subtle)' }}>
                  <SubNavItem to="/patients" state={{ activeTab: 'summary' }} icon={FileOutput} label="Summary Reports" />
                  <SubNavItem to="/patients" state={{ activeTab: 'alliance' }} icon={HeartHandshake} label="Therapeutic Alliance" />
                </div>
              )}
            </div>
          )}
        </div>
      </nav>

      {/* Footer nav */}
      <div style={{ padding: '12px', borderTop: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', gap: '2px' }}>
        <NavItem to="/about" icon={Info} label="About" isActive={location.pathname === '/about'} />
        <NavItem to="/settings" icon={Settings} label="Settings" isActive={location.pathname === '/settings'} />
      </div>
    </aside>
  );
}

function App() {
  return (
    <Router>
      <div className="app-container">
        <Sidebar />
        <main className="main-content">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/analyze" element={<TranscriptAnalyzer />} />
            <Route path="/patients" element={<PatientsView />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/settings" element={<SettingsPage />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}

export default App;
