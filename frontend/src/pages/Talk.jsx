import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AudioLines, Headphones, Keyboard, Mic, MicOff, NotebookPen, Play, SendHorizontal, Settings, ShieldCheck, Square, Volume2, VolumeX } from 'lucide-react';
import Waveline from '../ui/Waveline';
import Help from '../ui/Help';
import Dialog from '../ui/Dialog';
import Exercise, { MoodFace } from '../ui/Exercises';
import { AshaAvatar, Avatar, Card, Chip, PageHead, Panel, btn } from '../ui/kit';
import { Dots, clock } from '../ui/motion';
import { api } from '../lib/api';
import { Voice } from '../lib/voice';
import { LANGUAGES, TOOLS, VOICES, language, opening } from '../lib/content';
import { getState, newId, setSetting, update, useStore } from '../lib/store';
import { cn } from '../lib/cn';

const STATUS = {
  idle: 'Microphone off', listening: 'Listening, take your time', hearing: 'I can hear you', transcribing: 'Making out your words',
  thinking: 'Thinking about what you said', preparing: 'Finding the right tone', speaking: 'Asha is speaking',
};
const STATUS_TONE = { listening: 'bg-pale text-forest', hearing: 'bg-mid text-forest', speaking: 'bg-leaf text-white' };
const TRY = [
  { t: 'आजकल नींद नहीं आती', l: 'hi', name: 'Hindi' }, { t: 'Kaam ka pressure bahut zyada hai yaar', l: 'hi', name: 'Hinglish' },
  { t: 'I don’t know why I’m so irritable lately', l: 'en', name: 'English' }, { t: 'மனசு பாரமா இருக்கு', l: 'ta', name: 'Tamil' },
];
const LANGUAGE_NAME = { 'hi-Latn': 'Hinglish', hi: 'Hindi', ur: 'Urdu' };
const nameOf = (code) => LANGUAGE_NAME[code] || language(code)?.name || '';

function Consent() {
  const [adult, setAdult] = useState(false);
  const [hosted, setHosted] = useState(null);
  useEffect(() => { api.status().then((s) => setHosted(!s.private)).catch(() => {}); }, []);
  return (
    <div className="grid flex-1 gap-3 lg:grid-cols-[minmax(0,1fr)_400px]">
      <PageHead chip="Before you begin" title="Asha is an AI, not a person" lead="Her voice is computer generated. She can listen, help you think things through and guide simple exercises. She cannot diagnose you or advise on medicine.">
        <ul className="mt-8 grid max-w-[720px] gap-3 text-[14.5px] leading-relaxed">
          {[['She can be wrong', 'She can also miss signs that you are in danger. In an emergency, call a person. “Get help now” is always at the top.'],
            ['Your words leave this device', `Your words and voice go to the MindLens server to create replies. ${hosted === false ? 'This server keeps language processing in-house.' : 'The server may pass them to outside AI services on free plans, which may use them to improve their products. Leave out names, addresses and anything you would not want shared.'}`],
            ['Talks are saved only here', 'They stay in this browser. Anyone who uses it can open them, and you can delete them in settings.']]
            .map(([t, b]) => <li key={t} className="bg-frost rounded-[20px] p-5"><strong className="text-ink font-semibold">{t}</strong><p className="text-ink-2 mt-1">{b}</p></li>)}
        </ul>
      </PageHead>
      <Card className="flex flex-col justify-end gap-6 p-6 sm:p-8">
        <AshaAvatar size={72} className="live-ring mb-auto" />
        <label className="check"><input type="checkbox" checked={adult} onChange={(e) => setAdult(e.target.checked)} /> I am 18 or older, and I understand that Asha is an AI</label>
        <button className={btn('primary', 'lg')} disabled={!adult} onClick={() => update({ consent: Date.now() })}>Continue</button>
      </Card>
    </div>
  );
}

/** The screen before a talk: what to expect on the left, language and voice on the right. */
function Setup({ startLanguage, setStartLanguage, onSpeak, onType, problem }) {
  const { settings } = useStore();
  const [sampling, setSampling] = useState('');
  const sample = useRef(null);
  useEffect(() => () => sample.current?.pause(), []);
  const hear = (name) => {
    sample.current?.pause();
    if (sampling === name) { setSampling(''); return; }
    sample.current = new Audio(`/voice/sample-${name}.mp3`);
    sample.current.onended = () => setSampling('');
    sample.current.play().catch(() => setSampling(''));
    setSampling(name);
  };
  const begin = (action) => () => { sample.current?.pause(); action(); };
  return (
    <div className="grid flex-1 gap-3 lg:grid-cols-[minmax(0,1fr)_400px]">
      <PageHead chip="Talk by voice or text" icon={<Mic className="h-3.5 w-3.5" />} title={<>Press start. Say it in <span className="highlight">{language(startLanguage)?.name || 'English'}</span>, or any mix.</>}
        lead="Asha says hello first. Then just talk. She waits while you think, answers out loud in a voice that fits the moment, and stops when you ask her to.">
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <button onClick={begin(onSpeak)} className={btn('primary', 'lg')}><AudioLines className="h-4 w-4" aria-hidden="true" />Start talking</button>
          <button onClick={begin(onType)} className={btn('soft', 'lg')}><Keyboard className="h-4 w-4" aria-hidden="true" />Type instead</button>
          <span className="text-ink-3 flex items-center gap-1.5 text-[12.5px]"><Headphones className="h-3.5 w-3.5" aria-hidden="true" />Headphones help</span>
        </div>
        {problem && <p className="notice mt-5" role="alert">{problem}</p>}
        <div className="wash mt-10 rounded-[22px] p-5 sm:p-6">
          <h2 className="text-ink text-[14px] font-semibold">You could start with</h2>
          <ul className="mt-4 space-y-2.5">
            {TRY.map((x, i) => <li key={x.t} className={cn('flex items-center gap-2', i % 2 && 'flex-row-reverse')}><span lang={x.l} className={cn('max-w-[80%] rounded-[16px] px-3.5 py-2 text-[14px] leading-snug', i % 2 ? 'text-ink rounded-br-[6px] bg-white' : 'bg-leaf rounded-bl-[6px] text-white')}>{x.t}</span><span className="text-ink-3 shrink-0 text-[11.5px] font-medium">{x.name}</span></li>)}
          </ul>
        </div>
      </PageHead>

      <Card as="aside" className="flex flex-col p-5 sm:p-7">
        <h2 className="text-ink text-[18px] font-semibold tracking-[-0.015em]">Set up your talk</h2>
        <p className="text-ink-3 mt-1 text-[12.5px]">You can change these any time.</p>
        <label className="field mt-6">First language
          <select value={startLanguage} onChange={(e) => setStartLanguage(e.target.value)}>{LANGUAGES.map((l) => <option key={l.code} value={l.code}>{l.name}</option>)}</select>
          <span className="small">Only sets her hello. She follows whatever you speak.</span>
        </label>
        <div className="bg-frost mt-3 flex items-start gap-2.5 rounded-[18px] p-3"><AshaAvatar size={28} /><p dir="auto" lang={startLanguage} className="text-ink rounded-[14px] rounded-tl-[5px] bg-white px-3 py-2 text-[13.5px] leading-relaxed">{opening(startLanguage)}</p></div>
        <fieldset className="mt-6">
          <legend className="text-ink-2 mb-2 text-[13px] font-semibold">Her voice</legend>
          <div className="grid gap-2">
            {VOICES.map(([id, label]) => (
              <div key={id} className={cn('flex items-center rounded-[16px] border transition-colors', settings.voice === id ? 'border-leaf bg-ice' : 'border-line bg-white')}>
                <label className="flex min-h-12 flex-1 cursor-pointer items-center gap-3 pl-4 text-[13.5px] font-medium"><input type="radio" name="voice" checked={settings.voice === id} onChange={() => setSetting('voice', id)} />{label}</label>
                <button type="button" className="icon-button" onClick={() => hear(id)} aria-label={sampling === id ? 'Stop the sample' : `Hear the ${label.toLowerCase()} voice`}>{sampling === id ? <Square className="h-4 w-4" /> : <Play className="h-4 w-4" />}</button>
              </div>
            ))}
          </div>
        </fieldset>
        <Link to="/settings" className="text-leaf hover:text-leaf-deep mt-4 inline-flex min-h-10 items-center gap-1.5 text-[13px] font-semibold"><Settings className="h-3.5 w-3.5" aria-hidden="true" />More voice settings</Link>
        <ol className="wash mt-auto space-y-3 rounded-[18px] p-4 text-[12.5px]">
          {['Allow the microphone when your browser asks', 'Asha says hello. Answer however you like', 'To stop her, tap the line while she speaks', 'End the talk to get one thought to keep'].map((t, i) => <li key={t} className="text-ink-2 flex items-start gap-2.5 leading-snug"><span className="bg-leaf tnum flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10.5px] font-semibold text-white">{i + 1}</span>{t}</li>)}
        </ol>
      </Card>
    </div>
  );
}

const faceFor = (mood) => Math.max(1, Math.min(5, Math.round(mood * 2 + 3)));

function Conversation({ startLanguage, setStartLanguage }) {
  const { profile, settings } = useStore();
  const [started, setStarted] = useState(false);
  const [seconds, setSeconds] = useState(0);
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
  const scroller = useRef(null);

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
      const finished = await voice.current.speak(reply.lines?.length ? reply.lines : reply.spoken || reply.reply, reply.language).catch(() => true);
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

  useEffect(() => {
    const box = scroller.current;
    box?.scrollTo({ top: box.scrollHeight, behavior: 'smooth' });
  }, [messages, thinking, risk, problem]);

  useEffect(() => {
    if (!started || ended) return undefined;
    const timer = setInterval(() => setSeconds((n) => n + 1), 1000);
    return () => clearInterval(timer);
  }, [started, ended]);

  // The greeting is recorded, so it starts at once. Other voices speak it live.
  const greet = async () => {
    const first = now.current.messages[0];
    if (getState().settings.voice === 'vaidehi') {
      try { return await voice.current.playRecording(`opening-${startLanguage}`); } catch { /* no recording for this language */ }
    }
    return voice.current.speak(first.content, first.language).catch(() => true);
  };

  const toggleMic = async () => {
    setProblem('');
    if (voice.current.live) { voice.current.stop(); return; }
    try {
      if (!await voice.current.start()) return;
      setStarted(true);
      if (now.current.messages.length === 1 && readAloud) {
        if (!await greet()) return;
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
    if (readAloud && ['speaking', 'preparing'].includes(phase)) {
      if (voice.current.live) voice.current.interrupt();
      else { voice.current.cancelSpeech(); setPhase('idle'); }
    }
  };

  const interrupt = () => {
    if (!['speaking', 'preparing'].includes(phase)) return;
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
      <>
        <PageHead chip="Your talk" title={ended.loading ? 'Gathering your thoughts' : 'Thank you for talking today'} lead={ended.loading ? null : ended.ok ? ended.note.summary : ended.error}>
          {ended.loading && <p role="status" className="text-ink-2 mt-6 flex items-center gap-4"><Dots />Writing down what matters. This can take a minute.</p>}
          {ended.ok && <blockquote className="bg-leaf mt-8 max-w-[760px] rounded-[22px] px-6 py-6 text-white sm:px-8"><p className="text-[12.5px] font-semibold text-white/85">One thing to keep</p><p dir="auto" className="mt-2 text-[20px] leading-relaxed font-medium">{ended.note.takeaway}</p></blockquote>}
        </PageHead>
        {risk !== 'none' && <Help urgent={risk === 'active'} />}
        {!ended.loading && (
          <Card className="p-5 sm:p-8">
            <h2 className="text-ink text-[24px] font-medium tracking-[-0.025em]">How do you feel now?</h2>
            <div className="wash mt-5 max-w-[720px] rounded-[22px] p-4 sm:p-5">{ended.mood ? <p role="status">Mood saved.</p> : <Exercise name="mood_log" onDone={() => setEnded({ ...ended, mood: true })} />}</div>
            <p className="mt-6"><Link className={btn('outline')} to="/journey">Go to your journey</Link></p>
          </Card>
        )}
      </>
    );
  }

  if (!started) {
    return <Setup startLanguage={startLanguage} setStartLanguage={setStartLanguage} onSpeak={toggleMic} onType={() => setStarted(true)} problem={problem} />;
  }

  const status = thinking ? 'thinking' : phase;
  const live = phase !== 'idle' || Boolean(voice.current?.live);
  const speaking = ['speaking', 'preparing'].includes(phase);
  const mood = messages.findLast((m) => m.mood != null)?.mood;
  return (
    <>
      <Card className="flex flex-wrap items-center gap-x-5 gap-y-3 px-4 py-3.5 sm:px-6">
        <div className="flex items-center gap-3">
          <AshaAvatar size={44} className={cn(live && 'live-ring')} />
          <div>
            <h1 className="text-ink text-[14.5px] font-semibold">Asha, your AI companion</h1>
            <p className="mt-1 flex items-center gap-2">
              <span role="status" className={cn('inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11.5px] leading-none font-semibold', STATUS_TONE[status] || 'bg-ice text-ink-2')}>{live && <span className="live-dot h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />}{STATUS[status]}</span>
              <span className="text-ink-2 tnum font-mono text-[12.5px]">{clock(seconds)}</span>
            </p>
          </div>
        </div>
        <button type="button" disabled={!speaking} onClick={interrupt} className="order-last min-w-[200px] flex-1 basis-full enabled:cursor-pointer md:order-none md:basis-0" aria-label="Stop Asha speaking"><Waveline getLevel={() => voice.current?.level ?? 0} phase={status} /></button>
        <div className="ml-auto flex items-center gap-2">
          {speaking && <button onClick={interrupt} className={btn('soft')}><Square className="h-3.5 w-3.5" aria-hidden="true" />Stop</button>}
          <button className="icon-button" onClick={toggleSound} aria-pressed={readAloud} aria-label="Read replies aloud">{readAloud ? <Volume2 className="h-5 w-5" /> : <VolumeX className="h-5 w-5" />}</button>
          {messages.length > 1 && <button className={btn('outline')} disabled={thinking} onClick={finish}>End talk</button>}
        </div>
      </Card>

      <div className="grid flex-1 gap-3 lg:grid-cols-[minmax(0,1fr)_360px]">
        <Card className="flex min-h-[540px] flex-col p-3 sm:p-4">
          <Panel className="flex min-h-0 flex-1 flex-col p-3 sm:p-4">
            <div ref={scroller} className="thin-scroll h-[min(56vh,620px)] flex-auto space-y-4 overflow-y-auto pr-1 pb-2" aria-live="polite">
              {messages.map((m, i) => {
                const hers = m.role !== 'user';
                return (
                  <div key={i} className={cn('rise-in flex items-start gap-2.5', !hers && 'flex-row-reverse')}>
                    {hers ? <AshaAvatar size={30} className="mt-5" /> : <Avatar name={profile.name || 'You'} size={30} className="mt-5" />}
                    <div className={cn('flex min-w-0 flex-1 flex-col', hers ? 'items-start' : 'items-end')}>
                      <p className={cn('mb-1 flex items-baseline gap-2 px-1', !hers && 'flex-row-reverse')}><span className="text-ink text-[12px] font-semibold">{hers ? 'Asha' : 'You'}</span>{nameOf(m.language) && <span className="text-ink-3 text-[11px]">{nameOf(m.language)}</span>}</p>
                      <p dir="auto" lang={m.language || undefined} className={cn('max-w-[min(560px,94%)] rounded-[18px] px-4 py-2.5 text-[15px] leading-[1.7] wrap-anywhere whitespace-pre-wrap', hers ? 'text-ink rounded-tl-[6px] bg-white' : 'bg-leaf rounded-tr-[6px] text-white')}>{m.content}</p>
                      {TOOLS[m.action] && <button className={cn(btn('soft', 'sm'), 'mt-2')} onClick={() => openExercise(m.action)}>{TOOLS[m.action].title}</button>}
                    </div>
                  </div>
                );
              })}
              {thinking && <div className="flex items-center gap-2.5"><AshaAvatar size={30} /><Dots className="rounded-[18px] rounded-tl-[6px] bg-white px-4 py-4" /></div>}
              {risk !== 'none' && <Help urgent={risk === 'active'} />}
              {problem && <p className="notice" role="alert">{problem}</p>}
            </div>
            <form className="mt-3 flex items-end gap-1.5 rounded-[28px] bg-white p-1.5 shadow-[0_6px_18px_-12px_rgb(13_59_48/0.4)]" onSubmit={(e) => { e.preventDefault(); if (draft.trim() && !thinking) { send(draft); setDraft(''); } }}>
              <button type="button" onClick={toggleMic} disabled={thinking && !live} aria-label={live ? 'Turn microphone off' : 'Talk with your voice'} className={cn('flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors disabled:opacity-40', live ? 'bg-pale text-forest' : 'bg-leaf text-white')}>{live ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}</button>
              <textarea rows={1} value={draft} dir="auto" aria-label="Your message" placeholder="Or type here" onChange={(e) => setDraft(e.target.value)}
                className="text-ink placeholder:text-ink-3 field-sizing-content max-h-40 min-h-11 min-w-0 flex-1 resize-none bg-transparent px-2 py-2.5 text-[15px] leading-normal outline-none"
                onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); e.currentTarget.form.requestSubmit(); } }} />
              <button disabled={!draft.trim() || thinking} aria-label="Send message" className={cn(btn('primary'), 'w-11 shrink-0 px-0')}><SendHorizontal className="h-4 w-4" /></button>
            </form>
          </Panel>
        </Card>

        <Card as="aside" className="flex flex-col gap-6 p-5 sm:p-6">
          <div>
            <Chip icon={<NotebookPen className="h-3.5 w-3.5" />}>This talk</Chip>
            <div className="wash mt-4 flex items-center gap-4 rounded-[20px] p-5">
              <MoodFace value={mood == null ? 3 : faceFor(mood)} className={cn('h-12 w-12 shrink-0', mood == null ? 'text-mid' : 'text-leaf')} />
              <div><p className="label">How your words sound</p><p className="text-ink mt-1 text-[17px] font-semibold">{mood == null ? 'Just getting started' : ['Very heavy', 'Heavy', 'In between', 'Lighter', 'Bright'][faceFor(mood) - 1]}</p><p className="text-ink-3 mt-0.5 text-[12px]">An AI’s guess. You know better.</p></div>
            </div>
          </div>
          <div>
            <h2 className="text-ink text-[14px] font-semibold">If you want a pause</h2>
            <ul className="mt-2">{['breathing', 'grounding', 'thought_record'].map((name) => <li key={name} className="border-line-2 border-b last:border-b-0"><button className="text-ink-2 hover:text-leaf flex min-h-12 w-full cursor-pointer items-center justify-between gap-3 text-left text-[14px] transition-colors" onClick={() => openExercise(name)}>{TOOLS[name].title}<Play className="h-3.5 w-3.5" aria-hidden="true" /></button></li>)}</ul>
          </div>
          <div className="bg-frost mt-auto rounded-[18px] p-4 text-[12.5px] leading-relaxed">
            <p className="text-ink flex items-center gap-2 font-semibold"><ShieldCheck className="text-leaf h-4 w-4" aria-hidden="true" />Asha is not for emergencies</p>
            <p className="text-ink-2 mt-1.5">If you might be in danger, use “Get help now” at the top. This talk is saved in this browser only.</p>
            <p className="text-ink-2 mt-1.5">{settings.listen === 'auto' && settings.recogniser === 'server' ? 'Your language is worked out as you speak.' : 'Your listening language is set.'} <Link className="text-link" to="/settings">Change</Link></p>
          </div>
        </Card>
      </div>
      {exercise && <Dialog title={TOOLS[exercise].title} onClose={() => setExercise(null)}><Exercise name={exercise} onDone={() => setExercise(null)} /></Dialog>}
    </>
  );
}

export default function Talk() {
  const { consent } = useStore();
  const [params, setParams] = useSearchParams();
  const startLanguage = language(params.get('lang')) ? params.get('lang') : 'en';
  return consent
    ? <Conversation key={startLanguage} startLanguage={startLanguage} setStartLanguage={(lang) => setParams({ lang }, { replace: true })} />
    : <Consent />;
}
