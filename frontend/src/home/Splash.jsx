import { useEffect, useRef, useState } from 'react';
import { Avatar, Mark } from '../ui/kit';
import { cn } from '../lib/cn';

const SAID = [
  { text: 'Neend nahi aati', name: 'Rohit S', tone: 'bg-ice text-forest', pos: 'left-[12%] top-[20%]' },
  { text: 'I just feel numb', name: 'Anita K', tone: 'bg-leaf text-white', pos: 'right-[10%] top-[14%]', flip: true },
  { text: 'மனசு பாரமா இருக்கு', name: 'Mani P', tone: 'bg-leaf text-white', pos: 'left-[16%] bottom-[22%]' },
  { text: 'थोड़ी बात करनी है', name: 'Neha V', tone: 'bg-pale text-forest', pos: 'right-[16%] bottom-[16%]', flip: true },
];

/** Opening animation. Plays once per browser session and any click or key skips it. */
export default function Splash() {
  const ref = useRef(null);
  const [done, setDone] = useState(() => document.documentElement.classList.contains('intro-seen'));
  useEffect(() => {
    if (done) return undefined;
    try { sessionStorage.setItem('intro', '1'); } catch { /* plays again next time */ }
    const finish = () => { document.documentElement.classList.add('intro-seen'); setDone(true); };
    const timer = setTimeout(finish, 3300);
    window.addEventListener('keydown', finish, { once: true });
    return () => { clearTimeout(timer); window.removeEventListener('keydown', finish); };
  }, [done]);
  if (done) return null;
  return (
    <div ref={ref} className="intro-splash bg-backdrop fixed inset-0 z-[100] p-2 sm:p-3 lg:p-4" aria-hidden="true"
      onClick={() => { document.documentElement.classList.add('intro-seen'); setDone(true); }}>
      <div className="bg-canvas rounded-card relative h-full w-full overflow-hidden">
        <div className="absolute inset-0 flex items-center justify-center" style={{ animation: 'splash-bars 1.05s ease-in forwards' }}>
          <div className="text-leaf flex h-6 items-center gap-[3px]">{[10, 18, 13, 6].map((h, i) => <span key={h} className="eq-bar w-[4px] rounded-full bg-current" style={{ height: h, animationDelay: `${i * 0.12}s` }} />)}</div>
        </div>
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="text-leaf flex items-center gap-3" style={{ animation: 'fade-away 0.45s ease-in 2.55s forwards' }}>
            <span className="inline-flex opacity-0" style={{ animation: 'splash-mark 0.6s cubic-bezier(0.2,0.8,0.2,1) 0.85s forwards' }}><Mark className="h-14 w-14 sm:h-16 sm:w-16" strokeWidth={1.7} /></span>
            <span className="text-[34px] leading-none tracking-[-0.03em] opacity-0 sm:text-[46px]" style={{ animation: 'wipe-in 0.7s cubic-bezier(0.6,0,0.2,1) 1.55s forwards' }}><span className="font-medium">Mind</span><span className="font-bold">Lens</span></span>
          </div>
        </div>
        {SAID.map((a, i) => (
          <div key={a.text} className={cn('absolute', a.pos)} style={{ animation: 'fade-away 0.4s ease-in 2.45s forwards' }}>
            <div className={cn('flex items-center gap-2 opacity-0', a.flip && 'flex-row-reverse')} style={{ animation: `pop-in 0.45s cubic-bezier(0.2,0.8,0.2,1) ${1.2 + i * 0.13}s forwards` }}>
              <Avatar name={a.name} size={34} className="ring-4 ring-white" /><span className={cn('rounded-full px-3.5 py-1.5 text-[12.5px] font-medium whitespace-nowrap', a.tone)}>{a.text}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
