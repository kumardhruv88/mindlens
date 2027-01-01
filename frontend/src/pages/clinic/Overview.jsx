import { Link } from 'react-router-dom';
import { SCREENINGS, band } from '../../lib/content';
import { formatDate, useStore } from '../../lib/store';
import { RISK_LABEL, sessionRisk } from '../../lib/risk';


export default function Overview() {
  const { sessions, checkins, analyses } = useStore();
  const review = [
    ...sessions.filter((s) => !s.reviewed && sessionRisk(s) !== 'none').map((s) => ({ id: s.id, at: s.at, text: RISK_LABEL[sessionRisk(s)], what: 'Talk with Asha', to: `/clinic/sessions#${s.id}` })),
    ...checkins.filter((c) => c.selfHarm).map((c) => ({ id: c.id, at: c.at, text: 'PHQ-9 question 9 answered above zero', what: `Total score ${c.score}` })),
    ...analyses.filter((a) => a.tier !== 'Low').map((a) => ({ id: a.id, at: a.at, text: `${a.tier} risk tier`, what: `Transcript ${a.code}` })),
  ].sort((a, b) => b.at - a.at);

  return (
    <div className="page sections">
      <div>
        <h1>Clinician overview</h1>
        <p className="lead">This preview shows what is saved in this browser. Team accounts and shared caseloads need the secure server described in the roadmap.</p>
      </div>
      <section>
        <h2>Needs your attention</h2>
        {review.length ? <ul className="list attention">{review.map((r) => (
          <li key={r.id}><div><strong>{r.text}</strong><p>{r.what}, {formatDate(r.at)}</p></div>{r.to && <Link to={r.to}>Review</Link>}</li>))}</ul>
          : <p className="empty">Nothing is flagged. A clear list does not rule out risk, because the checks can miss things.</p>}
      </section>
      <section>
        <h2>Questionnaire results</h2>
        {checkins.length ? (
          <div className="scroll"><table><thead><tr><th>Date</th><th>Questionnaire</th><th className="num">Score</th><th>Range</th></tr></thead>
            <tbody>{checkins.map((c) => <tr key={c.id}><td>{formatDate(c.at)}</td><td>{SCREENINGS[c.kind].title}</td><td className="num">{c.score} / {SCREENINGS[c.kind].max}</td><td>{band(c.kind, c.score)}</td></tr>)}</tbody></table></div>
        ) : <p className="empty">No questionnaires completed yet.</p>}
      </section>
      <section>
        <h2>Analysed transcripts</h2>
        {analyses.length ? (
          <div className="scroll"><table><thead><tr><th>Date</th><th>Client code</th><th className="num">Sentences</th><th>Risk tier</th></tr></thead>
            <tbody>{analyses.map((a) => <tr key={a.id}><td>{formatDate(a.at)}</td><td>{a.code}</td><td className="num">{a.count}</td><td>{a.tier}</td></tr>)}</tbody></table></div>
        ) : <p className="empty">No transcripts yet. <Link to="/clinic/transcript">Analyse one</Link></p>}
      </section>
    </div>
  );
}
