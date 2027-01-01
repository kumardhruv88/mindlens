import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Mic, MicOff, Send, Volume2, VolumeX } from 'lucide-react';
import Water from '../ui/Water';
import Help from '../ui/Help';
import Dialog from '../ui/Dialog';
import Exercise from '../ui/Exercises';
import { api } from '../lib/api';
import { Voice } from '../lib/voice';
import { TOOLS, opening } from '../lib/content';
import { getState, newId, update, useStore } from '../lib/store';

const STATUS = {
  idle: 'Tap the microphone, or type below',
  listening: 'Listening. Take your time',
  hearing: 'I can hear you',
  transcribing: 'Making out your words',
  thinking: 'Thinking about what you said',
  speaking: 'Asha is speaking. Tap the water to interrupt',
};

function Consent() {
  const [adult, setAdult] = useState(false);
  const [hosted, setHosted] = useState(null);
  useEffect(() => { api.status().then((s) => setHosted(!s.private)).catch(() => {}); }, []);
  return (
    <div className="page narrow stack">
      <h1>Before you meet Asha</h1>
      <p className="lead">Asha is an AI, not a person and not a therapist.</p>
      <ul className="plain">
        <li>Asha can listen, help you think things through and guide simple exercises. Asha cannot diagnose you or advise on medicine.</li>
        <li>Asha can be wrong, and can miss signs that you are in danger. In an emergency, call a person. The red button is always at the top.</li>
        <li>Your words and voice are sent to the MindLens server to create replies. {hosted === false
          ? 'This server keeps language processing in-house.'
          : 'The server may pass them to outside AI services on free plans, which may use them to improve their products. Leave out names, addresses and anything you would not want shared.'}</li>
        <li>Your conversations are saved in this browser only. Anyone who uses this browser can open them. You can delete them in settings.</li>
      </ul>
      <label className="check"><input type="checkbox" checked={adult} onChange={(e) => setAdult(e.target.checked)} /> I am 18 or older, and I understand that Asha is an AI</label>
      <div><button className="button button-large" disabled={!adult} onClick={() => update({ consent: Date.now() })}>Continue</button></div>
    </div>
  );
}

function Conversation({ startLanguage }) {
  const { settings } = useStore();
  const [messages, setMessages] = useState(() => [{ role: 'assistant', content: opening(startLanguage), language: startLanguage }]);
  const [phase, setPhase] = useState('idle');
  const [thinking, setThinking] = useState(false);
  const [draft, setDraft] = useState('');
  const [problem, setProblem] = useState('');
  const [risk, setRisk] = useState('none'); // highest level reached in this talk
  const [crisisShown, setCrisisShown] = useState(false);
  const [exercise, setExercise] = useState(null);
  const [ended, setEnded] = useState(null);
  const [readAloud, setReadAloud] = useState(true);

  const voice = useRef(null);
  const session = useRef({ id: newId(), at: Date.now() });
  // The voice engine calls back outside React's render cycle, so it reads current values from here.
  const now = useRef({});
  now.current = { messages, crisisShown, readAloud, thinking, language: messages.at(-1).language || startLanguage };
  const end = useRef(null);

  const save = useCallback((list, extra = {}) => {
    const entry = { ...session.current, messages: list, ...extra };
    update((s) => {
      const existing = s.sessions.find((x) => x.id === entry.id);
      return { sessions: [{ ...existing, ...entry }, ...s.sessions.filter((x) => x.id !== entry.id)] };
    });
  }, []);

  const send = useCallback(async (text, heardLanguage = '') => {
    const content = text.trim();
    if (!content || now.current.thinking) return;
    now.current.thinking = true;
    voice.current.cancelSpeech();
    voice.current.cancelCapture();
    setProblem('');
    setThinking(true);
    const before = now.current.messages;
    const mine = { role: 'user', content, at: Date.now(), language: heardLanguage };
    setMessages([...before, mine]);
    let reply;
    try {
      const { profile, settings: s } = getState();
      reply = await api.chat({
        message: content,
        history: before.map(({ role, content: c }) => ({ role, content: c })),
        profile: { name: profile.name, memory: s.remember ? profile.memory : [] },
        language: heardLanguage || now.current.language,
        region: s.region,
        crisis_shown: now.current.crisisShown,
      });
    } catch {
      setMessages(before);
      setDraft(content);
      setProblem('Asha could not be reached. Your message is back in the box. The server may be waking up, so try again in half a minute.');
      setThinking(false);
      now.current.thinking = false;
      if (voice.current.live) voice.current.stop();
      return;
    }
    const list = [...before,
      { ...mine, mood: reply.mood, risk: reply.risk, english: reply.english },
      { role: 'assistant', content: reply.reply, spoken: reply.spoken, language: reply.language, action: reply.action, degraded: reply.degraded, at: Date.now() }];
    setMessages(list);
    save(list);
    if (reply.risk !== 'none') setRisk((r) => (r === 'active' ? r : reply.risk));
    // Only an actual crisis reply counts, so a hint earlier on never suppresses it later.
    if (reply.risk === 'active' || reply.provider === 'safety-protocol') setCrisisShown(true);
    if (getState().settings.remember && reply.memory.length) {
      update((s) => ({ profile: { ...s.profile, memory: [...new Set([...s.profile.memory, ...reply.memory])].slice(-20) } }));
    }
    setThinking(false);
    now.current.thinking = false;

    if (now.current.readAloud) {
      const finished = await voice.current.speak(reply.spoken || reply.reply, reply.language).catch(() => true);
      if (!finished) return;
    }
    if (voice.current.live) voice.current.listen();
    else voice.current.setPhase('idle');
  }, [save]);

  useEffect(() => {
    const engine = new Voice({
      onPhase: setPhase,
      onUtterance: (text, code) => send(text, code),
      onError: setProblem,
      getSettings: () => getState().settings,
      getLanguage: () => now.current.language,
    });
    voice.current = engine;
    return () => engine.dispose();
  }, [send]);

  useEffect(() => { end.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, [messages, thinking, risk]);

  const toggleMic = async () => {
    setProblem('');
    if (voice.current.live) { voice.current.stop(); return; }
    try {
      if (!await voice.current.start()) return;
      if (now.current.messages.length === 1 && readAloud) {
        const first = now.current.messages[0];
        if (!await voice.current.speak(first.content, first.language).catch(() => true)) return;
      }
      if (!now.current.thinking) voice.current.listen();
    } catch (error) {
      voice.current.stop();
      setProblem(error.name === 'NotAllowedError'
        ? 'The microphone is blocked. Allow it in your browser’s site settings, or type below.'
        : 'No microphone could be opened. Check that one is connected, or type below.');
    }
  };

  const toggleSound = () => {
    setReadAloud(!readAloud);
    if (readAloud && phase === 'speaking') {
      if (voice.current.live) voice.current.interrupt();
      else { voice.current.cancelSpeech(); setPhase('idle'); }
    }
  };

  const interrupt = () => {
    if (phase !== 'speaking') return;
    if (voice.current.live) voice.current.interrupt();
    else { voice.current.cancelSpeech(); voice.current.setPhase('idle'); }
  };

  const finish = async () => {
    voice.current.stop();
    setEnded({ loading: true });
    const result = await api.summarise(messages.map(({ role, content }) => ({ role, content })))
      .catch(() => ({ ok: false, error: 'The note could not be written because the server did not answer. Your conversation is still saved.' }));
    save(messages, { ended: Date.now(), note: result.ok ? result.note : null });
    setEnded(result);
  };

  const openExercise = (name) => {
    voice.current.stop();
    setExercise(name);
  };

  if (ended) {
    return (
      <div className="page narrow stack">
        <h1>{ended.loading ? 'Gathering your thoughts' : 'Thank you for talking today'}</h1>
        {ended.loading && <p role="status">Writing down what matters from this talk. This can take a minute.</p>}
        {ended.ok && <>
          <blockquote>{ended.note.takeaway}</blockquote>
          <p>{ended.note.summary}</p>
        </>}
        {ended.error && <p>{ended.error}</p>}
        {risk !== 'none' && <Help urgent={risk === 'active'} />}
        {!ended.loading && <>
          <h2>How do you feel now?</h2>
          <Exercise name="mood_log" onDone={() => setEnded({ ...ended, mood: true })} />
          {ended.mood && <p role="status">Mood saved.</p>}
          <p><Link to="/journey">Go to your journey</Link></p>
        </>}
      </div>
    );
  }

  const status = thinking ? 'thinking' : phase;
  const live = phase !== 'idle' || Boolean(voice.current?.live);
  return (
    <div className="talk">
      <div className="talk-water" onClick={interrupt}>
        <Water getLevel={() => voice.current?.level ?? 0} phase={status} />
        <p className="talk-status" role="status">{STATUS[status]}</p>
        <div className="talk-tools">
          <button className="icon-button" onClick={(e) => { e.stopPropagation(); toggleSound(); }} aria-pressed={readAloud} aria-label="Read replies aloud">
            {readAloud ? <Volume2 size={20} /> : <VolumeX size={20} />}
          </button>
          {messages.length > 1 && <button className="button button-light button-small" disabled={thinking} onClick={(e) => { e.stopPropagation(); finish(); }}>End talk</button>}
        </div>
      </div>

      <div className="thread" aria-live="polite">
        {messages.map((m, i) => (
          <div key={i} className={m.role === 'user' ? 'mine' : 'hers'} dir="auto">
            <p>{m.content}</p>
            {TOOLS[m.action] && <button className="button button-quiet button-small" onClick={() => openExercise(m.action)}>{TOOLS[m.action].title}</button>}
          </div>
        ))}
        {thinking && <p className="hers waiting" aria-label="Asha is thinking"><span /><span /><span /></p>}
        {risk !== 'none' && <Help urgent={risk === 'active'} />}
        {problem && <p className="notice" role="alert">{problem}</p>}
        <div ref={end} />
      </div>

      <form className="composer" onSubmit={(e) => { e.preventDefault(); if (draft.trim() && !thinking) { send(draft); setDraft(''); } }}>
        <button type="button" className={`mic ${live ? 'mic-on' : ''}`} onClick={toggleMic} disabled={thinking && !live} aria-label={live ? 'Turn microphone off' : 'Talk with your voice'}>
          {live ? <MicOff size={24} /> : <Mic size={24} />}
        </button>
        <textarea rows={1} value={draft} dir="auto" aria-label="Your message" placeholder="Or type here"
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); e.currentTarget.form.requestSubmit(); } }} />
        <button className="icon-button" disabled={!draft.trim() || thinking} aria-label="Send message"><Send size={20} /></button>
      </form>
      <p className="small composer-note">
        {settings.listen === 'auto' && settings.recogniser === 'server' ? 'Asha works out your language as you speak.' : 'Your listening language is set.'} <Link to="/settings">Change voice settings</Link>
      </p>

      {exercise && <Dialog title={TOOLS[exercise].title} onClose={() => setExercise(null)}><Exercise name={exercise} onDone={() => setExercise(null)} /></Dialog>}
    </div>
  );
}

export default function Talk() {
  const { consent } = useStore();
  const [params] = useSearchParams();
  const startLanguage = params.get('lang') || 'en';
  return consent ? <Conversation key={startLanguage} startLanguage={startLanguage} /> : <Consent />;
}
