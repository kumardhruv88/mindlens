import { Link } from 'react-router-dom';
import { Trash2 } from 'lucide-react';
import { MOODS, SCREENINGS } from '../lib/content';
import { formatDate, formatDay, patch, remove, update, useStore } from '../lib/store';
import Trend from '../ui/Trend';

const Empty = ({ children }) => <p className="empty">{children}</p>;
const Delete = ({ what, onClick }) => <button className="icon-button" aria-label={`Delete ${what}`} onClick={onClick}><Trash2 size={18} /></button>;

export default function Journey() {
  const { moods, checkins, thoughts, activities, sessions, profile } = useStore();
  const moodData = moods.slice(0, 30).reverse().map((m) => ({ label: formatDay(m.at), value: m.value, note: m.note }));
  const scores = (kind) => checkins.filter((c) => c.kind === kind).reverse().map((c) => ({ label: formatDay(c.at), value: c.score }));
  const forget = (index) => update((s) => ({ profile: { ...s.profile, memory: s.profile.memory.filter((_, i) => i !== index) } }));

  return (
    <div className="page sections">
      <h1>Your journey</h1>
      <section>
        <h2>Mood</h2>
        {moodData.length > 1
          ? <Trend data={moodData} domain={[1, 5]} ticks={[1, 3, 5]} label="Mood" format={(v) => MOODS[v - 1]?.label ?? ''} />
          : <Empty>Save your mood on two days and a line will appear here. <Link to="/">Note today’s mood</Link></Empty>}
      </section>
      {['phq9', 'gad7'].map((kind) => scores(kind).length > 0 && (
        <section key={kind}>
          <h2>{SCREENINGS[kind].title}</h2>
          <p>Lower is better. A change of 5 points or more usually means something has really shifted.</p>
          <Trend data={scores(kind)} domain={[0, SCREENINGS[kind].max]} ticks={SCREENINGS[kind].bands.map(([top]) => top)} label="Score" />
        </section>
      ))}
      <section>
        <h2>Small things</h2>
        {activities.length ? <ul className="list">{activities.map((a) => (
          <li key={a.id}>
            <label className="check"><input type="checkbox" checked={a.done} onChange={(e) => patch('activities', a.id, { done: e.target.checked })} /> {a.text}</label>
            <Delete what="activity" onClick={() => remove('activities', a.id)} />
          </li>))}</ul> : <Empty>Nothing planned. <Link to="/tools">Pick one small thing</Link></Empty>}
      </section>
      <section>
        <h2>Thoughts you looked at</h2>
        {thoughts.length ? <ul className="list">{thoughts.map((t) => (
          <li key={t.id}><div><p>{t.thought}</p>{t.balanced && <p><strong>Fairer: {t.balanced}</strong></p>}<p className="small">{formatDate(t.at)}</p></div>
            <Delete what="thought" onClick={() => remove('thoughts', t.id)} /></li>))}</ul> : <Empty>No thoughts saved yet.</Empty>}
      </section>
      <section>
        <h2>Talks with Asha</h2>
        {sessions.length ? <ul className="list">{sessions.map((s) => (
          <li key={s.id}><details><summary>{formatDate(s.at)}{s.note?.themes?.length > 0 && `: ${s.note.themes.join(', ')}`}</summary>
            <div className="replay">{s.messages.map((m, i) => <p key={i} dir="auto"><strong>{m.role === 'user' ? 'You' : 'Asha'}:</strong> {m.content}</p>)}</div></details>
            <Delete what="talk" onClick={() => window.confirm('Delete this talk? This cannot be undone.') && remove('sessions', s.id)} /></li>))}</ul>
          : <Empty>No talks yet. <Link to="/talk">Start talking</Link></Empty>}
      </section>
      <section>
        <h2>What Asha remembers</h2>
        {profile.memory.length ? <ul className="list">{profile.memory.map((m, i) => (
          <li key={m}>{m}<Delete what="memory" onClick={() => forget(i)} /></li>))}</ul>
          : <Empty>Nothing yet. You can turn memory off in <Link to="/settings">settings</Link>.</Empty>}
      </section>
    </div>
  );
}
