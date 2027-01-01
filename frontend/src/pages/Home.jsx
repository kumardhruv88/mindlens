import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, AudioLines, Check, ClipboardCheck, Ear, Footprints, HeartHandshake, Hand, Languages, Lock, MessageCircleHeart, NotebookPen, ShieldCheck, Stethoscope, Users, Wind } from 'lucide-react';
import { Header } from '../ui/Shell';
import { AshaAvatar, Avatar, Card, Chip, btn } from '../ui/kit';
import { Bars, ChatLoop, CountUp, NoteDemo, Parallax, Reveal, Story, Words } from '../ui/motion';
import { MoodLog } from '../ui/Exercises';
import HeroCall from '../home/HeroCall';
import Splash from '../home/Splash';
import { LanguageVisual, Orbit, TakeawayVisual, TalkVisual, WeekVisual } from '../home/visuals';
import { LANGUAGES, TOOLS } from '../lib/content';
import { formatDate, useStore } from '../lib/store';
import { cn } from '../lib/cn';

const HEADLINE = ['Say', 'how', 'you', 'feel,', 'in'];
const H2 = 'text-ink text-[32px] leading-[1.1] font-medium tracking-[-0.03em] sm:text-[40px]';
const PAD = 'px-5 py-12 sm:px-10 sm:py-16';

/** The highlighted word moves through the languages Asha speaks. */
function LanguageWord() {
  const [i, setI] = useState(1);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const timer = setInterval(() => setI((n) => (n + 1) % LANGUAGES.length), 2600);
    return () => clearInterval(timer);
  }, []);
  return <><span className="sr-only">your own language</span><span aria-hidden="true" className="highlight highlight-in inline-block leading-[1.25]" style={{ '--d': '0.95s' }}><span key={i} className="rise-in inline-block">{LANGUAGES[i].name}</span></span></>;
}

const LANGUAGE_CHAT = [
  { text: 'आज दिन कैसा रहा?', side: 'left', tone: 'leaf', tag: 'Hindi' },
  { text: 'Theek tha, bas thak gayi hoon', side: 'right', tone: 'white', tag: 'Hinglish' },
  { text: 'Kis baat ne sabse zyada thakaya?', side: 'left', tone: 'leaf', tag: 'Hinglish' },
  { text: 'வேலை அதிகம்', side: 'right', tone: 'pale', tag: 'Tamil' },
];
const TONE_CHAT = [
  { text: 'I got the job!', side: 'right', tone: 'leaf' },
  { text: 'Oh, you did it! How did they tell you?', side: 'left', tone: 'white', tag: 'hopeful' },
  { text: 'I wish my dad could see it', side: 'right', tone: 'leaf' },
  { text: 'Yeah. Good news with someone missing.', side: 'left', tone: 'white', tag: 'gentle' },
];
const NOTE_QUOTE = '“I haven’t slept properly since the exam results came out.”';
const NOTE_FIELDS = [['Reported', 'Poor sleep'], ['Since', 'Exam results'], ['To explore', 'What the result means']];

const FeatureCard = ({ title, body, delay, children }) => (
  <Reveal from="rise" delay={delay} className="wash flex min-h-[380px] flex-col rounded-[22px] p-5">
    <h3 className="text-ink text-[18px] leading-[1.2] font-semibold tracking-[-0.015em]">{title}</h3>
    <p className="text-ink-2 mt-2 text-[13px] leading-relaxed">{body}</p>
    <div className="mt-auto pt-6">{children}</div>
  </Reveal>
);

const MARQUEE = [[Languages, 'Your language'], [Ear, 'Listens first'], [AudioLines, 'Expressive voice'], [Wind, 'Breathing'], [ClipboardCheck, 'PHQ-9 and GAD-7'], [ShieldCheck, 'Safety plan'], [NotebookPen, 'Clinician notes'], [Lock, 'Saved on your device']];
function Marquee() {
  const row = (hidden) => (
    <ul className="flex shrink-0 items-center gap-10 pr-10" aria-hidden={hidden || undefined}>
      {MARQUEE.map(([Icon, label], i) => <li key={label} className="text-ink flex items-center gap-2.5 text-[14px] font-medium whitespace-nowrap"><span className={cn('flex h-9 w-9 items-center justify-center rounded-full', i % 2 ? 'bg-mid text-forest' : 'bg-ice text-leaf')}><Icon className="h-4 w-4" aria-hidden="true" /></span>{label}</li>)}
    </ul>
  );
  return <div className="relative overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_8%,#000_92%,transparent)]"><div className="marquee flex w-max">{row(false)}{row(true)}</div></div>;
}

const BUBBLE = { leaf: 'bg-leaf text-white', pale: 'bg-pale text-forest', white: 'text-ink border-line border bg-white' };
const Floating = ({ i, className, name, tone, right, speed, children }) => (
  <div className={cn('absolute hidden xl:block', className)} aria-hidden="true">
    <Parallax speed={speed}><div className="drift" style={{ animationDelay: `${-i * 1.5}s` }}>
      <div className={cn('seq flex items-center gap-2', right && 'flex-row-reverse')} style={{ '--i': i }}>
        <Avatar name={name} size={36} className="ring-4 ring-white" /><span className={cn('rounded-full px-3.5 py-2 text-[13px] font-medium shadow-[0_12px_24px_-16px_rgb(13_59_48/0.6)]', BUBBLE[tone])}>{children}</span>
      </div>
    </div></Parallax>
  </div>
);

const STEPS = [
  { title: 'You just talk', body: 'Press one button and speak, or type. Asha waits while you think, and you can stop her at any moment.', stage: 'wash', visual: <TalkVisual /> },
  { title: 'She follows your language', body: 'Move between languages mid-thought. She answers the same way, and picks a tone for every sentence.', stage: 'bg-[#d5eee2]', visual: <LanguageVisual big /> },
  { title: 'One thing to keep', body: 'When you finish, you get one thought worth keeping and one small step, if you want it.', stage: 'bg-ice', visual: <div className="flex h-full items-center justify-center"><div className="w-[380px] scale-[1.25]"><TakeawayVisual /></div></div> },
  { title: 'Your clinician sees the week', body: 'Moods, check-ins and a draft note they can correct. You decide whether to show them.', stage: 'bg-mid', visual: <div className="relative h-full"><div className="absolute top-1/2 left-[12%] w-[620px] origin-left -translate-y-1/2 scale-[1.42]"><WeekVisual /></div></div> },
];
const SMALL_VISUALS = [null, <LanguageVisual key="l" />, <TakeawayVisual key="t" />, <WeekVisual key="w" />];

const QUICK = [['breathing', Wind], ['grounding', Hand], ['thought_record', NotebookPen], ['activity', Footprints]];
const WORKS = ['Spoken and typed talks, in 11 languages', 'A different tone of voice for each sentence', 'Fixed crisis wording, checked before any AI replies', 'Breathing, grounding, thought and activity tools', 'PHQ-9 and GAD-7 check-ins with trends', 'Draft notes and transcript review for clinicians'];
const LIMITS = [
  [MessageCircleHeart, 'Asha is not a person', 'She is an AI, and her voice is computer generated.'], [Stethoscope, 'Not a medical device', 'She cannot diagnose you or advise on medicine.'],
  [ShieldCheck, 'Safety checks can miss', 'They look for known phrases, so some danger gets through.'], [Ear, 'Some languages are weaker', 'Urdu uses your device’s voice, and noisy rooms are hard.'],
];

export default function Home() {
  const { profile, sessions, activities } = useStore();
  const [saved, setSaved] = useState(false);
  const last = sessions.find((s) => s.note?.takeaway);
  const next = activities.find((a) => !a.done);

  return (
    <>
      <Splash />
      <Card as="div">
        <Header bare />
        <div className="grid gap-4 px-2.5 pb-2.5 sm:px-4 sm:pb-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)] lg:gap-8">
          <div className="flex flex-col px-2.5 pt-8 pb-6 sm:px-4 lg:pt-16 lg:pb-8 lg:pl-8">
            <div className="fade-in-up"><Chip icon={<Languages className="h-3.5 w-3.5" />}>Hindi, Hinglish, English and 8 more</Chip></div>
            <p className="text-ink fade-in-up mt-6 text-[15px]" style={{ '--d': '80ms' }}>{profile.name ? `Good to see you, ${profile.name}` : 'Meet Asha, an AI companion who listens'}</p>
            <h1 className="text-ink mt-3 text-[42px] leading-[1.06] font-medium tracking-[-0.035em] sm:text-[58px] lg:text-[64px]">
              {HEADLINE.map((w, i) => <span key={w}><span className="word-in" style={{ '--w': i }}>{w}</span>{' '}</span>)}
              <span className="word-in" style={{ '--w': HEADLINE.length }}><LanguageWord /></span>
            </h1>
            <p className="text-ink-2 fade-in-up mt-6 max-w-[50ch] text-[16px] leading-[1.65]" style={{ '--d': '700ms' }}>
              Talk out loud and Asha talks back, in the language you think in. She listens before she suggests anything, softens her voice when things are heavy, and tells you when a person would help more than she can.
            </p>
            <div className="fade-in-up mt-9 flex flex-wrap items-center gap-3" style={{ '--d': '850ms' }}>
              <Link to="/talk" className={btn('primary', 'lg')}><AudioLines className="h-4 w-4" aria-hidden="true" />Talk to Asha</Link>
              <Link to="/about" className={btn('soft', 'lg')}>How it works</Link>
            </div>
            <div className="text-ink-2 mt-3 ml-20 hidden items-start gap-1 sm:flex" aria-hidden="true">
              <svg width="38" height="30" viewBox="0 0 38 30" fill="none" className="mt-0.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"><path d="M36 26C24 27 10 22 6 6" className="draw-in" style={{ '--d': '1.35s' }} /><path d="M2.5 10 6 4.5l4.5 4" className="draw-in" style={{ '--d': '1.85s' }} /></svg>
              <span className="font-hand fade-in-up mt-3 -rotate-3 text-[20px] leading-none" style={{ '--d': '1.6s' }}>take your time, she waits</span>
            </div>
            <div className="fade-in-up mt-auto pt-12" style={{ '--d': '1.1s' }}>
              <p className="label">Built on open models</p>
              <ul className="text-ink-3 mt-3 flex flex-wrap items-center gap-x-8 gap-y-2 text-[15px] font-semibold tracking-[-0.01em]">{['Maya 2', 'Whisper', 'GPT-OSS', 'Gemma'].map((n) => <li key={n}>{n}</li>)}</ul>
            </div>
          </div>
          <HeroCall className="min-h-[560px] lg:min-h-[660px]" />
        </div>
      </Card>

      <div className="grid gap-3 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
        <Card className="p-5 sm:p-8">
          <h2 className="text-ink text-[24px] font-medium tracking-[-0.025em]">How is today?</h2>
          <div className="wash mt-5 rounded-[22px] p-4 sm:p-5">{saved ? <p role="status">Saved. <Link className="text-link" to="/journey">See your moods over time</Link></p> : <MoodLog onDone={() => setSaved(true)} />}</div>
        </Card>
        <Card className="flex flex-col p-5 sm:p-8">
          <h2 className="text-ink text-[24px] font-medium tracking-[-0.025em]">Pick up where you left off</h2>
          <div className="stack mt-5 mb-6 text-[15px] leading-relaxed">
            {last && <blockquote className="quote">{last.note.takeaway}<footer>From your talk on {formatDate(last.at)}</footer></blockquote>}
            {next && <p>Your small thing for today: <strong>{next.text}</strong>. <Link className="text-link" to="/journey">Tick it off</Link></p>}
            {!last && !next && <p className="text-ink-2">After your first talk, one thing worth remembering will wait for you here.</p>}
          </div>
          <div className="mt-auto flex flex-wrap gap-2"><Link className={btn('outline', 'sm')} to="/checkin">Check your mood or worry</Link><Link className={btn('outline', 'sm')} to="/safety">Write a safety plan</Link></div>
        </Card>
      </div>

      <Card className={cn('overflow-hidden', PAD)}>
        <div className="grid gap-6 lg:grid-cols-2 lg:items-end">
          <Reveal as="h2" from="words" className={cn(H2, 'max-w-[16ch]')}><Words text="Understands you while you talk" /></Reveal>
          <Reveal as="p" delay={200} className="text-ink-2 max-w-[52ch] text-[14.5px] leading-relaxed lg:justify-self-end">No forms to fill in first and no menu to work through. Asha hears the language, the feeling and the risk in what you say, then answers in a voice that fits.</Reveal>
        </div>
        <div className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <FeatureCard delay={0} title="Speaks the way you speak" body="Hindi, Hinglish, Tamil, Bengali and more. Switch whenever you like."><ChatLoop lines={LANGUAGE_CHAT} /></FeatureCard>
          <FeatureCard delay={120} title="Her tone follows yours" body="Warm, gentle, calm or hopeful, chosen sentence by sentence."><ChatLoop lines={TONE_CHAT} /><Bars className="mt-3 h-6" /></FeatureCard>
          <FeatureCard delay={240} title="Drafts the note" body="A clinician gets a draft in the person’s own words, ready to correct."><NoteDemo quote={NOTE_QUOTE} fields={NOTE_FIELDS} /></FeatureCard>
          <FeatureCard delay={360} title="Safety comes first" body="Crisis rules run before any AI model sees the message.">
            <div className="rounded-[12px] bg-white p-3.5">
              <div className="flex items-center gap-2"><AshaAvatar size={26} /><p className="text-ink text-[12.5px] font-semibold">When someone is in danger</p></div>
              <ul className="mt-3 space-y-2 text-[12px]">{['Fixed, steady wording', 'A real helpline number', 'Asks who can be with you', 'Opens your safety plan'].map((t, i) => <li key={t} className="seq text-ink-2 flex items-center gap-2" style={{ '--i': i }}><span className="bg-leaf flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-white"><Check className="h-2.5 w-2.5" strokeWidth={3.5} aria-hidden="true" /></span>{t}</li>)}</ul>
            </div>
          </FeatureCard>
        </div>
      </Card>

      <Card className="relative overflow-hidden pt-5 pb-14 sm:pb-20">
        <Marquee />
        <Reveal className="relative px-5 pt-12 sm:px-10 sm:pt-20">
          <Floating i={0} speed={0.16} className="top-12 left-[5%]" name="Rohit S" tone="pale">Neend nahi aati aajkal</Floating>
          <Floating i={1} speed={-0.1} className="top-20 right-[6%]" name="Anita K" tone="leaf" right>I just feel numb</Floating>
          <Floating i={2} speed={-0.14} className="bottom-[2%] left-[4%]" name="Mani P" tone="white">மனசு பாரமா இருக்கு</Floating>
          <Floating i={3} speed={0.12} className="right-[5%] bottom-[6%]" name="Neha V" tone="pale" right>किसी से कह नहीं पाती</Floating>
          <div className="relative mx-auto max-w-[680px] pb-4 text-center">
            <Chip icon={<Users className="h-3.5 w-3.5" />}>What people carry</Chip>
            <Reveal as="h2" from="words" delay={150} className={cn(H2, 'mt-5')}><Words text="Some things are only sayable in the language you grew up with" /></Reveal>
          </div>
        </Reveal>
        <nav className="mx-auto mt-10 flex max-w-[920px] flex-wrap justify-center gap-2 px-5" aria-label="Start in your language">
          {LANGUAGES.map((l) => <Link key={l.code} to={`/talk?lang=${l.code}`} lang={l.code} dir={l.rtl ? 'rtl' : undefined} className="border-line text-ink hover:border-leaf hover:text-leaf inline-flex min-h-11 items-center rounded-full border bg-white px-4 text-[14px] font-medium transition-colors">{l.name}</Link>)}
        </nav>
        <Reveal delay={150} className="mx-auto mt-10 max-w-[920px] px-5 sm:px-10 xl:px-0">
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[['Languages', LANGUAGES.length, 'And any mix of them'], ['Guided tools', 4, 'A few minutes each'], ['Questionnaires', 2, 'PHQ-9 and GAD-7'], ['Cost to you', 0, 'Free to use', '₹']].map(([k, n, note, prefix]) => (
              <div key={k} className="wash-soft rounded-[20px] px-5 py-5"><dt className="label">{k}</dt><dd className="text-ink tnum mt-2 text-[34px] leading-none font-medium tracking-[-0.03em]"><CountUp value={n} prefix={prefix} /></dd><dd className="text-ink-3 mt-2 text-[12px] leading-snug">{note}</dd></div>
            ))}
          </dl>
        </Reveal>
      </Card>

      <Story className="hidden lg:block" chip={<Chip>How it works</Chip>} intro="From a first sentence to something you can use" steps={STEPS} />
      <Card className={cn('lg:hidden', PAD)}>
        <Chip>How it works</Chip><h2 className={cn(H2, 'mt-5')}>From a first sentence to something you can use</h2>
        <div className="mt-8 grid gap-3">
          {STEPS.map((s, i) => (
            <Reveal key={s.title} className="wash-soft rounded-[22px] p-3">
              <div className="px-2 pt-2 pb-4"><h3 className="text-ink text-[20px] font-semibold tracking-[-0.015em]">{s.title}</h3><p className="text-ink-2 mt-1.5 text-[13.5px] leading-relaxed">{s.body}</p></div>
              {SMALL_VISUALS[i] && <div className="wash flex min-h-[260px] items-center justify-center overflow-hidden rounded-[18px] p-4" aria-hidden="true">{SMALL_VISUALS[i]}</div>}
            </Reveal>
          ))}
        </div>
      </Card>

      <Card className={PAD}>
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <Chip icon={<HeartHandshake className="h-3.5 w-3.5" />}>For right now</Chip>
            <Reveal as="h2" from="words" className={cn(H2, 'mt-5')}><Words text="Four small things that can help" /></Reveal>
            <p className="text-ink-2 mt-3 max-w-[58ch] text-[14.5px] leading-relaxed">Do them alone, or let Asha open one while you talk.</p>
          </div>
          <Link to="/tools" className={btn('outline')}>Open the tools <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
        </div>
        <div className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {QUICK.map(([name, Icon], i) => (
            <Reveal key={name} from="rise" delay={i * 120} className="flex">
              <Link to={`/tools?open=${name}`} className="wash group flex w-full flex-col rounded-[22px] p-5">
                <span className="reveal-zoom bg-leaf flex h-14 w-14 items-center justify-center rounded-full text-white ring-8 ring-white/60"><Icon className="h-6 w-6" aria-hidden="true" /></span>
                <h3 className="text-ink mt-16 text-[18px] font-semibold tracking-[-0.015em]">{TOOLS[name].title}</h3><p className="text-ink-2 mt-1.5 text-[13px] leading-relaxed">{TOOLS[name].about}</p>
              </Link>
            </Reveal>
          ))}
        </div>
      </Card>

      <Card className={PAD}>
        <div className="text-center">
          <Chip icon={<Check className="h-3.5 w-3.5" />}>What works, and what to know</Chip>
          <Reveal as="h2" from="words" className={cn(H2, 'mx-auto mt-5 max-w-[20ch]')}><Words text="Asha never pretends to be more than she is" /></Reveal>
        </div>
        <div className="mt-10 grid gap-3 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
          <Reveal from="rise" className="wash rounded-[22px] p-6 sm:p-8">
            <h3 className="text-ink text-[18px] font-semibold">Works today</h3>
            <ul className="mt-5 space-y-3">{WORKS.map((t, i) => <li key={t} className="seq text-ink-2 flex items-start gap-3 text-[14px] leading-snug" style={{ '--i': i * 0.45 }}><span className="bg-leaf mt-px flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-white"><Check className="h-3 w-3" strokeWidth={3} aria-hidden="true" /></span>{t}</li>)}</ul>
          </Reveal>
          <Reveal from="rise" delay={150} className="bg-leaf rounded-[22px] p-6 text-white sm:p-8">
            <h3 className="text-[18px] font-semibold">Good to know</h3>
            <div className="mt-6 grid gap-x-8 gap-y-7 sm:grid-cols-2">{LIMITS.map(([Icon, t, b], i) => <div key={t} className="seq" style={{ '--i': i * 0.5 }}><span className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-white/15"><Icon className="h-[18px] w-[18px]" aria-hidden="true" /></span><p className="mt-3 text-[14.5px] font-semibold">{t}</p><p className="mt-1 text-[13px] leading-relaxed text-white/90">{b}</p></div>)}</div>
          </Reveal>
        </div>
      </Card>

      <Card className="p-2.5 sm:p-4">
        <div className="wash relative overflow-hidden rounded-[22px] px-6 py-16 text-center sm:py-20">
          <Orbit />
          <Reveal as="h2" from="words" delay={200} className={cn(H2, 'mx-auto mt-8 max-w-[20ch]')}><Words text="Start with whatever is on top of your mind" /></Reveal>
          <p className="text-ink-2 mx-auto mt-4 max-w-[52ch] text-[15px] leading-relaxed">It does not have to make sense yet. One sentence is enough to begin.</p>
          <Link to="/talk" className={cn(btn('primary', 'lg'), 'mt-8')}><AudioLines className="h-4 w-4" aria-hidden="true" />Talk to Asha</Link>
        </div>
      </Card>
    </>
  );
}
