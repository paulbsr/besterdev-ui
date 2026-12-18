import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MdAdd } from 'react-icons/md';
import OAuth2APIClient from '../oauth2/OAuth2APIClient';
import EventNameField from './EventNameField';
import EventTimeField from './EventTimeField';
import CalendarTask from './CalendarTask';
import { TASKS_URL, calendarTasks, dateKey, eventPayload, formatTimeRange, shortTime, sortEvents } from './eventUtils';
import './UpcomingEvents.css';
import useRecordEditPermission from '../iam/useRecordEditPermission';

const DAYS_AHEAD = 7;
const EVENTS_URL = '/api/v1/calendar/events';
const dayFormat = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });

function formatDateKey(key) {
  const [year, month, day] = key.split('-').map(Number);
  return dayFormat.format(new Date(year, month - 1, day));
}

export default function UpcomingEvents() {
  const canEditRecords = useRecordEditPermission();
  const EventElement = canEditRecords ? 'button' : 'span';
  const [state, setState] = useState({ status: 'loading', events: [] });
  const [tasks, setTasks] = useState({ status: 'loading', items: [], undatedCount: 0 });
  const [now, setNow] = useState(() => Date.now());
  // editing.id is null while a new event is being added.
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [editError, setEditError] = useState('');

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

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

  useEffect(() => {
    let cancelled = false;
    OAuth2APIClient.get(TASKS_URL)
      .then((response) => {
        const { items, undatedCount } = calendarTasks(response.data, { includeCompleted: true });
        if (!cancelled) setTasks({ status: 'ready', items, undatedCount });
      })
      .catch((error) => {
        console.error('Unable to load upcoming tasks:', error);
        if (!cancelled) setTasks({ status: 'error', items: [], undatedCount: 0 });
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

  const startAdd = (date) => {
    setEditing({ id: null, date, title: '', startTime: '', endTime: '', description: '' });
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

    const isNew = editing.id === null;
    setSaving(true);
    setEditError('');
    try {
      if (isNew) {
        const response = await OAuth2APIClient.post(EVENTS_URL, eventPayload(editing));
        setState((current) => ({ ...current, events: [...current.events, response.data] }));
      } else {
        const response = await OAuth2APIClient.put(`${EVENTS_URL}/${editing.id}`, eventPayload(editing));
        setState((current) => ({
          ...current,
          events: current.events.map((event) => event.id === editing.id ? response.data : event),
        }));
      }
      setEditing(null);
    } catch (error) {
      console.error('Unable to save calendar event:', error);
      setEditError('Unable to save this event. Please try again.');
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

  if (state.status === 'loading' && tasks.status === 'loading') return <p className="upcoming-events-message">Loading events and tasks…</p>;

  const adding = editing?.id === null;
  const today = new Date(now);
  const todayKey = dateKey(today);
  const endKey = dateKey(new Date(today.getFullYear(), today.getMonth(), today.getDate() + DAYS_AHEAD - 1));
  const upcomingTasks = tasks.items.filter((task) => task.date >= todayKey && task.date <= endKey);
  const notices = (
    <>
      {state.status === 'loading' && <p className="upcoming-events-message">Loading events…</p>}
      {tasks.status === 'loading' && <p className="upcoming-events-message">Loading tasks…</p>}
      {state.status === 'error' && <p className="upcoming-events-message" role="alert">Unable to load events.</p>}
      {tasks.status === 'error' && <p className="upcoming-events-message" role="alert">Unable to load tasks.</p>}
      {tasks.undatedCount > 0 && (
        <p className="upcoming-events-message" role="status">
          {tasks.undatedCount} {tasks.undatedCount === 1 ? 'task has' : 'tasks have'} a missing or invalid target date and cannot be shown.
        </p>
      )}
    </>
  );
  if (state.events.length === 0 && upcomingTasks.length === 0 && !adding) {
    return (
      <>
        {notices}
        <div className="upcoming-events-empty">
          {state.status === 'ready' && tasks.status === 'ready' && (
            <p className="upcoming-events-message">No events or tasks in the next 7 days.</p>
          )}
          {state.status === 'ready' && <AddButton label={`Add event on ${formatDateKey(todayKey)}`} onClick={() => startAdd(todayKey)} />}
        </div>
      </>
    );
  }

  const byDate = sortEvents(state.events).reduce((groups, event) => {
    (groups[event.date] = groups[event.date] || { events: [], tasks: [] }).events.push(event);
    return groups;
  }, {});
  upcomingTasks.forEach((task) => {
    (byDate[task.date] = byDate[task.date] || { events: [], tasks: [] }).tasks.push(task);
  });
  if (adding && !byDate[editing.date]) byDate[editing.date] = { events: [], tasks: [] };

  const renderForm = () => (
    <form
      className="upcoming-event-form"
      aria-label={adding ? 'Add event' : 'Edit event'}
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
        <input
          className="upcoming-event-edit"
          aria-label="Event description"
          placeholder="Description"
          maxLength={1000}
          value={editing.description}
          onChange={(e) => setEditing({ ...editing, description: e.target.value })}
          disabled={saving}
        />
      </div>
      <div className="upcoming-event-actions">
        <button type="submit" disabled={saving}>Save</button>
        <button type="button" onClick={cancelEdit} disabled={saving}>Cancel</button>
        {!adding && (
          <button type="button" className="upcoming-event-delete" onClick={deleteEvent} disabled={saving}>Delete</button>
        )}
      </div>
      {editError && <p className="upcoming-event-error" role="alert">{editError}</p>}
    </form>
  );

  return (
    <>
    {notices}
    <ul className="upcoming-events">
      {Object.keys(byDate).sort().map((date) => {
        const heading = formatDateKey(date);
        return (
          <li key={date}>
            <div className="upcoming-events-heading">
              <Link to="/calendar" className="upcoming-events-date">{heading}</Link>
              <AddButton label={`Add event on ${heading}`} onClick={() => startAdd(date)} disabled={saving} />
            </div>
            {byDate[date].events.length > 0 && <DayTimeline events={byDate[date].events} />}
            <ol>
              {byDate[date].events.map((event) => (
                <li key={event.id} className={canEditRecords && editing?.id === event.id ? 'is-editing' : undefined}>
                  {canEditRecords && editing?.id === event.id ? renderForm() : (
                    <EventElement
                      type={canEditRecords ? 'button' : undefined}
                      className={`upcoming-event${event.endTime && new Date(`${event.date}T${event.endTime}`).getTime() <= now ? ' is-past' : ''}`}
                      title={canEditRecords ? 'Click to edit' : undefined}
                      disabled={canEditRecords ? saving : undefined}
                      onClick={canEditRecords ? () => startEdit(event) : undefined}
                    >
                      <span className="upcoming-event-time">{formatTimeRange(event)}</span>
                      <span className="upcoming-event-title">{event.title}</span>
                      <span className="upcoming-event-description">{event.description}</span>
                    </EventElement>
                  )}
                </li>
              ))}
              {byDate[date].tasks.map((task, index) => (
                <li key={task.id != null ? `task-${task.id}` : `task-missing-${index}`}>
                  <CalendarTask task={task} showPrefix showDetails={false} />
                </li>
              ))}
              {adding && editing.date === date && <li className="is-editing">{renderForm()}</li>}
            </ol>
          </li>
        );
      })}
    </ul>
    </>
  );
}

function AddButton({ label, onClick, disabled }) {
  return (
    <button type="button" className="upcoming-events-add" aria-label={label} title="Add event" onClick={onClick} disabled={disabled}>
      <MdAdd aria-hidden="true" />
    </button>
  );
}

const TIMELINE_COLORS = ['#e8590c', '#1c7ed6', '#2f9e44', '#ae3ec9', '#f08c00', '#0c8599'];

function minutesOf(time) {
  const [hours, minutes] = shortTime(time).split(':').map(Number);
  return hours * 60 + minutes;
}

const NAME_COLORS = { daniel: '#c75050', david: '#1971c2', helen: '#b5808f', paul: '#2f9e44' };

function colorFor(title) {
  const fixed = NAME_COLORS[title.trim().toLowerCase()];
  if (fixed) return fixed;
  let hash = 0;
  for (const char of title) hash = (hash * 31 + char.charCodeAt(0)) % 997;
  return TIMELINE_COLORS[hash % TIMELINE_COLORS.length];
}

function eventSpan(event) {
  const start = minutesOf(event.startTime);
  const end = event.endTime ? Math.max(minutesOf(event.endTime), start + 15) : start + 60;
  return { start, end: Math.min(end, 1440) };
}

function DayTimeline({ events }) {
  const timed = events.filter((event) => event.startTime);
  const spans = timed.map(eventSpan);
  const rangeStart = spans.length ? Math.floor(Math.min(...spans.map((s) => s.start)) / 60) * 60 : 0;
  let rangeEnd = spans.length ? Math.ceil(Math.max(...spans.map((s) => s.end)) / 60) * 60 : 1440;
  if (rangeEnd <= rangeStart) rangeEnd = rangeStart + 60;
  const length = rangeEnd - rangeStart;
  const ticks = [];
  for (let minute = rangeStart; minute <= rangeEnd; minute += 60) ticks.push(minute);

  const names = [...new Set(events.map((event) => event.title))];
  return (
    <div className="day-timeline" aria-hidden="true">
      {names.map((name) => (
        <div className="day-timeline-row" key={name}>
          <span className="day-timeline-name">{name}</span>
          <div className="day-timeline-track">
            {events.filter((event) => event.title === name).map((event) => {
              const label = [`${formatTimeRange(event) || 'All day'} ${event.title}`, event.description].filter(Boolean).join('\n');
              const color = colorFor(event.title);
              if (!event.startTime) {
                return <span key={event.id} className="day-timeline-block" style={{ left: 0, width: '100%', background: color, opacity: 0.45 }} title={label} />;
              }
              const { start, end } = eventSpan(event);
              return (
                <span
                  key={event.id}
                  className="day-timeline-block"
                  style={{ left: `${((start - rangeStart) / length) * 100}%`, width: `${((end - start) / length) * 100}%`, background: color }}
                  title={label}
                />
              );
            })}
          </div>
        </div>
      ))}
      <div className="day-timeline-row">
        <span className="day-timeline-name" />
        <div className="day-timeline-scale">
          {ticks.map((minute) => (
            <span key={minute} style={{ left: `${((minute - rangeStart) / length) * 100}%` }}>
              {String(Math.floor(minute / 60)).padStart(2, '0')}{length <= 480 ? ':00' : ''}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}