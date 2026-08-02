import React, { useState, useEffect } from 'react';
import { Settings, Trash2, Download, RefreshCw, ShieldAlert, Database, Monitor, Save, CheckCircle2 } from 'lucide-react';

function Section({ title, children, icon: Icon }) {
  return (
    <div className="glass-panel" style={{ padding: '24px 28px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px', paddingBottom: '14px', borderBottom: '1px solid var(--border-subtle)' }}>
        {Icon && <Icon size={16} color="var(--accent-blue)" strokeWidth={1.5} />}
        <h3 style={{ fontSize: '0.9375rem', fontWeight: 600 }}>{title}</h3>
      </div>
      {children}
    </div>
  );
}

function Toggle({ checked, onChange, label, description }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 0', borderBottom: '1px solid var(--border-subtle)' }}>
      <div>
        <p style={{ fontSize: '0.875rem', fontWeight: 500, color: 'var(--text-primary)', marginBottom: '2px' }}>{label}</p>
        {description && <p style={{ fontSize: '0.78rem' }}>{description}</p>}
      </div>
      <button
        onClick={() => onChange(!checked)}
        style={{
          width: '44px', height: '24px', borderRadius: '12px', border: 'none', cursor: 'pointer',
          background: checked ? 'var(--accent-blue)' : 'rgba(255,255,255,0.1)',
          position: 'relative', transition: 'background 0.2s', flexShrink: 0,
        }}
        aria-checked={checked}
        role="switch"
      >
        <span style={{
          position: 'absolute', top: '3px',
          left: checked ? '23px' : '3px',
          width: '18px', height: '18px', borderRadius: '50%',
          background: '#fff', transition: 'left 0.2s',
        }} />
      </button>
    </div>
  );
}

export default function SettingsPage() {
  const [saved, setSaved] = useState(false);
  const [sessionCount, setSessionCount] = useState(0);
  const [hfToken, setHfToken] = useState('');
  const [maxHistory, setMaxHistory] = useState('10');
  const [prefs, setPrefs] = useState({
    storeHistory: true,
    anonymize: false,
    showRawJson: false,
  });

  useEffect(() => {
    try {
      const h = JSON.parse(localStorage.getItem('session_history') || '[]');
      setSessionCount(h.length);
      const savedPrefs = JSON.parse(localStorage.getItem('mindlens_prefs') || '{}');
      setPrefs(prev => ({ ...prev, ...savedPrefs }));
      setMaxHistory(localStorage.getItem('mindlens_max_history') || '10');
    } catch {}
  }, []);

  const savePrefs = () => {
    localStorage.setItem('mindlens_prefs', JSON.stringify(prefs));
    localStorage.setItem('mindlens_max_history', maxHistory);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  const clearHistory = () => {
    if (!window.confirm(`Delete all ${sessionCount} sessions from local storage?`)) return;
    localStorage.removeItem('session_history');
    localStorage.removeItem('recent_session_analysis');
    setSessionCount(0);
  };

  const exportData = () => {
    try {
      const h = JSON.parse(localStorage.getItem('session_history') || '[]');
      const blob = new Blob([JSON.stringify(h, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `mindlens_export_${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {}
  };

  return (
    <div className="page-enter" style={{ display: 'flex', flexDirection: 'column', gap: '20px', maxWidth: '680px' }}>

      <div style={{ paddingBottom: '20px', borderBottom: '1px solid var(--border-subtle)' }}>
        <h1 style={{ fontSize: '1.5rem' }}>Settings</h1>
        <p style={{ marginTop: '4px', fontSize: '0.875rem' }}>Configure MindLens preferences and manage local data.</p>
      </div>

      {/* Data Storage */}
      <Section title="Local Data Storage" icon={Database}>
        <div style={{ background: '#111318', borderRadius: '8px', padding: '14px 16px', marginBottom: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <p style={{ fontSize: '0.875rem', fontWeight: 500, color: 'var(--text-primary)', marginBottom: '2px' }}>Stored Sessions</p>
            <p style={{ fontSize: '0.8rem' }}>All session data is stored locally in your browser. Nothing is sent to any server.</p>
          </div>
          <div style={{ textAlign: 'center', minWidth: '60px' }}>
            <div style={{ fontSize: '1.75rem', fontWeight: 700, letterSpacing: '-0.04em', color: 'var(--text-primary)' }}>{sessionCount}</div>
            <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>sessions</div>
          </div>
        </div>

        <Toggle
          label="Store Session History"
          description="Save analysis results to localStorage for longitudinal tracking"
          checked={prefs.storeHistory}
          onChange={v => setPrefs(p => ({ ...p, storeHistory: v }))}
        />
        <Toggle
          label="Anonymize Patient IDs"
          description="Replace patient identifiers with anonymous codes in exports"
          checked={prefs.anonymize}
          onChange={v => setPrefs(p => ({ ...p, anonymize: v }))}
        />

        <div style={{ marginTop: '16px', padding: '12px 0', borderBottom: '1px solid var(--border-subtle)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <p style={{ fontSize: '0.875rem', fontWeight: 500, color: 'var(--text-primary)', marginBottom: '2px' }}>Max History Length</p>
            <p style={{ fontSize: '0.78rem' }}>Number of sessions to keep in local storage</p>
          </div>
          <select
            value={maxHistory}
            onChange={e => setMaxHistory(e.target.value)}
            style={{
              background: 'var(--bg-input)', border: '1px solid var(--border-subtle)',
              borderRadius: '6px', color: 'var(--text-primary)', padding: '6px 10px',
              fontSize: '0.875rem', cursor: 'pointer',
            }}
          >
            {['5','10','20','50'].map(n => <option key={n} value={n}>{n} sessions</option>)}
          </select>
        </div>

        <div style={{ display: 'flex', gap: '10px', marginTop: '16px', flexWrap: 'wrap' }}>
          <button className="btn btn-outline" onClick={exportData} style={{ gap: '6px', fontSize: '0.8125rem' }}>
            <Download size={13} /> Export All Data (.json)
          </button>
          <button
            onClick={clearHistory}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: '6px',
              padding: '8px 14px', borderRadius: '8px', border: '1px solid rgba(248,113,113,0.25)',
              background: 'rgba(248,113,113,0.08)', color: '#fca5a5',
              fontSize: '0.8125rem', cursor: 'pointer', fontWeight: 500,
            }}
          >
            <Trash2 size={13} /> Clear All Sessions
          </button>
        </div>
      </Section>

      {/* Display */}
      <Section title="Display" icon={Monitor}>
        <Toggle
          label="Show Raw JSON Output"
          description="Display the raw API response alongside the formatted results in the Transcript Analyzer"
          checked={prefs.showRawJson}
          onChange={v => setPrefs(p => ({ ...p, showRawJson: v }))}
        />
      </Section>

      {/* Backend */}
      <Section title="Backend" icon={ShieldAlert}>
        <div style={{ padding: '12px 0', borderBottom: '1px solid var(--border-subtle)' }}>
          <p style={{ fontSize: '0.875rem', fontWeight: 500, color: 'var(--text-primary)', marginBottom: '4px' }}>HuggingFace Space</p>
          <a
            href="https://huggingface.co/spaces/aryan012234/mindlens-backend"
            target="_blank" rel="noopener noreferrer"
            style={{ fontSize: '0.8125rem', color: 'var(--accent-blue)', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
          >
            aryan012234/mindlens-backend ↗
          </a>
        </div>
        <div style={{ padding: '12px 0', borderBottom: '1px solid var(--border-subtle)' }}>
          <p style={{ fontSize: '0.875rem', fontWeight: 500, color: 'var(--text-primary)', marginBottom: '2px' }}>API Endpoint</p>
          <code style={{ fontSize: '0.8125rem' }}>/run_inference_gradio</code>
        </div>
        <div style={{ padding: '12px 0', borderBottom: '1px solid var(--border-subtle)' }}>
          <p style={{ fontSize: '0.875rem', fontWeight: 500, color: 'var(--text-primary)', marginBottom: '2px' }}>Runtime</p>
          <p style={{ fontSize: '0.8125rem' }}>ZeroGPU (NVIDIA A100 on demand) — cold start ~15-30s</p>
        </div>
        <div style={{ padding: '12px 0' }}>
          <p style={{ fontSize: '0.875rem', fontWeight: 500, color: 'var(--text-primary)', marginBottom: '6px' }}>HuggingFace Token</p>
          <p style={{ fontSize: '0.78rem', marginBottom: '10px' }}>
            Optional. Adding your HF Read token here avoids anonymous ZeroGPU quota limits.
            The token is stored only in your browser's localStorage.
          </p>
          <div style={{ display: 'flex', gap: '8px' }}>
            <input
              type="password"
              placeholder="hf_..."
              value={hfToken}
              onChange={e => setHfToken(e.target.value)}
              style={{ flex: 1, padding: '8px 12px', fontSize: '0.875rem' }}
            />
            <button
              className="btn btn-outline"
              style={{ fontSize: '0.8125rem', whiteSpace: 'nowrap' }}
              onClick={() => {
                if (hfToken) localStorage.setItem('mindlens_hf_token', hfToken);
              }}
            >
              Save Token
            </button>
          </div>
        </div>
      </Section>

      {/* Save */}
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
        {saved && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8125rem', color: '#34d399' }}>
            <CheckCircle2 size={14} /> Preferences saved
          </div>
        )}
        <button className="btn btn-solid" onClick={savePrefs} style={{ gap: '8px' }}>
          <Save size={14} /> Save Preferences
        </button>
      </div>
    </div>
  );
}
