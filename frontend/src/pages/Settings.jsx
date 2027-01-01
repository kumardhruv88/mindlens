import { useState } from 'react';
import { LANGUAGES, REGIONS, VOICES } from '../lib/content';
import { recogniserSupported } from '../lib/voice';
import { download, eraseAll, getState, setSetting, update, useStore } from '../lib/store';
import { PageHead, Section } from '../ui/kit';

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
    <>
      <PageHead chip="Settings" title="Make Asha fit you" />
      <div className="grid gap-3 lg:grid-cols-2">
      <Section title="You">
        <label className="field">What should Asha call you?
          <input maxLength={40} value={profile.name} onChange={(e) => { const name = e.target.value; update((s) => ({ profile: { ...s.profile, name } })); }} />
        </label>
        {select('region', 'Where are you?', Object.entries(REGIONS).map(([code, r]) => [code, r.label]), 'This sets the helpline and emergency numbers.')}
      </Section>
      <Section title="Listening">
        {select('recogniser', 'Speech recognition', [['server', 'MindLens: detects your language'], ...(recogniserSupported() ? [['browser', 'This browser: faster, one language at a time']] : [])],
          'The browser option sends your voice to the browser’s maker, such as Google or Microsoft.')}
        {select('listen', 'Language you speak', [['auto', 'Detect automatically'], ...LANGUAGES.map((l) => [l.code, l.name])],
          'Choose one if Asha often mishears you. Urdu speakers should choose Urdu, because spoken Urdu and Hindi sound alike to the detector.')}
        {toggle('interrupt', 'Let me interrupt by speaking. Works best with headphones')}
      </Section>
      <Section title="Asha’s voice">
        {select('voice', 'Voice', [...VOICES, ['browser', 'This device’s voice']],
          'You can hear a sample of each before you start a talk. When the expressive voice is busy or its free daily allowance is used up, Asha switches to a simpler one.')}
        {select('pace', 'Pace', [[0.9, 'Slower'], [1, 'Natural'], [1.1, 'Quicker']])}
      </Section>
      <Section title="Your data">
        {toggle('remember', 'Let Asha remember useful details between talks')}
        <div className="row">
          <button className="button button-quiet" onClick={() => download(`mindlens-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(getState(), null, 2))}>Download my data</button>
          <button className="button button-danger" onClick={erase}>Delete everything</button>
        </div>
        {erased && <p role="status">Everything saved in this browser has been deleted.</p>}
      </Section>
      </div>
    </>
  );
}
