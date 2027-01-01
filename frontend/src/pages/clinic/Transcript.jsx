import { useState } from 'react';
import { api } from '../../lib/api';
import { add } from '../../lib/store';
import Trend from '../../ui/Trend';
import { PageHead, Section } from '../../ui/kit';
import { cn } from '../../lib/cn';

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
      <>
        <PageHead chip={code || 'Transcript'} title={`${result.overall_risk_tier} risk tier`} lead={`These are prompts to look closer, not findings.${result.talk_share != null ? ` The client spoke ${Math.round(result.talk_share * 100)}% of the words.` : ''}`}>
          {result.warnings?.map((w) => <p key={w} className="notice mt-5">{w}</p>)}
          <p className="mt-8"><button className="button button-quiet" onClick={() => setResult(null)}>Analyse another</button></p>
        </PageHead>
        {arc.length > 1 && <Section title="Emotion through the session" note="Only sentences where the emotion model was at least 70% sure."><Trend data={arc} domain={[-1, 1]} ticks={[-1, 0, 1]} label="Emotion" format={(v) => ({ '-1': 'Negative', 0: 'Neutral', 1: 'Positive' }[v] ?? Number(v).toFixed(1))} /></Section>}
        <Section title="Sentence by sentence">
          <ol className="grid gap-2 text-[15px] leading-relaxed">{result.segments.map((s, i) => (
            <li key={i} className={cn('rounded-[18px] px-5 py-4', s.safety !== 'none' ? 'bg-rose-wash' : s.speaker === 'client' ? 'bg-frost' : 'text-ink-2')}>
              <p dir="auto">{s.text}</p>
              {s.english && <p className="small">{s.english}</p>}
              {s.speaker === 'client' ? <p className="text-leaf mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-[12.5px] font-medium">
                {s.safety !== 'none' && <strong className="text-rose">{s.safety === 'active' ? 'Crisis language' : 'Possible risk'}</strong>}
                {!['Normal', 'Not analysed', 'Non-Suicidal Crisis'].includes(s.condition) && <span>{s.condition} pattern, {Math.round(s.condition_confidence * 100)}%</span>}
                {s.emotion !== 'unclear' && <span>{s.emotion}</span>}
                {s.cognitive_distortion.map((d) => <span key={d}>{d}</span>)}
              </p> : <p className="small">Therapist</p>}
            </li>))}</ol>
        </Section>
      </>
    );
  }
  return (
    <PageHead chip="For clinicians" title="Analyse a transcript" lead="Start lines with “Therapist:” and “Patient:” so only the client’s words are classified. Remove names first, and have the client’s consent.">
      <form className="stack mt-8 max-w-[820px]" onSubmit={analyse}>
        <label className="field">Client code (not a name)<input value={code} maxLength={30} onChange={(e) => setCode(e.target.value)} /></label>
        <label className="field">Transcript<textarea rows={12} required value={text} maxLength={60000} dir="auto" onChange={(e) => setText(e.target.value)} /></label>
        <div className="row">
          <button className="button" disabled={busy || !text.trim()}>{busy ? 'Analysing' : 'Analyse transcript'}</button>
          <label className="button button-quiet file">Open a text or subtitle file<input type="file" accept=".txt,.vtt,.srt,text/plain" onChange={openFile} /></label>
          <button type="button" className="button button-quiet" onClick={() => setText(SAMPLE)}>Use a sample</button>
        </div>
        {error && <p className="notice" role="alert">{error}</p>}
      </form>
    </PageHead>
  );
}
