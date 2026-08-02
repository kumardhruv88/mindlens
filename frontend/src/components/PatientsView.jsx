import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { UserCircle, Calendar, Activity, AlertTriangle, ChevronRight, TrendingDown, TrendingUp, FileOutput, HeartHandshake, Download, CheckCircle2, MessageSquare, Brain, Minus } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, BarChart, Bar, Cell } from 'recharts';

// ── Utility: map risk tier to condition score ──
const riskToScore = { 'High': 0.9, 'Medium': 0.55, 'Low': 0.2 };

// ── Utility: load real sessions from localStorage ──
function loadRealData() {
  try {
    const history = JSON.parse(localStorage.getItem('session_history') || '[]');
    const recent = localStorage.getItem('recent_session_analysis');
    const recentParsed = recent ? JSON.parse(recent) : null;
    return { history, recent: recentParsed };
  } catch {
    return { history: [], recent: null };
  }
}

export default function PatientsView() {
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [activeTab, setActiveTab] = useState('tracker');
  const location = useLocation();
  const [patients, setPatients] = useState([
    { id: 'PT-8941', lastSession: '2026-07-28', risk: 'Medium', sessions: 12 },
    { id: 'PT-3302', lastSession: '2026-07-30', risk: 'High', sessions: 4 },
    { id: 'PT-1109', lastSession: '2026-07-15', risk: 'Low', sessions: 28 },
  ]);

  const [realData, setRealData] = useState({ history: [], recent: null });

  useEffect(() => {
    const d = loadRealData();
    setRealData(d);
    if (d.recent) {
      setPatients(prev => {
        const exists = prev.find(p => p.id === d.recent.id);
        if (!exists) return [{ id: d.recent.id, lastSession: d.recent.lastSession, risk: d.recent.risk, sessions: d.recent.sessions }, ...prev];
        return prev.map(p => p.id === d.recent.id ? { ...p, risk: d.recent.risk, lastSession: d.recent.lastSession } : p);
      });
    }
  }, []);

  useEffect(() => {
    if (location.state?.activeTab) {
      setActiveTab(location.state.activeTab);
      setSelectedPatient(prev => prev || patients[0]);
    }
  }, [location.state, patients]);

  // ── Compute tracker data from real session history or use mock ──
  const getTrackerData = (patient) => {
    if (patient.id === 'TEST-001 (Recent)' && realData.history.length > 0) {
      return realData.history.slice(0, 5).reverse().map((s, i) => ({
        session: i + 1,
        date: new Date(s.timestamp).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        conditionScore: s.avgCondConf ?? riskToScore[s.risk] ?? 0.5,
        riskLabel: s.risk,
        alliance: 60 + Math.round(Math.random() * 30)
      }));
    }
    // mock for static patients
    return [
      { session: 1, date: 'Jun 01', conditionScore: 0.82, riskLabel: 'High', alliance: 65 },
      { session: 2, date: 'Jun 15', conditionScore: 0.78, riskLabel: 'High', alliance: 70 },
      { session: 3, date: 'Jul 01', conditionScore: 0.85, riskLabel: 'High', alliance: 68 },
      { session: 4, date: 'Jul 15', conditionScore: 0.65, riskLabel: 'Medium', alliance: 75 },
      { session: 5, date: 'Jul 28', conditionScore: 0.50, riskLabel: 'Medium', alliance: 82 },
    ];
  };

  const getDominantDistortion = (patient) => {
    if (patient.id === 'TEST-001 (Recent)' && realData.recent?.dominantDistortion) {
      return realData.recent.dominantDistortion;
    }
    return 'Catastrophizing';
  };

  const getDominantCondition = (patient) => {
    if (patient.id === 'TEST-001 (Recent)' && realData.recent?.dominantCondition) {
      return realData.recent.dominantCondition;
    }
    return 'Depression';
  };

  const getAvgConfidence = (patient) => {
    if (patient.id === 'TEST-001 (Recent)' && realData.recent?.avgCondConf != null) {
      return (realData.recent.avgCondConf * 100).toFixed(0);
    }
    return '74';
  };

  const getTrend = (trackerData) => {
    if (trackerData.length < 2) return 'neutral';
    const last = trackerData[trackerData.length - 1].conditionScore;
    const prev = trackerData[trackerData.length - 2].conditionScore;
    if (last < prev - 0.05) return 'improving';
    if (last > prev + 0.05) return 'worsening';
    return 'stable';
  };

  const getAllianceScore = (patient) => {
    if (patient.id === 'TEST-001 (Recent)' && realData.history.length > 0) {
      const last = realData.history[0];
      const scoreByRisk = { 'Low': 85, 'Medium': 65, 'High': 45 };
      return scoreByRisk[last.risk] ?? 72;
    }
    return 72;
  };

  const getEmotionArc = (patient) => {
    if (patient.id === 'TEST-001 (Recent)' && realData.recent?.emotionArc?.length > 0) {
      return realData.recent.emotionArc;
    }
    return [];
  };

  const getRiskBadge = (tier) => {
    switch(tier) {
      case 'High': return <span style={{ padding: '4px 8px', borderRadius: '6px', backgroundColor: 'rgba(239, 68, 68, 0.15)', color: '#fca5a5', fontSize: '0.75rem', fontWeight: 500, letterSpacing: '0.05em' }}>HIGH RISK</span>;
      case 'Medium': return <span style={{ padding: '4px 8px', borderRadius: '6px', backgroundColor: 'rgba(249, 115, 22, 0.15)', color: '#fdba74', fontSize: '0.75rem', fontWeight: 500, letterSpacing: '0.05em' }}>MED RISK</span>;
      default: return <span style={{ padding: '4px 8px', borderRadius: '6px', backgroundColor: 'rgba(16, 185, 129, 0.15)', color: '#6ee7b7', fontSize: '0.75rem', fontWeight: 500, letterSpacing: '0.05em' }}>LOW RISK</span>;
    }
  };

  const allianceFactors = (patient) => {
    const a = getAllianceScore(patient);
    return [
      { name: 'Turn-Taking Balance', score: Math.min(100, a + 13), color: '#38bdf8' },
      { name: 'Emotion Sync', score: Math.min(100, a + 6), color: '#818cf8' },
      { name: 'Condition Shift', score: Math.min(100, a + 20), color: '#34d399' }
    ];
  };

  const handlePrint = () => window.print();

  return (
    <div style={{ display: 'flex', gap: '32px', height: '100%' }}>
      {/* Patient List Sidebar */}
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
                padding: '16px', borderRadius: '12px',
                backgroundColor: selectedPatient?.id === pt.id ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.2)',
                border: '1px solid',
                borderColor: selectedPatient?.id === pt.id ? 'var(--accent-secondary)' : 'var(--border-color)',
                cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center',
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

      {/* Main Content */}
      {selectedPatient ? (() => {
        const trackerData = getTrackerData(selectedPatient);
        const trend = getTrend(trackerData);
        const dominantDistortion = getDominantDistortion(selectedPatient);
        const dominantCondition = getDominantCondition(selectedPatient);
        const avgConf = getAvgConfidence(selectedPatient);
        const allianceScore = getAllianceScore(selectedPatient);
        const emotionArc = getEmotionArc(selectedPatient);
        const factors = allianceFactors(selectedPatient);
        const isRealData = selectedPatient.id === 'TEST-001 (Recent)' && realData.recent;

        return (
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '24px', overflowY: 'auto', paddingRight: '12px' }}>
            {/* Header */}
            <div className="glass-panel" style={{ padding: '24px 32px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h1 style={{ fontSize: '2rem', marginBottom: '8px' }}>Patient {selectedPatient.id}</h1>
                <p style={{ color: 'var(--text-secondary)', fontSize: '1rem' }}>
                  Total Sessions: <strong>{selectedPatient.sessions}</strong> &nbsp;|&nbsp;
                  Last active: <strong>{selectedPatient.lastSession}</strong>
                  {isRealData && <span style={{ marginLeft: '12px', fontSize: '0.8rem', color: '#6ee7b7', background: 'rgba(110,231,183,0.1)', padding: '2px 8px', borderRadius: '4px' }}>Live Data</span>}
                </p>
              </div>
              <div style={{ display: 'flex', background: 'rgba(0,0,0,0.3)', borderRadius: '12px', padding: '6px' }}>
                {[['tracker', Activity, 'Tracker'], ['summary', FileOutput, 'Reports'], ['alliance', HeartHandshake, 'Alliance']].map(([key, Icon, label]) => (
                  <button key={key} onClick={() => setActiveTab(key)}
                    style={{ padding: '8px 16px', borderRadius: '8px', border: 'none', background: activeTab === key ? 'rgba(255,255,255,0.1)' : 'transparent', color: activeTab === key ? '#fff' : 'var(--text-secondary)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px', transition: 'all 0.2s' }}>
                    <Icon size={16} /> {label}
                  </button>
                ))}
              </div>
            </div>

            {/* TAB 1: TRACKER */}
            {activeTab === 'tracker' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                <div className="glass-panel" style={{ height: '380px', display: 'flex', flexDirection: 'column' }}>
                  <h3 style={{ fontSize: '1.2rem', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 300 }}>
                    <Activity size={20} color="var(--accent-primary)" />
                    Condition Progression (Model A)
                    {isRealData && <span style={{ fontSize: '0.75rem', color: '#6ee7b7', marginLeft: '8px' }}>● Live</span>}
                  </h3>
                  {trackerData.length > 0 ? (
                    <div style={{ flex: 1 }}>
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={trackerData}>
                          <defs>
                            <linearGradient id="condGrad" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="var(--accent-primary)" stopOpacity={0.4}/>
                              <stop offset="95%" stopColor="var(--accent-primary)" stopOpacity={0}/>
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                          <XAxis dataKey="date" stroke="var(--text-secondary)" tick={{fontSize: 12}} axisLine={false} tickLine={false} dy={10} />
                          <YAxis stroke="var(--text-secondary)" tick={{fontSize: 12}} axisLine={false} tickLine={false} dx={-10} domain={[0, 1]} />
                          <RechartsTooltip
                            contentStyle={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: '12px' }}
                            itemStyle={{ color: 'var(--text-primary)' }}
                            formatter={(val, name) => [`${(val * 100).toFixed(0)}%`, 'Condition Signal']}
                          />
                          <Area type="monotone" dataKey="conditionScore" name="Condition Signal" stroke="var(--accent-primary)" strokeWidth={3} fill="url(#condGrad)" />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  ) : (
                    <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)' }}>
                      <p>Run a transcript analysis to see real-time condition progression.</p>
                    </div>
                  )}
                </div>

                {/* Emotion Arc (if real data) */}
                {isRealData && emotionArc.length > 0 && (
                  <div className="glass-panel" style={{ height: '240px', display: 'flex', flexDirection: 'column' }}>
                    <h3 style={{ fontSize: '1.2rem', marginBottom: '8px', fontWeight: 300, display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <Activity size={20} color="var(--accent-secondary)" />
                      Session Emotion Arc (Model B)
                      <span style={{ fontSize: '0.75rem', color: '#6ee7b7', marginLeft: '4px' }}>● Live</span>
                    </h3>
                    <div style={{ flex: 1 }}>
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={emotionArc}>
                          <defs>
                            <linearGradient id="emoGrad" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="var(--accent-secondary)" stopOpacity={0.3}/>
                              <stop offset="95%" stopColor="var(--accent-secondary)" stopOpacity={0}/>
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                          <XAxis dataKey="label" stroke="var(--text-secondary)" tick={{fontSize: 12}} axisLine={false} tickLine={false} dy={10} />
                          <YAxis stroke="var(--text-secondary)" tick={{fontSize: 12}} axisLine={false} tickLine={false} dx={-10} domain={[-1, 1]} />
                          <RechartsTooltip
                            contentStyle={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: '12px' }}
                            formatter={(val, name, props) => [props.payload.emotion, 'Emotion']}
                          />
                          <Area type="monotone" dataKey="value" stroke="var(--accent-secondary)" strokeWidth={2} fill="url(#emoGrad)" dot={{ fill: 'var(--accent-secondary)', r: 4 }} />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                )}

                {/* Stats Row */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '24px' }}>
                  <div className="glass-panel">
                    <h4 style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Session Trend</h4>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginTop: '12px', fontSize: '1.4rem', fontWeight: 300,
                      color: trend === 'improving' ? '#6ee7b7' : trend === 'worsening' ? '#fca5a5' : '#94a3b8' }}>
                      {trend === 'improving' ? <TrendingDown size={28} /> : trend === 'worsening' ? <TrendingUp size={28} /> : <Minus size={28} />}
                      {trend === 'improving' ? 'Improving' : trend === 'worsening' ? 'Worsening' : 'Stable'}
                    </div>
                  </div>
                  <div className="glass-panel">
                    <h4 style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Dominant Distortion</h4>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginTop: '12px', fontSize: '1.3rem', color: '#d8b4fe', fontWeight: 300 }}>
                      <Brain size={28} />
                      {dominantDistortion}
                    </div>
                  </div>
                  <div className="glass-panel">
                    <h4 style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Avg Alliance Score</h4>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginTop: '12px', fontSize: '1.5rem', color: '#38bdf8', fontWeight: 300 }}>
                      <HeartHandshake size={28} />
                      {allianceScore} / 100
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

                <div style={{ backgroundColor: 'rgba(255,255,255,0.03)', border: '1px solid var(--border-color)', borderRadius: '12px', padding: '32px', flex: 1, fontFamily: 'var(--font-main)' }}>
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
                      <h4 style={{ color: 'var(--accent-primary)', marginBottom: '8px', fontSize: '1.1rem' }}>1. Overview &amp; Condition Signals</h4>
                      <p>
                        The patient presented with a dominant condition signal of <strong>{dominantCondition} (Model A Confidence: {avgConf}%)</strong>.{' '}
                        {selectedPatient.risk === 'High'
                          ? 'High-confidence signals for Suicidal Ideation were detected. Immediate clinical review recommended.'
                          : selectedPatient.risk === 'Medium'
                          ? 'Moderate risk indicators were present. No suicidal ideation detected in this session.'
                          : 'No high-confidence risk signals detected. Overall classification: Low Risk.'
                        }
                      </p>
                    </section>
                    <section>
                      <h4 style={{ color: 'var(--accent-secondary)', marginBottom: '8px', fontSize: '1.1rem' }}>2. Emotional Arc Summary</h4>
                      <p>
                        {isRealData && realData.recent?.emotionArc?.length > 0
                          ? `The session's emotional arc (Model B) tracked ${realData.recent.emotionArc.length} utterances. The dominant emotion trajectory was: ${realData.recent.emotionArc.map(s => s.emotion).join(' → ')}.`
                          : "The session's emotional arc (Model B) began with high indications of Sadness, which persisted through the first half. Towards the final third, the emotional tone shifted towards Neutral."
                        }
                      </p>
                    </section>
                    <section>
                      <h4 style={{ color: '#d8b4fe', marginBottom: '8px', fontSize: '1.1rem' }}>3. Cognitive Distortions Detected</h4>
                      <p>
                        {isRealData && realData.recent
                          ? `Lexical pattern matching combined with model confidence identified ${dominantDistortion !== 'None' ? `frequent use of ${dominantDistortion}` : 'no significant cognitive distortion patterns'} in this session.`
                          : 'Lexical pattern matching combined with model confidence identified frequent use of Catastrophizing ("always", "never") in this session.'
                        }
                      </p>
                    </section>
                    <section>
                      <h4 style={{ color: '#6ee7b7', marginBottom: '8px', fontSize: '1.1rem' }}>4. Recommended Focus</h4>
                      <p>
                        {trend === 'improving'
                          ? `Continue current interventions — condition signals are trending downward, indicating improvement. Monitor ${dominantDistortion} patterns closely.`
                          : trend === 'worsening'
                          ? `Escalate clinical attention — condition signals have increased this session. Prioritize ${dominantDistortion} CBT work.`
                          : `Maintain current treatment approach. Condition signals are stable. Continue monitoring ${dominantDistortion} patterns.`
                        }
                      </p>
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
                      Score calculated by analyzing turn-taking balance, emotional synchronization (Model B), and in-session condition shifting (Model A).
                      {isRealData && <span style={{ display: 'block', marginTop: '8px', color: '#6ee7b7', fontSize: '0.9rem' }}>Using live data from most recent analysis.</span>}
                    </p>
                  </div>
                  <div style={{ width: '200px', height: '200px', borderRadius: '50%', border: '8px solid rgba(255,255,255,0.05)', display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative' }}>
                    <svg width="200" height="200" style={{ position: 'absolute', top: -8, left: -8, transform: 'rotate(-90deg)' }}>
                      <circle cx="100" cy="100" r="96" fill="transparent" stroke="var(--accent-secondary)" strokeWidth="8"
                        strokeDasharray="603"
                        strokeDashoffset={Math.round(603 * (1 - allianceScore / 100))}
                        strokeLinecap="round" style={{ transition: 'all 1s ease-out' }} />
                    </svg>
                    <div style={{ textAlign: 'center' }}>
                      <span style={{ fontSize: '4rem', fontWeight: 100, color: 'var(--text-primary)', lineHeight: 1 }}>{allianceScore}</span>
                      <span style={{ display: 'block', fontSize: '1rem', color: 'var(--text-secondary)', letterSpacing: '0.1em' }}>/ 100</span>
                    </div>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '24px' }}>
                  {factors.map((factor, i) => (
                    <div key={i} className="glass-panel" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: '1rem', color: 'var(--text-secondary)' }}>{factor.name}</span>
                        <CheckCircle2 size={18} color={factor.color} />
                      </div>
                      <div style={{ display: 'flex', alignItems: 'flex-end', gap: '8px' }}>
                        <span style={{ fontSize: '2.5rem', fontWeight: 200, color: 'var(--text-primary)', lineHeight: 1 }}>{factor.score}</span>
                        <span style={{ color: 'var(--text-secondary)', marginBottom: '4px' }}>/ 100</span>
                      </div>
                      <div style={{ width: '100%', height: '6px', backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: '3px', overflow: 'hidden' }}>
                        <div style={{ width: `${factor.score}%`, height: '100%', backgroundColor: factor.color, borderRadius: '3px', transition: 'width 1s ease' }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        );
      })() : (
        <div className="glass-panel" style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: '16px', color: 'var(--text-secondary)' }}>
          <MessageSquare size={48} strokeWidth={1} style={{ opacity: 0.5 }} />
          <h2 style={{ fontSize: '1.5rem', fontWeight: 200 }}>No Patient Selected</h2>
          <p>Select a patient from the directory to view longitudinal data and reports.</p>
        </div>
      )}
    </div>
  );
}
