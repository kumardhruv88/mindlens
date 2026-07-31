import React, { useState } from 'react';
import { UserCircle, Calendar, Activity, AlertTriangle, ChevronRight, TrendingDown, TrendingUp } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer } from 'recharts';

export default function PatientsView() {
  const [selectedPatient, setSelectedPatient] = useState(null);

  // Mock patient data
  const patients = [
    { id: 'PT-8941', lastSession: '2026-07-28', risk: 'Medium', sessions: 12 },
    { id: 'PT-3302', lastSession: '2026-07-30', risk: 'High', sessions: 4 },
    { id: 'PT-1109', lastSession: '2026-07-15', risk: 'Low', sessions: 28 },
  ];

  // Mock longitudinal data for selected patient
  const longitudinalData = [
    { session: 1, date: 'Jun 01', depressionScore: 0.82, anxietyScore: 0.75, alliance: 65 },
    { session: 2, date: 'Jun 15', depressionScore: 0.78, anxietyScore: 0.60, alliance: 70 },
    { session: 3, date: 'Jul 01', depressionScore: 0.85, anxietyScore: 0.80, alliance: 68 },
    { session: 4, date: 'Jul 15', depressionScore: 0.65, anxietyScore: 0.55, alliance: 75 },
    { session: 5, date: 'Jul 28', depressionScore: 0.50, anxietyScore: 0.40, alliance: 82 },
  ];

  const getRiskBadge = (tier) => {
    switch(tier) {
      case 'High': return <span style={{ padding: '4px 8px', borderRadius: '4px', backgroundColor: 'rgba(239, 68, 68, 0.15)', color: '#fca5a5', fontSize: '0.8rem' }}>High Risk</span>;
      case 'Medium': return <span style={{ padding: '4px 8px', borderRadius: '4px', backgroundColor: 'rgba(249, 115, 22, 0.15)', color: '#fdba74', fontSize: '0.8rem' }}>Med Risk</span>;
      default: return <span style={{ padding: '4px 8px', borderRadius: '4px', backgroundColor: 'rgba(16, 185, 129, 0.15)', color: '#6ee7b7', fontSize: '0.8rem' }}>Low Risk</span>;
    }
  };

  return (
    <div style={{ display: 'flex', gap: '24px', height: '100%' }}>
      {/* Patient List */}
      <div className="glass-panel" style={{ width: '300px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <h2 style={{ fontSize: '1.25rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <UserCircle size={20} />
          Patient Directory
        </h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {patients.map(pt => (
            <div 
              key={pt.id} 
              onClick={() => setSelectedPatient(pt)}
              style={{ 
                padding: '12px', 
                borderRadius: '8px', 
                backgroundColor: selectedPatient?.id === pt.id ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.2)',
                border: '1px solid',
                borderColor: selectedPatient?.id === pt.id ? 'var(--accent-primary)' : 'var(--border-color)',
                cursor: 'pointer',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}
            >
              <div>
                <h4 style={{ margin: 0, fontSize: '0.95rem' }}>{pt.id}</h4>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '4px', marginTop: '4px' }}>
                  <Calendar size={12} /> {pt.lastSession}
                </div>
              </div>
              <div>{getRiskBadge(pt.risk)}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Patient Profile & Longitudinal Tracker */}
      <div className="glass-panel" style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '24px' }}>
        {selectedPatient ? (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <h2 style={{ fontSize: '1.5rem', marginBottom: '4px' }}>Patient {selectedPatient.id}</h2>
                <p style={{ color: 'var(--text-secondary)' }}>Total Sessions: {selectedPatient.sessions} | Last active: {selectedPatient.lastSession}</p>
              </div>
              <div style={{ display: 'flex', gap: '16px' }}>
                <div className="glass-panel" style={{ padding: '12px 20px', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Therapeutic Alliance</span>
                  <span style={{ fontSize: '1.5rem', fontWeight: 600, color: 'var(--accent-secondary)' }}>82/100</span>
                </div>
              </div>
            </div>

            {/* Longitudinal Charts */}
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <h3 style={{ fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Activity size={18} color="var(--accent-primary)" />
                Condition Progression (Model A)
              </h3>
              
              <div style={{ height: '300px', width: '100%', backgroundColor: 'rgba(0,0,0,0.2)', borderRadius: '8px', padding: '16px' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={longitudinalData}>
                    <defs>
                      <linearGradient id="colorDep" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="var(--accent-primary)" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="var(--accent-primary)" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                    <XAxis dataKey="date" stroke="var(--text-secondary)" tick={{fontSize: 12}} />
                    <YAxis stroke="var(--text-secondary)" tick={{fontSize: 12}} />
                    <RechartsTooltip 
                      contentStyle={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: '8px' }}
                      itemStyle={{ color: 'var(--text-primary)' }}
                    />
                    <Area type="monotone" dataKey="depressionScore" name="Depression Signal" stroke="var(--accent-primary)" fillOpacity={1} fill="url(#colorDep)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '16px', marginTop: '16px' }}>
                 <div className="glass-panel" style={{ padding: '16px' }}>
                    <h4 style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Trend (Last 3 Sessions)</h4>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '8px', fontSize: '1.2rem', color: '#6ee7b7' }}>
                      <TrendingDown size={20} />
                      Improving
                    </div>
                 </div>
                 <div className="glass-panel" style={{ padding: '16px' }}>
                    <h4 style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Dominant Distortion</h4>
                    <div style={{ marginTop: '8px', fontSize: '1.1rem' }}>
                      Catastrophizing
                    </div>
                 </div>
                 <div className="glass-panel" style={{ padding: '16px' }}>
                    <h4 style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Automated Reports</h4>
                    <button className="btn btn-outline" style={{ marginTop: '8px', width: '100%' }}>Generate Latest PDF</button>
                 </div>
              </div>
            </div>
          </>
        ) : (
          <div style={{ display: 'flex', height: '100%', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)' }}>
            Select a patient from the directory to view longitudinal data.
          </div>
        )}
      </div>
    </div>
  );
}
