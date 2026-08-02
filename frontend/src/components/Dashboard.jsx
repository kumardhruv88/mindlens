import React, { useState, useEffect } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line
} from 'recharts';
import { Users, Activity, Target, ShieldAlert, TrendingUp, TrendingDown, Minus, RefreshCw } from 'lucide-react';

// ── Compute stats from localStorage session history ──────────────────────
function computeStats() {
  try {
    const history = JSON.parse(localStorage.getItem('session_history') || '[]');
    const recent  = localStorage.getItem('recent_session_analysis');
    const recentD = recent ? JSON.parse(recent) : null;

    if (!history.length && !recentD) return null;

    const allHistory = history.length ? history : (recentD ? [recentD] : []);

    const totalSessions = allHistory.length;
    const uniquePatients = new Set(allHistory.map(s => s.id)).size;

    const riskCounts = { Low: 0, Medium: 0, High: 0 };
    const conditionCounts = {};
    const distortionCounts = {};
    const allianceScores = [];

    allHistory.forEach(session => {
      // Risk
      const r = session.risk || 'Low';
      riskCounts[r] = (riskCounts[r] || 0) + 1;

      // Alliance proxy
      const aScore = r === 'Low' ? 85 : r === 'Medium' ? 65 : 45;
      allianceScores.push(aScore);

      // Conditions and distortions from segments
      const segs = session.result?.segments || [];
      segs.forEach(seg => {
        if (seg.condition && seg.condition !== 'Normal') {
          conditionCounts[seg.condition] = (conditionCounts[seg.condition] || 0) + 1;
        }
        (seg.cognitive_distortion || []).forEach(d => {
          distortionCounts[d] = (distortionCounts[d] || 0) + 1;
        });
      });
    });

    const conditionData = Object.entries(conditionCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([name, count]) => ({ name, count }));

    const riskData = [
      { name: 'Low Risk',    value: riskCounts.Low,    color: '#fbbf24' },
      { name: 'Medium Risk', value: riskCounts.Medium, color: '#fb923c' },
      { name: 'High Risk',   value: riskCounts.High,   color: '#f87171' },
    ].filter(d => d.value > 0);

    const avgAlliance = allianceScores.length
      ? Math.round(allianceScores.reduce((a, b) => a + b, 0) / allianceScores.length)
      : 0;

    // Session trend over time (last 8 sessions)
    const trendData = allHistory.slice(0, 8).reverse().map((s, i) => ({
      label: `S${i + 1}`,
      sessions: 1,
      risk: s.risk === 'High' ? 3 : s.risk === 'Medium' ? 2 : 1,
    }));

    return {
      totalSessions,
      uniquePatients,
      avgAlliance,
      highRiskCount: riskCounts.High,
      conditionData,
      riskData,
      trendData,
      isReal: true,
    };
  } catch {
    return null;
  }
}

// ── Empty state placeholder data ─────────────────────────────────────────
const PLACEHOLDER = {
  totalSessions: 0,
  uniquePatients: 0,
  avgAlliance: '—',
  highRiskCount: 0,
  conditionData: [],
  riskData: [],
  trendData: [],
  isReal: false,
};

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{
      background: '#1a1c24',
      border: '1px solid rgba(255,255,255,0.08)',
      borderRadius: '8px',
      padding: '10px 14px',
      fontSize: '0.8125rem',
    }}>
      <p style={{ color: '#8b8fa8', marginBottom: '4px' }}>{label}</p>
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.color || '#e8eaf0', fontWeight: 500 }}>
          {p.name}: {p.value}
        </p>
      ))}
    </div>
  );
};

export default function Dashboard() {
  const [stats, setStats] = useState(PLACEHOLDER);
  const [lastUpdated, setLastUpdated] = useState(null);

  const refresh = () => {
    const s = computeStats();
    setStats(s || PLACEHOLDER);
    setLastUpdated(new Date().toLocaleTimeString());
  };

  useEffect(() => { refresh(); }, []);

  const statCards = [
    {
      label: 'Sessions Analyzed',
      value: stats.totalSessions || '0',
      icon: Activity,
      color: '#38bdf8',
      change: stats.isReal ? `+${stats.totalSessions} total` : null,
    },
    {
      label: 'Unique Patients',
      value: stats.uniquePatients || '0',
      icon: Users,
      color: '#818cf8',
      change: null,
    },
    {
      label: 'Avg Alliance Score',
      value: stats.isReal ? `${stats.avgAlliance}/100` : '—',
      icon: Target,
      color: '#34d399',
      change: null,
    },
    {
      label: 'High Risk Alerts',
      value: stats.highRiskCount || '0',
      icon: ShieldAlert,
      color: stats.highRiskCount > 0 ? '#f87171' : '#555870',
      change: null,
    },
  ];

  return (
    <div className="page-enter" style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>

      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h1>Aggregate Analytics</h1>
          <p style={{ marginTop: '4px', fontSize: '0.9rem' }}>
            {stats.isReal
              ? `Real-time data from ${stats.totalSessions} session${stats.totalSessions !== 1 ? 's' : ''} analyzed in this browser`
              : 'Run a transcript analysis to see live aggregate data'}
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          {lastUpdated && (
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              Updated {lastUpdated}
            </span>
          )}
          <button className="btn btn-outline" onClick={refresh} style={{ gap: '6px', fontSize: '0.8125rem' }}>
            <RefreshCw size={14} />
            Refresh
          </button>
        </div>
      </div>

      {/* Stat cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px' }}>
        {statCards.map((s, i) => (
          <div key={i} className="stat-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="stat-label">{s.label}</span>
              <s.icon size={18} color={s.color} strokeWidth={1.5} style={{ opacity: 0.8 }} />
            </div>
            <div className="stat-value">{s.value}</div>
            {s.change && (
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '6px' }}>{s.change}</div>
            )}
          </div>
        ))}
      </div>

      {/* Charts row */}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '16px' }}>

        {/* Condition Prevalence */}
        <div className="glass-panel" style={{ padding: '24px' }}>
          <div style={{ marginBottom: '20px' }}>
            <h3 style={{ fontSize: '0.9375rem', fontWeight: 600 }}>Condition Prevalence</h3>
            <p style={{ fontSize: '0.8rem', marginTop: '2px' }}>
              {stats.isReal ? 'Based on real session data' : 'No data yet — run an analysis'}
            </p>
          </div>
          {stats.conditionData.length > 0 ? (
            <div style={{ height: '280px' }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.conditionData} layout="vertical" margin={{ left: 10, right: 24, top: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="rgba(255,255,255,0.04)" />
                  <XAxis type="number" stroke="var(--text-muted)" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis
                    dataKey="name" type="category"
                    stroke="var(--text-muted)" tick={{ fontSize: 12, fill: 'var(--text-secondary)' }}
                    axisLine={false} tickLine={false} width={130}
                  />
                  <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255,255,255,0.02)' }} />
                  <Bar dataKey="count" fill="#38bdf8" radius={[0, 4, 4, 0]} barSize={18} fillOpacity={0.85} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div style={{
              height: '280px', display: 'flex', flexDirection: 'column',
              alignItems: 'center', justifyContent: 'center', gap: '12px'
            }}>
              <Activity size={36} strokeWidth={1} style={{ color: 'var(--text-muted)', opacity: 0.4 }} />
              <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)', textAlign: 'center' }}>
                Condition data will appear here<br />after your first analysis
              </p>
            </div>
          )}
        </div>

        {/* Risk Distribution */}
        <div className="glass-panel" style={{ padding: '24px', display: 'flex', flexDirection: 'column' }}>
          <div style={{ marginBottom: '16px' }}>
            <h3 style={{ fontSize: '0.9375rem', fontWeight: 600 }}>Risk Distribution</h3>
            <p style={{ fontSize: '0.8rem', marginTop: '2px' }}>
              {stats.isReal ? `${stats.totalSessions} sessions` : 'No data yet'}
            </p>
          </div>
          {stats.riskData.length > 0 ? (
            <>
              <div style={{ flex: 1, minHeight: '220px' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={stats.riskData}
                      cx="50%" cy="50%"
                      innerRadius={65} outerRadius={90}
                      paddingAngle={4} dataKey="value" stroke="none"
                    >
                      {stats.riskData.map((entry, i) => (
                        <Cell key={i} fill={entry.color} fillOpacity={0.9} />
                      ))}
                    </Pie>
                    <Tooltip content={<CustomTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div style={{ display: 'flex', justifyContent: 'center', gap: '14px', flexWrap: 'wrap' }}>
                {stats.riskData.map(d => (
                  <div key={d.name} style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                    <div style={{ width: '7px', height: '7px', borderRadius: '50%', background: d.color }} />
                    {d.name} ({d.value})
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '10px' }}>
              <ShieldAlert size={36} strokeWidth={1} style={{ color: 'var(--text-muted)', opacity: 0.4 }} />
              <p style={{ fontSize: '0.8125rem', color: 'var(--text-muted)', textAlign: 'center' }}>
                Risk breakdown appears<br />after sessions are analyzed
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Session activity timeline */}
      {stats.trendData.length > 1 && (
        <div className="glass-panel" style={{ padding: '24px' }}>
          <h3 style={{ fontSize: '0.9375rem', fontWeight: 600, marginBottom: '4px' }}>Session Activity</h3>
          <p style={{ fontSize: '0.8rem', marginBottom: '20px' }}>Risk level per session (1=Low, 2=Med, 3=High)</p>
          <div style={{ height: '160px' }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={stats.trendData} margin={{ left: -20, right: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" vertical={false} />
                <XAxis dataKey="label" stroke="var(--text-muted)" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 4]} stroke="var(--text-muted)" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Line type="monotone" dataKey="risk" stroke="#818cf8" strokeWidth={2} dot={{ fill: '#818cf8', r: 4 }} name="Risk Level" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Empty state CTA */}
      {!stats.isReal && (
        <div className="glass-panel" style={{ padding: '40px', textAlign: 'center', borderStyle: 'dashed' }}>
          <Activity size={40} strokeWidth={1} style={{ color: 'var(--text-muted)', opacity: 0.4, margin: '0 auto 16px' }} />
          <h3 style={{ fontSize: '1.0625rem', fontWeight: 600, marginBottom: '8px' }}>No Session Data Yet</h3>
          <p style={{ maxWidth: '400px', margin: '0 auto 20px', fontSize: '0.9rem' }}>
            Run your first transcript analysis to populate this dashboard with real aggregate data.
          </p>
          <a
            href="/analyze"
            className="btn btn-solid"
            style={{ display: 'inline-flex', textDecoration: 'none' }}
            onClick={e => { e.preventDefault(); window.location.href = '/analyze'; }}
          >
            Start Analysis
          </a>
        </div>
      )}
    </div>
  );
}
