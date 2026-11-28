import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import OAuth2APIClient from '../oauth2/OAuth2APIClient';
import './UpcomingEvents.css';

const DAYS_AHEAD = 7;
const dayFormat = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });

function dateKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export default function UpcomingEvents() {
  const [state, setState] = useState({ status: 'loading', events: [] });

  useEffect(() => {
    let cancelled = false;
    const start = new Date();
    const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + DAYS_AHEAD - 1);
    OAuth2APIClient.get('/api/v1/calendar/events', { params: { from: dateKey(start), to: dateKey(end) } })
      .then((response) => { if (!cancelled) setState({ status: 'ready', events: response.data }); })
      .catch((error) => {
        console.error('Unable to load upcoming events:', error);
        if (!cancelled) setState({ status: 'error', events: [] });
      });
    return () => { cancelled = true; };
  }, []);

  if (state.status === 'loading') return <p className="upcoming-events-message">Loading events…</p>;
  if (state.status === 'error') return <p className="upcoming-events-message" role="alert">Unable to load events.</p>;
  if (state.events.length === 0) return <p className="upcoming-events-message">No events in the next 7 days.</p>;

  const byDate = state.events.reduce((groups, event) => {
    (groups[event.date] = groups[event.date] || []).push(event);
    return groups;
  }, {});

  return (
    <ul className="upcoming-events">
      {Object.keys(byDate).sort().map((date) => {
        const [year, month, day] = date.split('-').map(Number);
        return (
          <li key={date}>
            <Link to="/calendar" className="upcoming-events-date">{dayFormat.format(new Date(year, month - 1, day))}</Link>
            <ul>
              {byDate[date].map((event) => <li key={event.id}>{event.title}</li>)}
            </ul>
          </li>
        );
      })}
    </ul>
  );
}
