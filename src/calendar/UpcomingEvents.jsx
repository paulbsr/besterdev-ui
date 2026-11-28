import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import OAuth2APIClient from '../oauth2/OAuth2APIClient';
import './UpcomingEvents.css';

const DAYS_AHEAD = 7;
const EVENTS_URL = '/api/v1/calendar/events';
const dayFormat = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });

function dateKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export default function UpcomingEvents() {
  const [state, setState] = useState({ status: 'loading', events: [] });
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [editError, setEditError] = useState('');

  useEffect(() => {
    let cancelled = false;
    const start = new Date();
    const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + DAYS_AHEAD - 1);
    OAuth2APIClient.get(EVENTS_URL, { params: { from: dateKey(start), to: dateKey(end) } })
      .then((response) => { if (!cancelled) setState({ status: 'ready', events: response.data }); })
      .catch((error) => {
        console.error('Unable to load upcoming events:', error);
        if (!cancelled) setState({ status: 'error', events: [] });
      });
    return () => { cancelled = true; };
  }, []);

  const saveEdit = async () => {
    if (saving) return;
    const title = editing.title.trim();
    const original = state.events.find((event) => event.id === editing.id);
    if (title === original.title) {
      setEditing(null);
      setEditError('');
      return;
    }

    setSaving(true);
    setEditError('');
    try {
      if (!title) {
        await OAuth2APIClient.delete(`${EVENTS_URL}/${editing.id}`);
        setState((current) => ({
          ...current,
          events: current.events.filter((event) => event.id !== editing.id),
        }));
      } else {
        const response = await OAuth2APIClient.put(`${EVENTS_URL}/${editing.id}`, { date: original.date, title });
        setState((current) => ({
          ...current,
          events: current.events.map((event) => event.id === editing.id ? response.data : event),
        }));
      }
      setEditing(null);
    } catch (error) {
      console.error('Unable to update calendar event:', error);
      setEditError('Unable to update this event. Please try again.');
    } finally {
      setSaving(false);
    }
  };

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
              {byDate[date].map((event) => (
                <li key={event.id}>
                  {editing?.id === event.id ? (
                    <>
                      <input
                        className="upcoming-event-edit"
                        aria-label="Edit event name"
                        value={editing.title}
                        onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                        onKeyDown={(e) => {
                          if (e.nativeEvent.isComposing) return;
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            saveEdit();
                          }
                          if (e.key === 'Escape') {
                            setEditing(null);
                            setEditError('');
                          }
                        }}
                        maxLength={200}
                        disabled={saving}
                        autoFocus
                      />
                      <p className="upcoming-event-hint">Enter to save, clear to delete, Esc to cancel</p>
                      {editError && <p className="upcoming-event-error" role="alert">{editError}</p>}
                    </>
                  ) : (
                    <button
                      type="button"
                      className="upcoming-event"
                      title="Click to edit"
                      disabled={saving}
                      onClick={() => { setEditing({ id: event.id, title: event.title }); setEditError(''); }}
                    >
                      {event.title}
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </li>
        );
      })}
    </ul>
  );
}
