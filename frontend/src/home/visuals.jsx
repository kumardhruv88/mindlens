import { BookHeart, ClipboardCheck, LayoutDashboard, MessagesSquare } from 'lucide-react';
import { AshaAvatar, Avatar, Mark, Ring } from '../ui/kit';
import { Bars } from '../ui/motion';
import { Handset, Rings } from './HeroCall';
import { cn } from '../lib/cn';

// Illustrations for the "How it works" story. The people and results are examples.
const seq = (i) => ({ '--i': i });

export const TalkVisual = () => (
  <div className="relative flex h-full items-center justify-center">
    <Rings />
    <span className="how-glow bg-leaf/45 absolute bottom-[10%] h-[150px] w-[340px] rounded-full blur-3xl" />
    <div className="how-phone"><Handset seconds={12} /></div>
  </div>
);

const Row = ({ i, hers, big, children, tag }) => (
  <div className={cn('seq flex items-end gap-2', hers && 'flex-row-reverse')} style={seq(i)}>
    {hers ? <AshaAvatar size={big ? 34 : 26} /> : <Avatar name="Meera S" size={big ? 34 : 26} />}
    <p className={cn('max-w-[78%] rounded-[14px] bg-white leading-snug', big ? 'px-4 py-3 text-[14.5px] shadow-[0_12px_28px_-20px_rgb(13_59_48/0.6)]' : 'px-3 py-2 text-[12.5px]', hers ? 'rounded-br-[5px]' : 'rounded-bl-[5px]')}>
      {children}<span className="text-ink-3 ml-2 text-[10.5px] font-medium">{tag}</span>
    </p>
  </div>
);
export const LanguageVisual = ({ big }) => (
  <div className={cn('flex h-full w-full flex-col justify-center gap-8', big ? 'px-10 xl:px-16' : '')}>
    <div className={cn('mx-auto w-full space-y-3', big ? 'max-w-[540px]' : 'max-w-[380px]')}>
      <Row i={0} big={big} tag="Hinglish">Ghar pe sab theek hai, par mann nahi lagta</Row>
      <Row i={1} hers big={big} tag="warm">Theek hoke bhi mann na lage, yeh thakaata hai. Kab se aisa hai?</Row>
      <Row i={2} big={big} tag="हिन्दी">शायद दो महीने से</Row>
      <Row i={3} hers big={big} tag="gentle">दो महीने। इतने दिन से आप यह अकेले उठा रहे हैं?</Row>
    </div>
    <div className="seq flex justify-center" style={seq(4)}><Bars count={big ? 44 : 30} tall={28} /></div>
  </div>
);

export const TakeawayVisual = () => (
  <div className="w-full max-w-[380px] rounded-[18px] bg-white p-5 shadow-[0_18px_40px_-26px_rgb(13_59_48/0.6)]">
    <div className="flex items-center gap-3">
      <AshaAvatar size={36} />
      <div><p className="text-ink text-[13px] font-semibold">From today’s talk</p><p className="text-ink-3 text-[11px]">Saved in this browser</p></div>
      <Ring value={60} size={46} stroke={6} className="ml-auto"><span className="text-ink text-[11px] font-semibold">3/5</span></Ring>
    </div>
    <p className="seq bg-ice text-ink-2 mt-4 rounded-[12px] px-3.5 py-3 text-[13px] leading-relaxed" style={seq(0)}>The meeting matters to you because you care about doing it well. Write down the first line tonight, and let the rest wait.</p>
    <dl className="mt-4 space-y-2 text-[12px]">
      {[['Mood now', 'In between'], ['One small thing', 'Write the first line'], ['What helps', 'Tea with my sister']].map(([k, v], i) => (
        <div key={k} className="seq flex justify-between gap-4" style={seq(i + 1)}><dt className="text-ink-3">{k}</dt><dd className="text-ink text-right font-medium">{v}</dd></div>
      ))}
    </dl>
  </div>
);

const WEEK = { Mon: [['Low', 'Bad sleep', 'bg-pale text-forest', 0]], Tue: [['Talk', '12 min', 'bg-leaf text-white', 1]], Wed: [['PHQ-9', '11 of 27', 'bg-mid text-forest', 2]], Thu: [['Good', 'Walked', 'bg-pale text-forest', 3], ['Talk', '9 min', 'bg-leaf text-white', 4]] };
export const WeekVisual = () => (
  <div className="flex w-full max-w-[520px] overflow-hidden rounded-[14px] bg-white text-[10.5px] shadow-[0_18px_40px_-26px_rgb(13_59_48/0.6)]">
    <div className="border-line-2 hidden w-[116px] shrink-0 border-r p-3 sm:block">
      <span className="text-leaf flex items-center gap-1 text-[11px] font-semibold"><Mark className="h-3.5 w-3.5" strokeWidth={2.2} /> MindLens</span>
      <ul className="text-ink-3 mt-4 space-y-1">
        {[[LayoutDashboard, 'Overview'], [MessagesSquare, 'Sessions'], [ClipboardCheck, 'Check-ins'], [BookHeart, 'Journey']].map(([Icon, label], i) => <li key={label} className={cn('flex items-center gap-1.5 rounded-md px-1.5 py-1', i === 1 && 'bg-ice text-leaf font-semibold')}><Icon className="h-3 w-3" />{label}</li>)}
      </ul>
    </div>
    <div className="min-w-0 flex-1 p-3">
      <p className="text-ink text-[12px] font-semibold">This week</p><p className="text-ink-3">Example data</p>
      <div className="mt-3 grid grid-cols-4 gap-1.5">
        {Object.entries(WEEK).map(([day, items]) => (
          <div key={day}><p className="text-ink-3 text-center font-medium">{day}</p>
            <div className="bg-frost mt-1.5 h-[150px] space-y-1.5 rounded-md p-1">
              {items.map(([a, b, tone, i]) => <span key={a} className={cn('seq block rounded-[5px] px-1.5 py-1.5 leading-tight', tone)} style={seq(i)}><span className="block truncate font-semibold">{a}</span><span className="block truncate opacity-85">{b}</span></span>)}
            </div></div>
        ))}
      </div>
    </div>
  </div>
);

export const Orbit = () => (
  <div className="relative mx-auto h-[170px] w-[170px]" aria-hidden="true">
    <span className="border-leaf/25 spin-slow absolute inset-0 rounded-full border border-dashed" /><span className="border-leaf/20 absolute inset-[26px] rounded-full border" />
    <span className="absolute inset-[50px] flex items-center justify-center rounded-full bg-white"><AshaAvatar size={52} className="live-ring" /></span>
    <div className="orbit absolute inset-0">
      {[['Rohit S', '-top-3 left-[70px]'], ['Neha V', 'top-[100px] -right-3'], ['Mani P', 'bottom-3 left-0']].map(([name, pos]) => <span key={name} className={cn('orbit-upright absolute', pos)}><Avatar name={name} size={32} className="ring-4 ring-white" /></span>)}
    </div>
  </div>
);
