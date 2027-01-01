import { Link } from 'react-router-dom';
import { Phone } from 'lucide-react';
import { REGIONS } from '../lib/content';
import { useStore } from '../lib/store';

const tel = (number) => `tel:${number.replace(/\s/g, '')}`;

/** Real people to contact. Shown in a crisis and on the safety page. */
export default function Help({ urgent = false, showPlan = true }) {
  const { settings } = useStore();
  const region = REGIONS[settings.region];
  return (
    <section className={`help ${urgent ? 'help-urgent' : ''}`} role={urgent ? 'alert' : undefined}>
      <h2>{urgent ? 'Please talk to a person now' : 'Talk to a person'}</h2>
      <p>{region.name}. {region.note}.</p>
      <div className="row">
        <a className="button button-help" href={tel(region.number)}><Phone size={18} aria-hidden="true" /> Call {region.number}</a>
        <a className="button button-quiet" href={tel(region.emergency)}>Emergency {region.emergency}</a>
        {showPlan && <Link className="button button-quiet" to="/safety">Open my safety plan</Link>}
      </div>
      <p className="small">Somewhere else? Find a local line at <a href="https://findahelpline.com" target="_blank" rel="noreferrer">findahelpline.com</a>.</p>
    </section>
  );
}
