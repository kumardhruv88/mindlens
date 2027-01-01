import { lazy } from 'react';
import { BrowserRouter, Link, Route, Routes } from 'react-router-dom';
import Shell from './ui/Shell';
import { PageHead, btn } from './ui/kit';
import Home from './pages/Home';
import Talk from './pages/Talk';
import { Checkin, Safety, Tools } from './pages/Care';

const Journey = lazy(() => import('./pages/Journey'));
const Settings = lazy(() => import('./pages/Settings'));
const About = lazy(() => import('./pages/About'));
const ClinicOverview = lazy(() => import('./pages/clinic/Overview'));
const ClinicSessions = lazy(() => import('./pages/clinic/Sessions'));
const Transcript = lazy(() => import('./pages/clinic/Transcript'));

const NotFound = () => <PageHead title="This page does not exist"><p className="mt-8"><Link className={btn()} to="/">Go to the home page</Link></p></PageHead>;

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
