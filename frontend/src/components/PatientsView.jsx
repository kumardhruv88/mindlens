import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { UserCircle, Calendar, Activity, AlertTriangle, ChevronRight, TrendingDown, TrendingUp, FileOutput, HeartHandshake, Download, CheckCircle2, MessageSquare, Brain } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, BarChart, Bar, Cell } from 'recharts';

export default function PatientsView() {
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [activeTab, setActiveTab] = useState('tracker'); // 'tracker', 'summary', 'alliance'
  const location = useLocation();

  const [patients, setPatients] = useState([
    { id: 'PT-8941', lastSession: '2026-07-28', risk: 'Medium', sessions: 12 },
    { id: 'PT-3302', lastSession: '2026-07-30', risk: 'High', sessions: 4 },
    { id: 'PT-1109', lastSession: '2026-07-15', risk: 'Low', sessions: 28 },
  ]);

  useEffect(() => {
    try {
      const recent = localStorage.getItem('recent_session_analysis');
      if (recent) {
        const recentData = JSON.parse(recent);
        setPatients(prev => {
          if (!prev.find(p => p.id === recentData.id)) {
            return [recentData, ...prev];
          }
          return prev;
        });
      }
    } catch (e) {}
  }, []);

  useEffect(() => {
    if (location.state?.activeTab) {
      setActiveTab(location.state.activeTab);
      if (!selectedPatient) {
        setSelectedPatient(patients[0]);
      }
    }
  }, [location.state, patients]);

  // Mock longitudinal data
  const longitudinalData = [
    { session: 1, date: 'Jun 01', depressionScore: 0.82, anxietyScore: 0.75, alliance: 65 },
    { session: 2, date: 'Jun 15', depressionScore: 0.78, anxietyScore: 0.60, alliance: 70 },
    { session: 3, date: 'Jul 01', depressionScore: 0.85, anxietyScore: 0.80, alliance: 68 },
    { session: 4, date: 'Jul 15', depressionScore: 0.65, anxietyScore: 0.55, alliance: 75 },
    { session: 5, date: 'Jul 28', depressionScore: 0.50, anxietyScore: 0.40, alliance: 82 },
  ];

  // Mock Alliance Data breakdown
  const allianceFactors = [
    { name: 'Turn-Taking Balance', score: 85, color: '#38bdf8' },
    { name: 'Emotion Sync', score: 78, color: '#818cf8' },
    { name: 'Condition Shift', score: 92, color: '#34d399' }
  ];

  const getRiskBadge = (tier) => {
    switch(tier) {
      case 'High': return <span style={{ padding: '4px 8px', borderRadius: '6px', backgroundColor: 'rgba(239, 68, 68, 0.15)', color: '#fca5a5', fontSize: '0.75rem', fontWeight: 500, letterSpacing: '0.05em' }}>HIGH RISK</span>;
      case 'Medium': return <span style={{ padding: '4px 8px', borderRadius: '6px', backgroundColor: 'rgba(249, 115, 22, 0.15)', color: '#fdba74', fontSize: '0.75rem', fontWeight: 500, letterSpacing: '0.05em' }}>MED RISK</span>;
      default: return <span style={{ padding: '4px 8px', borderRadius: '6px', backgroundColor: 'rgba(16, 185, 129, 0.15)', color: '#6ee7b7', fontSize: '0.75rem', fontWeight: 500, letterSpacing: '0.05em' }}>LOW RISK</span>;
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div style={{ display: 'flex', gap: '32px', height: '100%' }}>
      {/* Patient List (Sidebar) */}
      <div className="glass-panel" style={{ width: '320px', display: 'flex', flexDirection: 'column', gap: '20px', height: '100%', overflowY: 'auto' }}>
        <h2 style={{ fontSize: '1.25rem', display: 'flex', alignItems: 'center', gap: '12px' }}>
          <UserCircle size={22} color="var(--accent-primary)" />
          Patient Directory
        </h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {patients.map(pt => (
            <div 
              key={pt.id} 
              onClick={() => { setSelectedPatient(pt); setActiveTab('tracker'); }}
              style={{ 
                padding: '16px', 
                borderRadius: '12px', 
                backgroundColor: selectedPatient?.id === pt.id ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.2)',
                border: '1px solid',
                borderColor: selectedPatient?.id === pt.id ? 'var(--accent-secondary)' : 'var(--border-color)',
                cursor: 'pointer',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                transition: 'all 0.2s ease'
              }}
              className="patient-card"
            >
              <div>
                <h4 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 400 }}>{pt.id}</h4>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '6px', marginTop: '6px' }}>
                  <Calendar size={12} /> {pt.lastSession}
                </div>
              </div>
              <div>{getRiskBadge(pt.risk)}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Main Content Area */}
      {selectedPatient ? (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '24px', overflowY: 'auto', paddingRight: '12px' }}>
          
          {/* Header */}
          <div className="glass-panel" style={{ padding: '24px 32px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <h1 style={{ fontSize: '2rem', marginBottom: '8px' }}>Patient {selectedPatient.id}</h1>
              <p style={{ color: 'var(--text-secondary)', fontSize: '1rem' }}>
                Total Sessions: <strong>{selectedPatient.sessions}</strong> &nbsp;|&nbsp; 
                Last active: <strong>{selectedPatient.lastSession}</strong>
              </p>
            </div>
            
            {/* Tabs */}
            <div style={{ display: 'flex', background: 'rgba(0,0,0,0.3)', borderRadius: '12px', padding: '6px' }}>
              <button 
                onClick={() => setActiveTab('tracker')}
                style={{ padding: '8px 16px', borderRadius: '8px', border: 'none', background: activeTab === 'tracker' ? 'rgba(255,255,255,0.1)' : 'transparent', color: activeTab === 'tracker' ? '#fff' : 'var(--text-secondary)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px', transition: 'all 0.2s' }}
              >
                <Activity size={16} /> Tracker
              </button>
              <button 
                onClick={() => setActiveTab('summary')}
                style={{ padding: '8px 16px', borderRadius: '8px', border: 'none', background: activeTab === 'summary' ? 'rgba(255,255,255,0.1)' : 'transparent', color: activeTab === 'summary' ? '#fff' : 'var(--text-secondary)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px', transition: 'all 0.2s' }}
              >
                <FileOutput size={16} /> Reports
              </button>
              <button 
                onClick={() => setActiveTab('alliance')}
                style={{ padding: '8px 16px', borderRadius: '8px', border: 'none', background: activeTab === 'alliance' ? 'rgba(255,255,255,0.1)' : 'transparent', color: activeTab === 'alliance' ? '#fff' : 'var(--text-secondary)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px', transition: 'all 0.2s' }}
              >
                <HeartHandshake size={16} /> Alliance
              </button>
            </div>
          </div>

          {/* TAB 1: TRACKER */}
          {activeTab === 'tracker' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
              <div className="glass-panel" style={{ height: '400px', display: 'flex', flexDirection: 'column' }}>
                <h3 style={{ fontSize: '1.2rem', marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 300 }}>
                  <Activity size={20} color="var(--accent-primary)" />
                  Condition Progression (Model A)
                </h3>
                <div style={{ flex: 1 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={longitudinalData}>
                      <defs>
                        <linearGradient id="colorDep" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="var(--accent-primary)" stopOpacity={0.4}/>
                          <stop offset="95%" stopColor="var(--accent-primary)" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                      <XAxis dataKey="date" stroke="var(--text-secondary)" tick={{fontSize: 12}} axisLine={false} tickLine={false} dy={10} />
                      <YAxis stroke="var(--text-secondary)" tick={{fontSize: 12}} axisLine={false} tickLine={false} dx={-10} />
                      <RechartsTooltip 
                        contentStyle={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: '12px' }}
                        itemStyle={{ color: 'var(--text-primary)' }}
                      />
                      <Area type="monotone" dataKey="depressionScore" name="Depression Signal" stroke="var(--accent-primary)" strokeWidth={3} fill="url(#colorDep)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '24px' }}>
                 <div className="glass-panel">
                    <h4 style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>3-Session Trend</h4>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginTop: '12px', fontSize: '1.5rem', color: '#6ee7b7', fontWeight: 300 }}>
                      <TrendingDown size={28} />
                      Improving
                    </div>
                 </div>
                 <div className="glass-panel">
                    <h4 style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Dominant Distortion</h4>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginTop: '12px', fontSize: '1.5rem', color: '#d8b4fe', fontWeight: 300 }}>
                      <Brain size={28} />
                      Catastrophizing
                    </div>
                 </div>
                 <div className="glass-panel">
                    <h4 style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Avg Alliance Score</h4>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginTop: '12px', fontSize: '1.5rem', color: '#38bdf8', fontWeight: 300 }}>
                      <HeartHandshake size={28} />
                      72 / 100
                    </div>
                 </div>
              </div>
            </div>
          )}

          {/* TAB 2: SUMMARY REPORTS */}
          {activeTab === 'summary' && (
            <div className="glass-panel print-container" style={{ display: 'flex', flexDirection: 'column', gap: '24px', flex: 1 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }} className="no-print">
                <h3 style={{ fontSize: '1.2rem', fontWeight: 300, display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <FileOutput size={20} color="var(--accent-secondary)" />
                  Automated Session Summary
                </h3>
                <button className="btn btn-primary" onClick={handlePrint}>
                  <Download size={16} /> Export as PDF
                </button>
              </div>
              
              <div style={{ 
                backgroundColor: 'rgba(255,255,255,0.03)', 
                border: '1px solid var(--border-color)', 
                borderRadius: '12px', 
                padding: '32px',
                flex: 1,
                fontFamily: 'var(--font-main)'
              }}>
                <div style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '16px', marginBottom: '24px', display: 'flex', justifyContent: 'space-between' }}>
                  <div>
                    <h2 style={{ fontSize: '1.8rem', fontWeight: 300, margin: 0 }}>Clinical Note</h2>
                    <p style={{ color: 'var(--text-secondary)', marginTop: '4px' }}>Generated via MindLens Dual-Inference NLP</p>
                  </div>
                  <div style={{ textAlign: 'right', color: 'var(--text-secondary)' }}>
                    <p>Date: {selectedPatient.lastSession}</p>
                    <p>Patient ID: {selectedPatient.id}</p>
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', color: 'var(--text-primary)', lineHeight: 1.8, fontWeight: 300 }}>
                  <section>
                    <h4 style={{ color: 'var(--accent-primary)', marginBottom: '8px', fontSize: '1.1rem' }}>1. Overview & Condition Signals</h4>
                    <p>The patient presented with a dominant condition signal of <strong>Depression (Model A Confidence: 0.82)</strong>. There were no high-confidence signals for suicidal ideation detected during this session, maintaining a <strong>Low Risk</strong> overall classification.</p>
                  </section>
                  <section>
                    <h4 style={{ color: 'var(--accent-secondary)', marginBottom: '8px', fontSize: '1.1rem' }}>2. Emotional Arc Summary</h4>
                    <p>The session's emotional arc (Model B) began with high indications of <em>Sadness</em>, which persisted through the first half of the transcript. Towards the final third of the session, the emotional tone shifted marginally towards <em>Neutral</em>, indicating mild emotional processing occurring during the intervention.</p>
                  </section>
                  <section>
                    <h4 style={{ color: '#d8b4fe', marginBottom: '8px', fontSize: '1.1rem' }}>3. Cognitive Distortions Detected</h4>
                    <p>Lexical pattern matching combined with model confidence identified frequent use of <strong>Catastrophizing</strong> ("always", "never") when discussing workplace relationships.</p>
                  </section>
                  <section>
                    <h4 style={{ color: '#6ee7b7', marginBottom: '8px', fontSize: '1.1rem' }}>4. Recommended Focus</h4>
                    <p>Continue addressing workplace catastrophizing. The downward trend in depression signals over the last 3 sessions suggests current CBT interventions are efficacious.</p>
                  </section>
                  
                  <div style={{ marginTop: '40px', borderTop: '1px solid var(--border-color)', paddingTop: '24px', display: 'flex', justifyContent: 'space-between' }}>
                    <div>
                      <p style={{ color: 'var(--text-secondary)', marginBottom: '40px' }}>Clinician Signature:</p>
                      <div style={{ borderBottom: '1px solid var(--text-secondary)', width: '250px' }}></div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: THERAPEUTIC ALLIANCE */}
          {activeTab === 'alliance' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
              <div className="glass-panel" style={{ display: 'flex', gap: '40px', alignItems: 'center', padding: '40px' }}>
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  <h3 style={{ fontSize: '1.8rem', fontWeight: 200, display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <HeartHandshake size={32} color="var(--accent-secondary)" />
                    Therapeutic Alliance Score
                  </h3>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '1.1rem', lineHeight: 1.6 }}>
                    This score is a proxy for the quality of the patient-therapist relationship, calculated by analyzing turn-taking balance, emotional synchronization (Model B), and in-session condition shifting (Model A).
                  </p>
                </div>
                <div style={{ width: '200px', height: '200px', borderRadius: '50%', border: '8px solid rgba(255,255,255,0.05)', display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative' }}>
                   {/* Mock SVG Circle Progress */}
                   <svg width="200" height="200" style={{ position: 'absolute', top: -8, left: -8, transform: 'rotate(-90deg)' }}>
                     <circle cx="100" cy="100" r="96" fill="transparent" stroke="var(--accent-secondary)" strokeWidth="8" strokeDasharray="603" strokeDashoffset="108" strokeLinecap="round" style={{ transition: 'all 1s ease-out' }} />
                   </svg>
                   <div style={{ textAlign: 'center' }}>
                     <span style={{ fontSize: '4rem', fontWeight: 100, color: 'var(--text-primary)', lineHeight: 1 }}>82</span>
                     <span style={{ display: 'block', fontSize: '1rem', color: 'var(--text-secondary)', letterSpacing: '0.1em' }}>/ 100</span>
                   </div>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '24px' }}>
                {allianceFactors.map((factor, i) => (
                  <div key={i} className="glass-panel" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: '1rem', color: 'var(--text-secondary)' }}>{factor.name}</span>
                      <CheckCircle2 size={18} color={factor.color} />
                    </div>
                    <div style={{ display: 'flex', alignItems: 'flex-end', gap: '8px' }}>
                      <span style={{ fontSize: '2.5rem', fontWeight: 200, color: 'var(--text-primary)', lineHeight: 1 }}>{factor.score}</span>
                      <span style={{ color: 'var(--text-secondary)', marginBottom: '4px' }}>/ 100</span>
                    </div>
                    {/* Progress Bar */}
                    <div style={{ width: '100%', height: '6px', backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: '3px', overflow: 'hidden' }}>
                      <div style={{ width: `${factor.score}%`, height: '100%', backgroundColor: factor.color, borderRadius: '3px' }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>
      ) : (
        <div className="glass-panel" style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: '16px', color: 'var(--text-secondary)' }}>
          <MessageSquare size={48} strokeWidth={1} style={{ opacity: 0.5 }} />
          <h2 style={{ fontSize: '1.5rem', fontWeight: 200 }}>No Patient Selected</h2>
          <p>Select a patient from the directory to view longitudinal data and reports.</p>
        </div>
      )}
    </div>
  );
}
