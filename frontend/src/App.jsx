import { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter, Link, NavLink, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { Settings as SettingsIcon } from 'lucide-react';
import Home from './pages/Home';
import Talk from './pages/Talk';
import { Checkin, Safety, Tools } from './pages/Care';

const Journey = lazy(() => import('./pages/Journey'));
const Settings = lazy(() => import('./pages/Settings'));
const About = lazy(() => import('./pages/About'));
const ClinicOverview = lazy(() => import('./pages/clinic/Overview'));
const ClinicSessions = lazy(() => import('./pages/clinic/Sessions'));
const Transcript = lazy(() => import('./pages/clinic/Transcript'));

const PERSONAL = [['/talk', 'Talk'], ['/checkin', 'Check in'], ['/tools', 'Tools'], ['/journey', 'Journey'], ['/safety', 'Safety plan']];
const CLINIC = [['/clinic', 'Overview'], ['/clinic/sessions', 'Sessions'], ['/clinic/transcript', 'Transcript']];

function Shell() {
  const { pathname } = useLocation();
  const clinic = pathname.startsWith('/clinic');
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return (
    <div className="shell">
      <a className="skip" href="#main">Skip to content</a>
      <header className="top">
        <Link to="/" className="brand"><img src="/favicon.svg" alt="" width="30" height="30" /> MindLens</Link>
        <nav className="nav" aria-label={clinic ? 'Clinician' : 'Main'}>
          {(clinic ? CLINIC : PERSONAL).map(([to, label]) => <NavLink key={to} to={to} end>{label}</NavLink>)}
        </nav>
        <div className="top-side">
          <Link to={clinic ? '/' : '/clinic'} className="switch">{clinic ? 'Personal space' : 'For clinicians'}</Link>
          <Link to="/settings" className="icon-button" aria-label="Settings"><SettingsIcon size={20} /></Link>
          <Link to="/safety" className="button button-help button-small">Get help now</Link>
        </div>
      </header>
      <main id="main" tabIndex={-1}>
        <Suspense fallback={<p className="page">Loading</p>}><Outlet /></Suspense>
      </main>
      <footer className="foot">
        <p>MindLens is an AI companion. It is not a medical device and does not replace care from a person.</p>
        <p><Link to="/about">How it works and where it falls short</Link></p>
        <p><Link to={clinic ? '/' : '/clinic'}>{clinic ? 'Personal space' : 'For clinicians'}</Link></p>
      </footer>
    </div>
  );
}

const NotFound = () => <div className="page"><h1>This page does not exist</h1><p><Link to="/">Go to the home page</Link></p></div>;

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Shell />}>
          <Route index element={<Home />} />
          <Route path="talk" element={<Talk />} />
          <Route path="checkin" element={<Checkin />} />
          <Route path="tools" element={<Tools />} />
          <Route path="journey" element={<Journey />} />
          <Route path="safety" element={<Safety />} />
          <Route path="settings" element={<Settings />} />
          <Route path="about" element={<About />} />
          <Route path="clinic" element={<ClinicOverview />} />
          <Route path="clinic/sessions" element={<ClinicSessions />} />
          <Route path="clinic/transcript" element={<Transcript />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
