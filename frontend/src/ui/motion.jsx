import { useEffect, useRef, useState } from 'react';
import { cn } from '../lib/cn';

// Everything here waits until it is on screen and stops when it leaves.
// People who prefer reduced motion get the finished state.
const prefersStill = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
export const clock = (sec) => `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(Math.floor(sec) % 60).padStart(2, '0')}`;

function useOnScreen(threshold = 0.35) {
  const ref = useRef(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setOn(e.isIntersecting), { threshold });
    io.observe(ref.current);
    return () => io.disconnect();
  }, [threshold]);
  return [ref, on];
}

/** Reveals children the first time they scroll into view, then plays any .seq children in order. */
export function Reveal({ children, className, delay = 0, from = '', as: Tag = 'div' }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    const io = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      el.setAttribute('data-in', '');
      io.disconnect();
    }, { threshold: 0.15, rootMargin: '0px 0px -6% 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return <Tag ref={ref} data-reveal={from} className={className} style={{ '--d': `${delay}ms` }}>{children}</Tag>;
}

/** Splits a heading into words that fill in one at a time inside <Reveal from="words">. */
export const Words = ({ text }) => text.split(' ').map((w, i) => <span key={i}><span className="rt-word" style={{ '--w': i }}>{w}</span>{' '}</span>);

const TONE = { leaf: 'bg-leaf text-white', white: 'text-ink bg-white', pale: 'bg-mid/60 text-forest' };
export const Dots = ({ className }) => (
  <span className={cn('flex items-center gap-1.5', className)}>{[0, 1, 2].map((i) => <span key={i} className="bg-leaf thinking-dot h-1.5 w-1.5 rounded-full" />)}</span>
);

/** A short chat that types itself, holds, and starts again. */
export function ChatLoop({ lines, visible = 3, stepMs = 1700, typingMs = 700, holdMs = 2800, className }) {
  const [ref, on] = useOnScreen();
  const [shown, setShown] = useState(0);
  const [typing, setTyping] = useState(null);
  useEffect(() => {
    if (!on) return undefined;
    const timers = [];
    const at = (ms, fn) => timers.push(setTimeout(fn, ms));
    if (prefersStill()) {
      at(0, () => setShown(lines.length));
    } else {
      const run = () => {
        setShown(0);
        setTyping(null);
        lines.forEach((line, i) => {
          at(350 + i * stepMs, () => setTyping(line.side));
          at(350 + i * stepMs + typingMs, () => { setTyping(null); setShown(i + 1); });
        });
        at(350 + lines.length * stepMs + holdMs, run);
      };
      at(0, run);
    }
    return () => timers.forEach(clearTimeout);
  }, [on, lines, stepMs, typingMs, holdMs]);

  const first = Math.max(0, shown - visible + (typing ? 1 : 0));
  const bubble = 'rounded-[14px] px-3 shadow-[0_6px_14px_-10px_rgb(13_59_48/0.5)]';
  return (
    <div ref={ref} className={cn('flex min-h-[168px] flex-col justify-end gap-2', className)} aria-hidden="true">
      {lines.slice(first, shown).map((l, i) => (
        <div key={first + i} className={cn('bubble-in flex items-center gap-2', l.side === 'right' && 'flex-row-reverse')}>
          <p className={cn(bubble, 'max-w-[82%] py-2 text-[12.5px] leading-snug', TONE[l.tone], l.side === 'right' ? 'rounded-br-[5px]' : 'rounded-bl-[5px]')}>{l.text}</p>
          {l.tag && <span className="text-ink-3 text-[10.5px] font-medium">{l.tag}</span>}
        </div>
      ))}
      {typing && <div className={cn('bubble-in flex', typing === 'right' && 'justify-end')}><span className={cn(bubble, 'bg-white py-3')}><Dots /></span></div>}
    </div>
  );
}

/** A note that writes itself, then fills in the record below it. */
export function NoteDemo({ quote, fields }) {
  const [ref, on] = useOnScreen();
  const [chars, setChars] = useState(0);
  const [filled, setFilled] = useState(0);
  useEffect(() => {
    if (!on) return undefined;
    const timers = [];
    let interval;
    if (prefersStill()) {
      timers.push(setTimeout(() => { setChars(quote.length); setFilled(fields.length); }, 0));
    } else {
      const run = () => {
        let n = 0;
        setChars(0);
        setFilled(0);
        interval = setInterval(() => {
          n = Math.min(quote.length, n + 1);
          setChars(n);
          if (n < quote.length) return;
          clearInterval(interval);
          fields.forEach((_, i) => timers.push(setTimeout(() => setFilled(i + 1), 350 + i * 480)));
          timers.push(setTimeout(run, 350 + fields.length * 480 + 3000));
        }, 38);
      };
      timers.push(setTimeout(run, 300));
    }
    return () => { timers.forEach(clearTimeout); clearInterval(interval); };
  }, [on, quote, fields]);
  return (
    <div ref={ref} aria-hidden="true">
      <div className="bg-forest min-h-[88px] rounded-[12px] p-3 text-[12px] leading-[1.6] text-[#d6efe3]">
        {quote.slice(0, chars)}<span className="caret ml-px inline-block h-[1.1em] w-[2px] translate-y-[2px] bg-[#d6efe3]/80" />
      </div>
      <dl className="mt-2 overflow-hidden rounded-[12px] bg-white text-[11.5px]">
        {fields.map(([k, v], i) => (
          <div key={`${k}-${i < filled}`} className={cn('border-line-2 flex justify-between gap-3 border-b px-3 py-2 last:border-b-0', i < filled && 'field-land')}>
            <dt className="text-ink-3">{k}</dt><dd className={cn('text-right font-semibold', i < filled ? 'text-ink' : 'text-ink-3/50')}>{i < filled ? v : 'Listening'}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/** Counts up the first time it scrolls into view. */
export function CountUp({ value, prefix = '' }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (prefersStill() || !value || el.getBoundingClientRect().top < window.innerHeight) return undefined;
    el.textContent = `${prefix}0`;
    let raf = 0;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const start = performance.now();
      const tick = (now) => {
        const p = Math.min(1, (now - start) / 1200);
        el.textContent = `${prefix}${Math.round(value * (1 - (1 - p) ** 3))}`;
        if (p < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    }, { threshold: 0.6 });
    io.observe(el);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
  }, [value, prefix]);
  return <span ref={ref}>{`${prefix}${value}`}</span>;
}

/** Slides its child against the scroll, so neighbours at different speeds drift apart. */
export function Parallax({ speed, children }) {
  const ref = useRef(null);
  useEffect(() => {
    if (prefersStill()) return undefined;
    const el = ref.current;
    let raf = 0;
    const move = () => {
      raf = 0;
      const box = el.parentElement.getBoundingClientRect();
      el.style.transform = `translate3d(0, ${(-(box.top + box.height / 2 - window.innerHeight / 2) * speed).toFixed(1)}px, 0)`;
    };
    const onScroll = () => { raf ||= requestAnimationFrame(move); };
    move();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => { window.removeEventListener('scroll', onScroll); cancelAnimationFrame(raf); };
  }, [speed]);
  return <div ref={ref} className="will-change-transform">{children}</div>;
}

/** Decorative equaliser. */
export const Bars = ({ count = 30, tall = 16, base = 6, className, colour = (i) => (i % 3 ? 'bg-mid' : 'bg-leaf') }) => (
  <div className={cn('flex items-center gap-[3px]', className)} aria-hidden="true">
    {Array.from({ length: count }, (_, i) => <span key={i} className={cn('eq-bar w-[3px] rounded-full', colour(i))} style={{ height: base + ((i * 7) % tall), animationDelay: `${(i % 7) * 0.11}s` }} />)}
  </div>
);

/**
 * The section pins to the screen and scrolling moves through its steps.
 * Shown on large screens only; smaller ones get plain cards.
 */
export function Story({ chip, intro, steps, className }) {
  const ref = useRef(null);
  const [active, setActive] = useState(0);
  useEffect(() => {
    let raf = 0;
    const measure = () => {
      raf = 0;
      const box = ref.current.getBoundingClientRect();
      const travel = box.height - window.innerHeight;
      setActive(travel > 0 ? Math.floor(Math.min(0.9999, Math.max(0, -box.top / travel)) * steps.length) : 0);
    };
    const onScroll = () => { raf ||= requestAnimationFrame(measure); };
    measure();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); cancelAnimationFrame(raf); };
  }, [steps.length]);
  const goTo = (i) => {
    const el = ref.current;
    const travel = el.offsetHeight - window.innerHeight;
    window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY + (travel * (i + 0.5)) / steps.length, behavior: prefersStill() ? 'auto' : 'smooth' });
  };
  const state = (i) => (i === active ? 'active' : i < active ? 'past' : 'next');
  return (
    <div ref={ref} className={cn('relative', className)} style={{ height: `${steps.length * 85 + 15}vh` }}>
      <div className="bg-canvas rounded-card sticky top-3 grid h-[calc(100dvh-24px)] max-h-[900px] grid-cols-[minmax(0,0.78fr)_minmax(0,1.22fr)] gap-6 overflow-hidden p-4">
        <div className="flex flex-col px-6 py-8 xl:px-10">
          <div>{chip}</div>
          <p className="text-ink-3 mt-5 text-[14px]">{intro}</p>
          <div className="relative my-auto h-[250px]">
            {steps.map((s, i) => (
              <div key={s.title} className="how-title" data-state={state(i)} aria-hidden={i !== active}>
                <span className="text-leaf font-mono text-[13px] font-semibold">{i + 1} of {steps.length}</span>
                <h3 className="text-ink mt-3 text-[38px] leading-[1.06] font-medium tracking-[-0.035em] xl:text-[46px]">{s.title}</h3>
                <p className="text-ink-2 mt-4 max-w-[38ch] text-[15px] leading-relaxed">{s.body}</p>
              </div>
            ))}
          </div>
          <ol className="space-y-1">
            {steps.map((s, i) => (
              <li key={s.title}>
                <button onClick={() => goTo(i)} aria-current={i === active ? 'step' : undefined} className={cn('flex w-full cursor-pointer items-center gap-3 rounded-full py-1.5 text-left text-[13px] transition-colors', i === active ? 'text-ink font-semibold' : 'text-ink-3 hover:text-ink-2')}>
                  <span className={cn('h-[3px] rounded-full transition-all duration-500', i === active ? 'bg-leaf w-10' : 'bg-pale w-5')} />{s.title}
                </button>
              </li>
            ))}
          </ol>
        </div>
        <div className="relative overflow-hidden rounded-[24px]">
          {steps.map((s, i) => <div key={s.title} className={cn('how-step overflow-hidden rounded-[24px]', s.stage)} data-state={state(i)} aria-hidden="true">{s.visual}</div>)}
        </div>
      </div>
    </div>
  );
}
