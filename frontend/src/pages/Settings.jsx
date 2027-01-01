import { useState } from 'react';
import { LANGUAGES, REGIONS } from '../lib/content';
import { recogniserSupported } from '../lib/voice';
import { download, eraseAll, getState, setSetting, update, useStore } from '../lib/store';

export default function Settings() {
  const { profile, settings } = useStore();
  const [erased, setErased] = useState(false);
  const select = (key, label, options, help) => (
    <label className="field">{label}
      <select value={settings[key]} onChange={(e) => setSetting(key, key === 'pace' ? Number(e.target.value) : e.target.value)}>
        {options.map(([value, text]) => <option key={value} value={value}>{text}</option>)}
      </select>
      {help && <span className="small">{help}</span>}
    </label>
  );
  const toggle = (key, label) => (
    <label className="check"><input type="checkbox" checked={settings[key]} onChange={(e) => setSetting(key, e.target.checked)} /> {label}</label>
  );
  const erase = () => {
    if (!window.confirm('Delete every talk, mood, score and plan saved in this browser? This cannot be undone.')) return;
    eraseAll();
    setErased(true);
  };
  return (
    <div className="page narrow sections">
      <h1>Settings</h1>
      <section className="stack">
        <h2>You</h2>
        <label className="field">What should Asha call you?
          <input maxLength={40} value={profile.name} onChange={(e) => { const name = e.target.value; update((s) => ({ profile: { ...s.profile, name } })); }} />
        </label>
        {select('region', 'Where are you?', Object.entries(REGIONS).map(([code, r]) => [code, r.label]), 'This sets the helpline and emergency numbers.')}
      </section>
      <section className="stack">
        <h2>Listening</h2>
        {select('recogniser', 'Speech recognition', [['server', 'MindLens: detects your language'], ...(recogniserSupported() ? [['browser', 'This browser: faster, one language at a time']] : [])],
          'The browser option sends your voice to the browser’s maker, such as Google or Microsoft.')}
        {select('listen', 'Language you speak', [['auto', 'Detect automatically'], ...LANGUAGES.map((l) => [l.code, l.name])],
          'Choose one if Asha often mishears you. Urdu speakers should choose Urdu, because spoken Urdu and Hindi sound alike to the detector.')}
        {toggle('interrupt', 'Let me interrupt by speaking. Works best with headphones')}
      </section>
      <section className="stack">
        <h2>Asha’s voice</h2>
        {select('voice', 'Voice', [['auto', 'Best available'], ['server', 'MindLens voice'], ['browser', 'This device’s voice']],
          'Microsoft Edge has the most natural voices for Indian languages.')}
        {select('pace', 'Pace', [[0.85, 'Slow'], [0.95, 'Gentle'], [1.05, 'Conversational']])}
      </section>
      <section className="stack">
        <h2>Your data</h2>
        {toggle('remember', 'Let Asha remember useful details between talks')}
        <div className="row">
          <button className="button button-quiet" onClick={() => download(`mindlens-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(getState(), null, 2))}>Download my data</button>
          <button className="button button-danger" onClick={erase}>Delete everything</button>
        </div>
        {erased && <p role="status">Everything saved in this browser has been deleted.</p>}
      </section>
    </div>
  );
}
