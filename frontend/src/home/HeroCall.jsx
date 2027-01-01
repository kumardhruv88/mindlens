import { useEffect, useState } from 'react';
import { Keyboard, Mic, Pause, Signal, Volume2, Wifi } from 'lucide-react';
import { AshaAvatar, Avatar, Mark } from '../ui/kit';
import { Bars, clock } from '../ui/motion';
import { cn } from '../lib/cn';

const EXCHANGE = [
  { who: 'asha', text: 'Hi, I’m Asha. No rush here. What’s been on your mind?', at: 2 },
  { who: 'you', text: 'Neend nahi aa rahi. Kal ka sochti rehti hoon.', at: 9 },
  { who: 'asha', text: 'Hmm. Raat ko dimaag aur tez chalta hai na. Kal ki kaunsi baat sabse zyada ghoomti hai?', at: 14 },
  { who: 'you', text: 'Meeting. I feel like I’ll mess it up.', at: 23 },
  { who: 'asha', text: 'That’s a heavy thing to take to bed. What would messing it up look like?', at: 28 },
];
const VISIBLE = 3;
const RINGS = [640, 470, 320];

export const Rings = () => RINGS.map((s) => <span key={s} className="border-leaf/12 absolute rounded-full border" style={{ width: s, height: s }} aria-hidden="true" />);

export function Handset({ seconds }) {
  return (
    <div className="w-[248px] rounded-[44px] bg-[#131a17] p-[7px] shadow-[0_50px_80px_-40px_rgb(13_59_48/0.85)] sm:w-[262px]">
      <div className="relative h-[500px] overflow-hidden rounded-[37px] bg-gradient-to-b from-[#2f9c7c] via-[#12795e] to-[#0b352b] px-5 text-center text-white sm:h-[530px]">
        <div className="absolute top-2.5 left-1/2 h-[22px] w-[84px] -translate-x-1/2 rounded-full bg-[#131a17]" />
        <div className="flex items-center justify-between pt-3 pl-3 text-[11px] font-semibold"><span>9:41</span><span className="flex items-center gap-1 pr-1"><Signal className="h-3 w-3" /><Wifi className="h-3 w-3" /></span></div>
        <p className="mt-12 text-[11px] text-white/80">MindLens</p>
        <div className="relative mx-auto mt-5 flex h-[92px] w-[92px] items-center justify-center">
          <span className="live-ring absolute inset-0 rounded-full" />
          <span className="flex h-full w-full items-center justify-center rounded-full bg-white/15 ring-[10px] ring-white/8"><Mark className="h-11 w-11" /></span>
        </div>
        <p className="mt-5 text-[22px] font-semibold tracking-[-0.02em]">Asha</p>
        <p className="tnum mt-1 font-mono text-[12px] text-white/80">{clock(seconds)}</p>
        <Bars count={22} tall={18} colour={() => 'bg-white/80'} className="mt-6 h-7 justify-center" />
        <div className="absolute inset-x-6 bottom-8">
          <div className="grid grid-cols-3 gap-4">
            {[[Pause, 'pause'], [Keyboard, 'type'], [Volume2, 'sound']].map(([Icon, label]) => (
              <span key={label} className="flex flex-col items-center gap-1.5"><span className="flex h-12 w-12 items-center justify-center rounded-full bg-white/15"><Icon className="h-5 w-5" /></span><span className="text-[10px] text-white/80">{label}</span></span>
            ))}
          </div>
          <span className="text-leaf mx-auto mt-5 flex h-14 w-14 items-center justify-center rounded-full bg-white"><Mic className="h-6 w-6" /></span>
        </div>
      </div>
    </div>
  );
}

/** A talk with Asha on a phone, with the conversation surfacing over it line by line. */
export default function HeroCall({ className }) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const intro = !document.documentElement.classList.contains('intro-seen');
    let interval;
    const start = setTimeout(() => {
      if (still) { setShown(EXCHANGE.length); return; }
      setShown(1);
      interval = setInterval(() => setShown((n) => (n >= EXCHANGE.length + 2 ? 1 : n + 1)), 2800);
    }, still ? 0 : intro ? 4300 : 1300);
    return () => { clearTimeout(start); clearInterval(interval); };
  }, []);
  const count = Math.min(shown, EXCHANGE.length);
  const first = Math.max(0, count - VISIBLE);
  const seconds = EXCHANGE[count - 1]?.at ?? 0;
  return (
    <div className={cn('wash fade-in-up relative isolate overflow-hidden rounded-[24px]', className)} style={{ '--d': '0.2s' }} role="img" aria-label="Example of a talk with Asha that moves between Hinglish and English">
      <div className="absolute inset-0 flex items-center justify-center"><Rings /><span className="bg-leaf/35 absolute bottom-[8%] h-[120px] w-[300px] rounded-full blur-3xl" /></div>
      <div className="absolute top-4 left-4 z-10 flex items-center gap-2.5 rounded-full bg-white/85 py-1.5 pr-4 pl-1.5 text-[12.5px] shadow-[0_8px_20px_-12px_rgb(13_59_48/0.5)] backdrop-blur">
        <AshaAvatar size={28} /><span className="text-ink font-semibold">Asha, an example talk</span><span className="bg-line h-3.5 w-px" />
        <span className="flex items-center gap-1.5"><span className="live-dot bg-leaf h-1.5 w-1.5 rounded-full" /><span className="text-ink-2 tnum font-mono text-[11.5px]">{clock(seconds)}</span></span>
      </div>
      <div className="absolute top-4 right-4 z-10 hidden h-12 w-12 items-center justify-center sm:flex">
        <span className="spin-slow border-leaf/50 absolute inset-0 rounded-full border border-dashed" /><AshaAvatar size={36} />
      </div>
      <div className="absolute inset-0 flex items-center justify-center pt-6"><div className="drift"><div className="phone-rise"><Handset seconds={seconds} /></div></div></div>
      <div className="absolute inset-x-3 bottom-5 z-10 mx-auto flex max-w-[520px] flex-col gap-2.5 sm:inset-x-6 sm:bottom-7">
        {EXCHANGE.slice(first, count).map((l) => {
          const hers = l.who === 'asha';
          return (
            <div key={l.at} className={cn('bubble-in flex items-end gap-2', hers ? 'flex-row-reverse self-end' : 'self-start')}>
              {hers ? <AshaAvatar size={30} className="ring-2 ring-white" /> : <Avatar name="Meera S" size={30} className="ring-2 ring-white" />}
              <p className={cn('max-w-[min(330px,74vw)] rounded-[16px] px-3.5 py-2.5 text-[13px] leading-[1.45] shadow-[0_14px_28px_-16px_rgb(13_59_48/0.55)]', hers ? 'text-ink rounded-br-[6px] bg-white' : 'bg-leaf rounded-bl-[6px] text-white')}>
                {l.text}<span className={cn('tnum ml-2 font-mono text-[9.5px]', hers ? 'text-ink-3' : 'text-white/80')}>{clock(l.at)}</span>
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
