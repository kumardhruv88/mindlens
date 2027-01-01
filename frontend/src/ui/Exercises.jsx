import { useEffect, useState } from 'react';
import { MOODS, SCREENINGS, band } from '../lib/content';
import { add } from '../lib/store';
import Help from './Help';

const Done = ({ children, onDone }) => (
  <div className="stack">
    <p className="lead" role="status">{children}</p>
    <div><button className="button" onClick={onDone}>Finish</button></div>
  </div>
);

const MOUTHS = ['M8.500 16.600c2-2.600 5-2.600 7 0', 'M8.700 16c2-1.500 4.600-1.500 6.600 0', 'M8.700 15.500h6.600', 'M8.700 14.800c2 1.600 4.600 1.600 6.600 0', 'M8.300 14.200c1.800 3.300 5.600 3.300 7.400 0'];
/** A simple face for a mood from 1 (very low) to 5 (very good). */
export const MoodFace = ({ value, className }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.700" strokeLinecap="round" className={className} aria-hidden="true">
    <circle cx="12" cy="12" r="9.500" /><circle cx="9" cy="10" r="1.100" fill="currentColor" stroke="none" /><circle cx="15" cy="10" r="1.100" fill="currentColor" stroke="none" /><path d={MOUTHS[value - 1]} />
  </svg>
);

const BREATH = [{ name: 'Breathe in', seconds: 4 }, { name: 'Hold softly', seconds: 2 }, { name: 'Breathe out', seconds: 6 }];
const ROUNDS = 10;

function Breathing({ onDone }) {
  const [running, setRunning] = useState(false);
  const [step, setStep] = useState(0);
  const part = BREATH[step % 3];
  const round = Math.floor(step / 3) + 1;
  const finished = round > ROUNDS;

  useEffect(() => {
    if (!running || finished) return undefined;
    const timer = setTimeout(() => setStep((s) => s + 1), part.seconds * 1000);
    return () => clearTimeout(timer);
  }, [running, step, part.seconds, finished]);

  if (finished) return <Done onDone={onDone}>That was ten slow breaths. Notice how your shoulders feel now.</Done>;
  const full = running && step % 3 !== 2;
  return (
    <div className="breathing">
      <div className="vessel">
        <div className="tide" style={{ transform: `scale(${full ? 0.86 : 0.5})`, transitionDuration: `${running ? part.seconds : 1}s` }} />
        <p aria-live="polite">{running ? part.name : 'Ready when you are'}</p>
      </div>
      <p className="small">{running ? `Breath ${round} of ${ROUNDS}` : 'In for 4, hold for 2, out for 6. Stop if you feel dizzy.'}</p>
      <button className="button" onClick={() => { setRunning(!running); setStep((s) => s - (s % 3)); }}>{running ? 'Pause' : 'Start'}</button>
    </div>
  );
}

const SENSES = [
  [5, 'things you can see'], [4, 'things you can feel'], [3, 'things you can hear'], [2, 'things you can smell'], [1, 'thing you can taste'],
];
function Grounding({ onDone }) {
  const [step, setStep] = useState(0);
  if (step >= SENSES.length) return <Done onDone={onDone}>You are here, in this room, right now.</Done>;
  const [count, what] = SENSES[step];
  return (
    <div className="stack">
      <p className="lead" aria-live="polite">Name {count} {what}.</p>
      <p>Say them aloud or in your head. Take your time.</p>
      <div className="row">
        <button className="button" onClick={() => setStep(step + 1)}>{step === SENSES.length - 1 ? 'Done' : 'Next'}</button>
        {step > 0 && <button className="button button-quiet" onClick={() => setStep(step - 1)}>Back</button>}
      </div>
    </div>
  );
}

const THOUGHT_FIELDS = [
  ['situation', 'What happened?'], ['thought', 'What went through your mind?'], ['evidence', 'What does this thought leave out?'],
  ['friend', 'What would you say to a friend who thought this?'], ['balanced', 'What is a fairer way to put it?'],
];
function ThoughtRecord({ onDone }) {
  const [values, setValues] = useState({});
  const [saved, setSaved] = useState(false);
  if (saved) return <Done onDone={onDone}>Saved to your journey. You can come back to it any time.</Done>;
  return (
    <form className="stack" onSubmit={(e) => { e.preventDefault(); add('thoughts', values); setSaved(true); }}>
      {THOUGHT_FIELDS.map(([key, label]) => (
        <label key={key} className="field">{label}
          <textarea rows={2} required={key === 'thought'} value={values[key] || ''} onChange={(e) => setValues({ ...values, [key]: e.target.value })} />
        </label>
      ))}
      <div><button className="button">Save thought</button></div>
    </form>
  );
}

const IDEAS = ['Drink a glass of water', 'Step outside for five minutes', 'Message one person', 'Wash my face', 'Play one song', 'Tidy one corner'];
function Activity({ onDone }) {
  const [text, setText] = useState('');
  const [saved, setSaved] = useState(false);
  if (saved) return <Done onDone={onDone}>Saved. Tick it off in your journey when you have done it.</Done>;
  return (
    <form className="stack" onSubmit={(e) => { e.preventDefault(); add('activities', { text: text.trim(), done: false }); setSaved(true); }}>
      <div className="row">{IDEAS.map((idea) => <button type="button" key={idea} className="pill" aria-pressed={text === idea} onClick={() => setText(idea)}>{idea}</button>)}</div>
      <label className="field">What will you do today?
        <input required pattern=".*\S.*" value={text} onChange={(e) => setText(e.target.value)} />
      </label>
      <div><button className="button">Save activity</button></div>
    </form>
  );
}

export function MoodLog({ onDone }) {
  const [value, setValue] = useState(null);
  const [note, setNote] = useState('');
  const save = (event) => {
    event.preventDefault();
    add('moods', { value, note: note.trim() });
    setValue(null);
    setNote('');
    onDone?.();
  };
  return (
    <form className="stack" onSubmit={save}>
      <div className="moods" role="group" aria-label="Mood">
        {MOODS.map((m) => (
          <button type="button" key={m.value} className="mood" aria-pressed={value === m.value} onClick={() => setValue(m.value)}>
            <MoodFace value={m.value} />{m.label}
          </button>
        ))}
      </div>
      {value && <>
        <label className="field">Anything to add? (optional)
          <input value={note} onChange={(e) => setNote(e.target.value)} />
        </label>
        <div><button className="button">Save mood</button></div>
      </>}
    </form>
  );
}

function Screening({ kind, onDone }) {
  const test = SCREENINGS[kind];
  const [answers, setAnswers] = useState([]);
  const [result, setResult] = useState(null);

  if (result) {
    return (
      <div className="stack">
        <p className="text-ink-2 text-[17px]"><strong className="text-ink mr-1 text-[44px] leading-none font-medium tracking-[-0.03em]">{result.score}</strong> out of {test.max}. {band(kind, result.score)} symptoms.</p>
        <p>This is a snapshot, not a diagnosis. {result.score >= 10
          ? 'A score of 10 or more is a good reason to talk with a doctor or counsellor. You can show them this result.'
          : 'Check again in two weeks to see how things are moving.'}</p>
        {result.selfHarm && <Help urgent />}
        <div><button className="button" onClick={onDone}>Finish</button></div>
      </div>
    );
  }
  const complete = test.items.every((_, i) => answers[i] !== undefined);
  const submit = (event) => {
    event.preventDefault();
    const score = answers.reduce((a, b) => a + b, 0);
    const selfHarm = kind === 'phq9' && answers[8] > 0;
    add('checkins', { kind, score, answers, selfHarm });
    setResult({ score, selfHarm });
  };
  return (
    <form className="stack" onSubmit={submit}>
      <p>Over the last two weeks, how often have you been bothered by these?</p>
      {test.items.map((item, i) => (
        <fieldset key={item} className="question">
          <legend>{item}</legend>
          {test.options.map((option, value) => (
            <label key={option} className="option">
              <input type="radio" name={`q${i}`} checked={answers[i] === value} required
                onChange={() => setAnswers((a) => { const next = [...a]; next[i] = value; return next; })} />
              <span>{option}</span>
            </label>
          ))}
        </fieldset>
      ))}
      <div><button className="button" disabled={!complete}>See my result</button></div>
    </form>
  );
}

export default function Exercise({ name, onDone }) {
  switch (name) {
    case 'breathing': return <Breathing onDone={onDone} />;
    case 'grounding': return <Grounding onDone={onDone} />;
    case 'thought_record': return <ThoughtRecord onDone={onDone} />;
    case 'activity': return <Activity onDone={onDone} />;
    case 'mood_log': return <MoodLog onDone={onDone} />;
    case 'phq9': case 'gad7': return <Screening kind={name} onDone={onDone} />;
    default: return null;
  }
}
