import { Suspense, useEffect } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { AudioLines, LifeBuoy, Menu, Settings } from 'lucide-react';
import { Wordmark, btn } from './kit';
import { cn } from '../lib/cn';

const PERSONAL = [['/', 'Home'], ['/talk', 'Talk'], ['/checkin', 'Check in'], ['/tools', 'Tools'], ['/journey', 'Journey'], ['/clinic', 'For clinicians']];
const CLINIC = [['/clinic', 'Overview'], ['/clinic/sessions', 'Sessions'], ['/clinic/transcript', 'Transcript'], ['/', 'Personal space']];

/** `bare` seats the header inside the home page's first card. Elsewhere it is a card of its own. */
export function Header({ bare = false }) {
  const { pathname } = useLocation();
  const clinic = pathname.startsWith('/clinic');
  const items = clinic ? CLINIC : PERSONAL;
  return (
    <header className={cn('no-print relative z-40', !bare && 'bg-canvas rounded-card')}>
      <div className="grid h-[68px] grid-cols-[1fr_auto] items-center gap-4 px-4 sm:px-8 xl:grid-cols-[1fr_auto_1fr]">
        <Link to="/" className="flex min-h-11 items-center justify-self-start text-[18px] sm:text-[20px]" aria-label="MindLens home"><Wordmark /></Link>
        <nav className="hidden items-center gap-1 xl:flex" aria-label={clinic ? 'Clinician' : 'Main'}>
          {items.map(([to, label]) => (
            <NavLink key={to} to={to} end className={({ isActive }) => cn('relative flex min-h-11 items-center px-3.5 text-[13.5px] transition-colors', isActive ? 'text-ink font-semibold' : 'text-ink-2 hover:text-ink')}>
              {({ isActive }) => <>
                {/* Every link is as wide as its bold self, so the active one does not nudge its neighbours. */}
                <span className="grid"><span className="invisible col-start-1 row-start-1 font-semibold" aria-hidden="true">{label}</span><span className="col-start-1 row-start-1">{label}</span></span>
                {isActive && <span className="bg-ink/70 absolute inset-x-3.5 bottom-0.5 h-[2px] rounded-full" />}
              </>}
            </NavLink>
          ))}
        </nav>
        <div className="flex items-center gap-1.5 justify-self-end sm:gap-2">
          <Link to="/safety" className={btn('danger', 'sm')}><LifeBuoy className="h-3.5 w-3.5" aria-hidden="true" />Get help now</Link>
          {pathname !== '/talk' && <Link to="/talk" className={cn(btn('soft', 'sm'), 'max-md:hidden')}><AudioLines className="h-3.5 w-3.5" aria-hidden="true" />Talk to Asha</Link>}
          <Link to="/settings" className="icon-button max-xl:hidden" aria-label="Settings"><Settings className="h-[18px] w-[18px]" /></Link>
          <details key={pathname} className="relative xl:hidden">
            <summary className="bg-ice text-ink flex h-10 min-h-10 w-10 items-center justify-center rounded-full p-0" aria-label="Menu"><Menu className="h-4 w-4" aria-hidden="true" /></summary>
            <nav className="bg-canvas shadow-float border-line absolute top-12 right-0 w-60 rounded-2xl border p-2" aria-label="Menu">
              {[...items, ['/settings', 'Settings'], ['/about', 'How it works']].map(([to, label]) => <NavLink key={to} to={to} end className={({ isActive }) => cn('flex min-h-11 items-center rounded-xl px-3 text-[14px]', isActive ? 'bg-ice text-ink font-semibold' : 'text-ink-2 hover:bg-frost')}>{label}</NavLink>)}
            </nav>
          </details>
        </div>
      </div>
    </header>
  );
}

export default function Shell() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return (
    <div className="mx-auto flex min-h-dvh max-w-[1440px] flex-col gap-3 p-2 sm:p-3 lg:p-4">
      <a className="skip" href="#main">Skip to content</a>
      {pathname !== '/' && <Header />}
      <main id="main" tabIndex={-1} className="flex flex-1 flex-col gap-3">
        <Suspense fallback={<div className="bg-canvas rounded-card min-h-[60vh] p-10" role="status">Loading</div>}><Outlet /></Suspense>
      </main>
      <footer className="no-print bg-canvas rounded-card text-ink-3 flex flex-wrap items-center gap-x-6 gap-y-3 px-5 py-6 text-[12.5px] sm:px-8">
        <span className="text-[15px]"><Wordmark /></span>
        <span className="max-w-[60ch]">Asha is an AI with a computer-generated voice. MindLens is not a medical device and does not replace care from a person.</span>
        <span className="ml-auto flex flex-wrap gap-x-5">
          {[['/about', 'How it works'], ['/safety', 'Safety plan'], ['/clinic', 'For clinicians'], ['/settings', 'Settings']].map(([to, label]) => <Link key={to} to={to} className="hover:text-ink inline-flex min-h-9 items-center transition-colors">{label}</Link>)}
        </span>
      </footer>
    </div>
  );
}
