import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ClipboardCheck, CloudRain, Footprints, Hand, HeartHandshake, NotebookPen, ShieldCheck, Wind } from 'lucide-react';
import { PLAN_STEPS, SCREENINGS, TOOLS, band } from '../lib/content';
import { formatDay, update, useStore } from '../lib/store';
import Dialog from '../ui/Dialog';
import Exercise from '../ui/Exercises';
import Help from '../ui/Help';
import { Card, PageHead, btn } from '../ui/kit';

const ICONS = { breathing: Wind, grounding: Hand, thought_record: NotebookPen, activity: Footprints, phq9: CloudRain, gad7: ClipboardCheck };


function Launcher({ names, detail }) {
  const [params] = useSearchParams();
  const [open, setOpen] = useState(() => (names.includes(params.get('open')) ? params.get('open') : null));
  return (
    <>
      <Card as="div" className="p-3 sm:p-4">
        <ul className="grid gap-3 sm:grid-cols-2">
          {names.map((name) => {
            const Icon = ICONS[name];
            return (
              <li key={name} className="wash flex min-h-[300px] flex-col rounded-[22px] p-6 sm:p-8">
                <span className="bg-leaf flex h-14 w-14 items-center justify-center rounded-full text-white ring-8 ring-white/60"><Icon className="h-6 w-6" aria-hidden="true" /></span>
                <h2 className="text-ink mt-auto pt-12 text-[24px] leading-tight font-semibold tracking-[-0.02em]">{TOOLS[name].title}</h2>
                <p className="text-ink-2 mt-2 max-w-[46ch] text-[14.5px] leading-relaxed">{TOOLS[name].about}</p>
                {detail?.(name)}
                <p className="mt-6"><button className={btn()} onClick={() => setOpen(name)}>Start<span className="sr-only"> {TOOLS[name].title}</span></button></p>
              </li>
            );
          })}
        </ul>
      </Card>
      {open && <Dialog title={TOOLS[open].title} onClose={() => setOpen(null)}><Exercise name={open} onDone={() => setOpen(null)} /></Dialog>}
    </>
  );
}

export const Tools = () => (
  <>
    <PageHead chip="For right now" icon={<HeartHandshake className="h-3.5 w-3.5" />} title="Small things that can help" lead="Short exercises you can do alone. Asha can open these during a talk too." />
    <Launcher names={['breathing', 'grounding', 'thought_record', 'activity']} />
  </>
);

export function Checkin() {
  const { checkins } = useStore();
  const last = (name) => {
    const found = checkins.find((c) => c.kind === name);
    return found && <p className="small text-ink-2 mt-2">Last time, {formatDay(found.at)}: {found.score} of {SCREENINGS[name].max}, {band(name, found.score).toLowerCase()}</p>;
  };
  return (
    <>
      <PageHead chip="PHQ-9 and GAD-7" icon={<ClipboardCheck className="h-3.5 w-3.5" />} title="Check in with yourself" lead="These two questionnaires are used in clinics around the world. Every two weeks is often enough." />
      <Launcher names={['phq9', 'gad7']} detail={last} />
    </>
  );
}

export function Safety() {
  const { plan } = useStore();
  return (
    <>
      <Help showPlan={false} />
      <PageHead chip="Safety plan" icon={<ShieldCheck className="h-3.5 w-3.5" />} title="A plan for the hard days" lead="Write this on a calmer day, ideally with someone you trust. Open it when things get hard.">
        <ol className="mt-10 grid gap-3 lg:grid-cols-2">
          {PLAN_STEPS.map(([key, title, hint], i) => (
            <li key={key} className="bg-frost rounded-[22px] p-5 last:lg:col-span-2">
              <label className="field"><span className="text-ink flex items-center gap-3 text-[15px]"><span className="bg-leaf tnum flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[12px] text-white">{i + 1}</span>{title}</span>
                <textarea rows={2} placeholder={hint} defaultValue={plan[key] || ''}
                  onBlur={(e) => { const { value } = e.target; update((s) => ({ plan: { ...s.plan, [key]: value } })); }} />
              </label>
            </li>
          ))}
        </ol>
        <p className="no-print mt-6 flex flex-wrap items-center gap-4"><button className={btn('outline')} onClick={() => window.print()}>Print a copy</button><span className="small">Saved in this browser when you leave each box.</span></p>
      </PageHead>
    </>
  );
}
