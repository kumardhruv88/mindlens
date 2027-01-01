import { useState } from 'react';
import { Link } from 'react-router-dom';
import Water from '../ui/Water';
import { MoodLog } from '../ui/Exercises';
import { LANGUAGES } from '../lib/content';
import { formatDate, useStore } from '../lib/store';

export default function Home() {
  const { profile, sessions, activities } = useStore();
  const [saved, setSaved] = useState(false);
  const last = sessions.find((s) => s.note?.takeaway);
  const next = activities.find((a) => !a.done);

  return (
    <>
      <section className="hero">
        <Water depth={0.55} sunX={0.8} />
        <div className="hero-text">
          <h1>{profile.name ? `${profile.name}, say it in your own words` : 'Say it in your own words'}</h1>
          <p>Asha is an AI companion who listens and talks back, in the language you think in. Switch mid-sentence if you like.</p>
          <Link className="button button-large" to="/talk">Start talking</Link>
        </div>
      </section>

      <section className="voices" aria-label="Start in your language">
        {LANGUAGES.map((l) => (
          <Link key={l.code} to={`/talk?lang=${l.code}`} lang={l.code} dir={l.rtl ? 'rtl' : undefined} title={l.name}>{l.ask}</Link>
        ))}
      </section>

      <div className="page home-grid">
        <section>
          <h2>How is today?</h2>
          {saved
            ? <p role="status">Saved. <Link to="/journey">See your moods over time</Link></p>
            : <MoodLog onDone={() => setSaved(true)} />}
        </section>
        <section className="stack">
          <h2>Pick up where you left off</h2>
          {last && <blockquote>{last.note.takeaway}<footer>From your talk on {formatDate(last.at)}</footer></blockquote>}
          {next && <p>Your small thing for today: <strong>{next.text}</strong>. <Link to="/journey">Tick it off</Link></p>}
          {!last && !next && <p>After your first talk, one thing worth remembering will wait for you here.</p>}
          <ul className="links">
            <li><Link to="/tools">Take ten slow breaths</Link></li>
            <li><Link to="/checkin">Check your mood or worry level</Link></li>
            <li><Link to="/safety">Write a safety plan for hard days</Link></li>
          </ul>
        </section>
      </div>
    </>
  );
}
