import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { api } from '../../lib/api';
import { download, formatDate, patch, useStore } from '../../lib/store';
import Trend from '../../ui/Trend';
import { RISK_LABEL, sessionRisk } from '../../lib/risk';
import { Card, PageHead } from '../../ui/kit';

const FIELDS = [['summary', 'Summary'], ['subjective', 'Reported by the person'], ['observations', 'Observations'], ['risk', 'Risk statements'], ['strengths', 'Strengths and supports'], ['follow_up', 'To explore next']];
const text = (value) => (Array.isArray(value) ? value.join('\n') : value && typeof value === 'object' ? JSON.stringify(value) : value || '');

function Session({ session }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const mine = session.messages.filter((m) => m.role === 'user');
  const flagged = mine.filter((m) => m.risk && m.risk !== 'none');
  const arc = mine.map((m, i) => ({ label: `${i + 1}`, value: m.mood, note: (m.english || m.content).slice(0, 80) })).filter((d) => d.value != null);

  const write = async () => {
    setBusy(true);
    setError('');
    const result = await api.summarise(session.messages.map(({ role, content }) => ({ role, content }))).catch(() => ({ error: 'The server did not answer. Try again in a minute.' }));
    if (result.ok) patch('sessions', session.id, { note: result.note });
    else setError(result.error);
    setBusy(false);
  };
  const exportNote = () => download(`session-${new Date(session.at).toISOString().slice(0, 10)}.txt`,
    [`Draft session note, ${formatDate(session.at)}`, session.reviewed ? 'Reviewed by clinician' : 'AI draft, not reviewed',
      ...FIELDS.map(([key, label]) => `${label}\n${text(session.note[key])}`)].join('\n\n'), 'text/plain');

  return (
    <Card as="article" className="stack content-start p-5 sm:p-8">
      <h2 className="text-[24px] font-medium tracking-[-0.025em]">{formatDate(session.at)}</h2>
      <p>{RISK_LABEL[sessionRisk(session)]}. {mine.length} messages from the person.</p>
      {flagged.length > 0 && <div className="stack bg-rose-wash rounded-[22px] p-5"><h3 className="text-[15px] font-semibold">Said during the talk</h3>{flagged.map((m, i) => <blockquote className="quote bg-white" key={i} dir="auto">{m.content}{m.english && m.english !== m.content && <footer>{m.english}</footer>}</blockquote>)}</div>}
      {arc.length > 1 && <><h3 className="text-[15px] font-semibold">Mood in each message, estimated by the language model</h3><Trend data={arc} domain={[-1, 1]} ticks={[-1, 0, 1]} label="Mood" format={(v) => ({ '-1': 'Very low', 0: 'Neutral', 1: 'Very good' }[v] ?? Number(v).toFixed(1))} /></>}
      <h3 className="text-[15px] font-semibold">Draft note</h3>
      {session.note ? <>
        <p className="small">{session.reviewed ? `Reviewed ${formatDate(session.reviewed)}.` : 'Written by AI. Check it against the conversation before you use it.'}</p>
        {FIELDS.map(([key, label]) => (
          <label key={key} className="field">{label}
            <textarea rows={3} defaultValue={text(session.note[key])} onBlur={(e) => patch('sessions', session.id, { note: { ...session.note, [key]: e.target.value } })} />
          </label>))}
        <button className="button button-quiet" onClick={exportNote}>Download note</button>
      </> : <button className="button button-quiet" disabled={busy} onClick={write}>{busy ? 'Writing the note' : 'Write a draft note'}</button>}
      {error && <p className="notice" role="alert">{error}</p>}
      {!session.reviewed && <button className="button" onClick={() => patch('sessions', session.id, { reviewed: Date.now() })}>Mark as reviewed</button>}
      <details><summary>Full conversation</summary><div className="replay">{session.messages.map((m, i) => <p key={i} dir="auto"><strong>{m.role === 'user' ? 'Person' : 'Asha'}:</strong> {m.content}</p>)}</div></details>
    </Card>
  );
}

export default function Sessions() {
  const { sessions } = useStore();
  const { hash } = useLocation();
  const [chosen, setChosen] = useState(hash.slice(1));
  const session = sessions.find((s) => s.id === chosen) || sessions[0];
  if (!session) return <PageHead chip="Sessions" title="No sessions yet" lead="Talks with Asha will appear here with a draft note for you to check." />;
  return (
    <div className="grid flex-1 gap-3 lg:grid-cols-[300px_minmax(0,1fr)]">
      <Card as="aside" className="self-start p-4">
        <h1 className="px-3 pt-2 pb-4 text-[24px] font-medium tracking-[-0.025em]">Sessions</h1>
        <ul className="grid gap-1">{sessions.map((s) => (
          <li key={s.id}><button className="hover:bg-frost aria-[current=true]:bg-ice grid w-full cursor-pointer rounded-[16px] px-4 py-3 text-left text-[14px] font-semibold" aria-current={s.id === session.id} onClick={() => setChosen(s.id)}>{formatDate(s.at)}<span className="text-ink-3 text-[12.5px] font-normal">{s.reviewed ? 'Reviewed' : RISK_LABEL[sessionRisk(s)]}</span></button></li>))}</ul>
      </Card>
      <Session key={session.id + Boolean(session.note)} session={session} />
    </div>
  );
}
