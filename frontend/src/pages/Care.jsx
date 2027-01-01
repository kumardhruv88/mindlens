import { useState } from 'react';
import { PLAN_STEPS, SCREENINGS, TOOLS, band } from '../lib/content';
import { formatDay, update, useStore } from '../lib/store';
import Dialog from '../ui/Dialog';
import Exercise from '../ui/Exercises';
import Help from '../ui/Help';

function Launcher({ names, detail }) {
  const [open, setOpen] = useState(null);
  return (
    <>
      <ul className="launch">
        {names.map((name) => (
          <li key={name}>
            <div>
              <h2>{TOOLS[name].title}</h2>
              <p>{TOOLS[name].about}</p>
              {detail?.(name)}
            </div>
            <button className="button" onClick={() => setOpen(name)}>Start<span className="visually-hidden"> {TOOLS[name].title}</span></button>
          </li>
        ))}
      </ul>
      {open && <Dialog title={TOOLS[open].title} onClose={() => setOpen(null)}><Exercise name={open} onDone={() => setOpen(null)} /></Dialog>}
    </>
  );
}

export const Tools = () => (
  <div className="page">
    <h1>Tools for right now</h1>
    <p className="lead">Short exercises you can do alone. Asha can open these during a talk too.</p>
    <Launcher names={['breathing', 'grounding', 'thought_record', 'activity']} />
  </div>
);

export function Checkin() {
  const { checkins } = useStore();
  const last = (name) => {
    const found = checkins.find((c) => c.kind === name);
    return found && <p className="small">Last time, {formatDay(found.at)}: {found.score} of {SCREENINGS[name].max}, {band(name, found.score).toLowerCase()}</p>;
  };
  return (
    <div className="page">
      <h1>Check in with yourself</h1>
      <p className="lead">These two questionnaires are used in clinics around the world. Every two weeks is often enough.</p>
      <Launcher names={['phq9', 'gad7']} detail={last} />
    </div>
  );
}

export function Safety() {
  const { plan } = useStore();
  return (
    <div className="page">
      <h1>Your safety plan</h1>
      <p className="lead">Write this on a calmer day, ideally with someone you trust. Open it when things get hard.</p>
      <Help showPlan={false} />
      <ol className="plan">
        {PLAN_STEPS.map(([key, title, hint]) => (
          <li key={key}>
            <label className="field">{title}
              <textarea rows={2} placeholder={hint} defaultValue={plan[key] || ''}
                onBlur={(e) => { const { value } = e.target; update((s) => ({ plan: { ...s.plan, [key]: value } })); }} />
            </label>
          </li>
        ))}
      </ol>
      <p className="small">Saved in this browser when you leave each box. <button className="link" onClick={() => window.print()}>Print a copy</button></p>
    </div>
  );
}
