import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { Users, Activity, Target, ShieldAlert } from 'lucide-react';

export default function Dashboard() {
  const conditionData = [
    { name: 'Depression', count: 124 },
    { name: 'Anxiety', count: 98 },
    { name: 'Stress', count: 86 },
    { name: 'Bipolar', count: 32 },
    { name: 'Personality Disorder', count: 18 },
  ];

  const riskData = [
    { name: 'Low Risk', value: 342, color: 'var(--risk-low)' },
    { name: 'Medium Risk', value: 89, color: 'var(--risk-medium)' },
    { name: 'High Risk', value: 24, color: 'var(--risk-high)' },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '32px', height: '100%' }}>
      <header style={{ paddingBottom: '16px', borderBottom: '1px solid var(--border-color)' }}>
        <h1 style={{ fontSize: '2.2rem', marginBottom: '8px' }}>Institutional Overview</h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '1.1rem', fontWeight: 200 }}>Aggregate analytics across all patients and sessions</p>
      </header>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '24px' }}>
        {[
          { label: 'Active Patients', value: '455', icon: Users, color: '#38bdf8' },
          { label: 'Sessions This Month', value: '1,204', icon: Activity, color: '#818cf8' },
          { label: 'Avg Alliance Score', value: '84/100', icon: Target, color: '#34d399' },
          { label: 'High Risk Alerts', value: '24', icon: ShieldAlert, color: '#f87171' },
        ].map((stat, idx) => (
          <div key={idx} className="glass-panel" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '1rem', color: 'var(--text-secondary)' }}>{stat.label}</span>
              <stat.icon size={24} color={stat.color} style={{ opacity: 0.8 }} />
            </div>
            <span style={{ fontSize: '2.5rem', fontWeight: 200, color: 'var(--text-primary)' }}>{stat.value}</span>
          </div>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '24px', flex: 1, minHeight: '400px' }}>
        <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column' }}>
          <h3 style={{ marginBottom: '24px' }}>Condition Prevalence (30 Days)</h3>
          <div style={{ flex: 1 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={conditionData} layout="vertical" margin={{ top: 0, right: 30, left: 40, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="rgba(255,255,255,0.05)" />
                <XAxis type="number" stroke="var(--text-secondary)" />
                <YAxis dataKey="name" type="category" stroke="var(--text-secondary)" tick={{fontSize: 12, fill: 'var(--text-secondary)'}} />
                <Tooltip 
                  cursor={{fill: 'rgba(255,255,255,0.02)'}}
                  contentStyle={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: '12px' }}
                />
                <Bar dataKey="count" fill="var(--accent-primary)" radius={[0, 4, 4, 0]} barSize={24} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column' }}>
          <h3 style={{ marginBottom: '24px' }}>Risk Distribution</h3>
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={riskData}
                  cx="50%"
                  cy="50%"
                  innerRadius={80}
                  outerRadius={110}
                  paddingAngle={5}
                  dataKey="value"
                  stroke="none"
                >
                  {riskData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: '12px' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div style={{ display: 'flex', justifyContent: 'center', gap: '16px', marginTop: '16px' }}>
            {riskData.map(d => (
              <div key={d.name} style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                <div style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: d.color }} />
                {d.name}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
