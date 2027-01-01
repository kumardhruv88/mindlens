import { useState } from 'react';
import { api } from '../../lib/api';
import { add } from '../../lib/store';
import Trend from '../../ui/Trend';

const SAMPLE = `Therapist: How has the week been?
Patient: I feel drained all the time. Getting out of bed is exhausting.
Patient: My manager asked for an update and I just know she thinks I'm incompetent. It's a disaster.
Therapist: What happened after that?
Patient: Sometimes I wish I could just disappear. But my sister called to say she's having a baby, and I felt really happy for her.`;

// Subtitle files carry cue numbers and timings that are not speech.
const stripCues = (text) => text.replace(/^WEBVTT.*$/m, '').split(/\r?\n/)
  .filter((line) => line.trim() && !/^\d+$/.test(line.trim()) && !line.includes('-->')).join('\n');

export default function Transcript() {
  const [text, setText] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  const analyse = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const data = await api.analyse(text);
      if (!data.segments.length) throw new Error('empty');
      setResult(data);
      add('analyses', { code: code.trim() || 'No code', tier: data.overall_risk_tier, count: data.segments.length });
    } catch (problem) {
      setError(problem.message === 'empty' ? 'No sentences were found. Paste a longer transcript.' : 'The analysis server did not answer. It may be waking up, so try again in half a minute.');
    } finally {
      setBusy(false);
    }
  };
  const openFile = async (event) => {
    const file = event.target.files[0];
    if (file) setText(stripCues(await file.text()));
    event.target.value = '';
  };

  if (result) {
    const arc = result.segments.filter((s) => s.valence != null).map((s, i) => ({ label: `${i + 1}`, value: s.valence, note: s.text.slice(0, 80) }));
    return (
      <div className="page sections">
        <div className="between"><h1>{code || 'Transcript'}: {result.overall_risk_tier.toLowerCase()} risk tier</h1><button className="button button-quiet" onClick={() => setResult(null)}>Analyse another</button></div>
        <p className="lead">These are prompts to look closer, not findings. {result.talk_share != null && `The client spoke ${Math.round(result.talk_share * 100)}% of the words.`}</p>
        {result.warnings?.map((w) => <p key={w} className="notice">{w}</p>)}
        {arc.length > 1 && <section><h2>Emotion through the session</h2><p>Only sentences where the emotion model was at least 70% sure.</p><Trend data={arc} domain={[-1, 1]} ticks={[-1, 0, 1]} label="Emotion" format={(v) => ({ '-1': 'Negative', 0: 'Neutral', 1: 'Positive' }[v] ?? Number(v).toFixed(1))} /></section>}
        <section>
          <h2>Sentence by sentence</h2>
          <ol className="segments">{result.segments.map((s, i) => (
            <li key={i} className={`${s.speaker} ${s.safety !== 'none' ? 'at-risk' : ''}`}>
              <p dir="auto">{s.text}</p>
              {s.english && <p className="small">{s.english}</p>}
              {s.speaker === 'client' ? <p className="tags">
                {s.safety !== 'none' && <strong>{s.safety === 'active' ? 'Crisis language' : 'Possible risk'}</strong>}
                {!['Normal', 'Not analysed', 'Non-Suicidal Crisis'].includes(s.condition) && <span>{s.condition} pattern, {Math.round(s.condition_confidence * 100)}%</span>}
                {s.emotion !== 'unclear' && <span>{s.emotion}</span>}
                {s.cognitive_distortion.map((d) => <span key={d}>{d}</span>)}
              </p> : <p className="small">Therapist</p>}
            </li>))}</ol>
        </section>
      </div>
    );
  }
  return (
    <div className="page narrow">
      <h1>Analyse a transcript</h1>
      <p className="lead">Start lines with “Therapist:” and “Patient:” so only the client’s words are classified. Remove names first, and have the client’s consent.</p>
      <form className="stack" onSubmit={analyse}>
        <label className="field">Client code (not a name)<input value={code} maxLength={30} onChange={(e) => setCode(e.target.value)} /></label>
        <label className="field">Transcript<textarea rows={12} required value={text} maxLength={60000} dir="auto" onChange={(e) => setText(e.target.value)} /></label>
        <div className="row">
          <button className="button" disabled={busy || !text.trim()}>{busy ? 'Analysing' : 'Analyse transcript'}</button>
          <label className="button button-quiet file">Open a text or subtitle file<input type="file" accept=".txt,.vtt,.srt,text/plain" onChange={openFile} /></label>
          <button type="button" className="button button-quiet" onClick={() => setText(SAMPLE)}>Use a sample</button>
        </div>
        {error && <p className="notice" role="alert">{error}</p>}
      </form>
    </div>
  );
}
