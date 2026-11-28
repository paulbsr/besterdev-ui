import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import OAuth2APIClient from '../oauth2/OAuth2APIClient';
import EventNameField from './EventNameField';
import EventTimeField from './EventTimeField';
import { eventPayload, formatTimeRange, shortTime, sortEvents } from './eventUtils';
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

  const startEdit = (event) => {
    setEditing({
      id: event.id,
      date: event.date,
      title: event.title,
      startTime: shortTime(event.startTime),
      endTime: shortTime(event.endTime),
      description: event.description || '',
    });
    setEditError('');
  };

  const cancelEdit = () => {
    setEditing(null);
    setEditError('');
  };

  const saveEdit = async () => {
    if (saving) return;
    if (!editing.title.trim()) {
      setEditError('Enter an event name.');
      return;
    }
    if (editing.endTime && (!editing.startTime || editing.endTime < editing.startTime)) {
      setEditError('The end time must be after the start time.');
      return;
    }

    setSaving(true);
    setEditError('');
    try {
      const response = await OAuth2APIClient.put(`${EVENTS_URL}/${editing.id}`, eventPayload(editing));
      setState((current) => ({
        ...current,
        events: current.events.map((event) => event.id === editing.id ? response.data : event),
      }));
      setEditing(null);
    } catch (error) {
      console.error('Unable to update calendar event:', error);
      setEditError('Unable to update this event. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const deleteEvent = async () => {
    if (saving) return;
    setSaving(true);
    setEditError('');
    try {
      await OAuth2APIClient.delete(`${EVENTS_URL}/${editing.id}`);
      setState((current) => ({
        ...current,
        events: current.events.filter((event) => event.id !== editing.id),
      }));
      setEditing(null);
    } catch (error) {
      console.error('Unable to delete calendar event:', error);
      setEditError('Unable to delete this event. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  if (state.status === 'loading') return <p className="upcoming-events-message">Loading events…</p>;
  if (state.status === 'error') return <p className="upcoming-events-message" role="alert">Unable to load events.</p>;
  if (state.events.length === 0) return <p className="upcoming-events-message">No events in the next 7 days.</p>;

  const byDate = sortEvents(state.events).reduce((groups, event) => {
    (groups[event.date] = groups[event.date] || []).push(event);
    return groups;
  }, {});

  const setField = (field) => (e) => setEditing({ ...editing, [field]: e.target.value });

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
                    <form
                      className="upcoming-event-form"
                      aria-label="Edit event"
                      onSubmit={(e) => { e.preventDefault(); saveEdit(); }}
                      onKeyDown={(e) => { if (e.key === 'Escape') cancelEdit(); }}
                    >
                      <div className="upcoming-event-fields">
                      <EventNameField
                        className="upcoming-event-edit"
                        value={editing.title}
                        onChange={(title) => setEditing({ ...editing, title })}
                        disabled={saving}
                        autoFocus
                      />
                      <div className="upcoming-event-times">
                        <EventTimeField label="From" className="upcoming-event-edit" value={editing.startTime} onChange={(startTime) => setEditing({ ...editing, startTime })} disabled={saving} />
                        <EventTimeField label="To" className="upcoming-event-edit" value={editing.endTime} onChange={(endTime) => setEditing({ ...editing, endTime })} disabled={saving} />
                      </div>
                      <textarea
                        className="upcoming-event-edit"
                        aria-label="Event description"
                        placeholder="Description"
                        rows={1}
                        maxLength={1000}
                        value={editing.description}
                        onChange={setField('description')}
                        disabled={saving}
                      />
                      </div>
                      <div className="upcoming-event-actions">
                        <button type="submit" disabled={saving}>Save</button>
                        <button type="button" onClick={cancelEdit} disabled={saving}>Cancel</button>
                        <button type="button" className="upcoming-event-delete" onClick={deleteEvent} disabled={saving}>Delete</button>
                      </div>
                      {editError && <p className="upcoming-event-error" role="alert">{editError}</p>}
                    </form>
                  ) : (
                    <button
                      type="button"
                      className="upcoming-event"
                      title="Click to edit"
                      disabled={saving}
                      onClick={() => startEdit(event)}
                    >
                      {formatTimeRange(event) && <span className="upcoming-event-time">{formatTimeRange(event)}</span>}
                      {event.title}
                      {event.description && <span className="upcoming-event-description">{event.description}</span>}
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
