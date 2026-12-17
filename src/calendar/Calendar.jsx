import { useEffect, useState } from 'react';
import OAuth2APIClient from '../oauth2/OAuth2APIClient';
import { MdAdd, MdCalendarMonth, MdChevronLeft, MdChevronRight } from 'react-icons/md';
import { TASKS_URL, calendarTasks, dateKey, eventPayload, formatTimeRange, shortTime, sortEvents } from './eventUtils';
import CalendarTask from './CalendarTask';
import EventNameField from './EventNameField';
import EventTimeField from './EventTimeField';
import useRecordEditPermission from '../iam/useRecordEditPermission';

const EVENTS_URL = '/api/v1/calendar/events';
const weekdays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const monthFormat = new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric' });
const dateFormat = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

export default function Calendar() {
  const canEditRecords = useRecordEditPermission();
  const EventElement = canEditRecords ? 'button' : 'span';
  const [today, setToday] = useState(() => new Date());
  const [month, setMonth] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));
  const [selectedDate, setSelectedDate] = useState(null);
  const [title, setTitle] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [description, setDescription] = useState('');
  const [formKey, setFormKey] = useState(0);
  const [calendar, setCalendar] = useState({ events: [], error: '' });
  const [tasks, setTasks] = useState({ items: [], undatedCount: 0, error: '' });
  const [formError, setFormError] = useState('');
  const [editing, setEditing] = useState(null);
  const firstDayOffset = (month.getDay() + 6) % 7;
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cellCount = Math.ceil((firstDayOffset + daysInMonth) / 7) * 7;

  const resetForm = () => {
    setTitle('');
    setFormKey((current) => current + 1);
    setStartTime('');
    setEndTime('');
    setDescription('');
    setFormError('');
  };

  const changeMonth = (offset) => {
    setMonth(new Date(month.getFullYear(), month.getMonth() + offset, 1));
    setSelectedDate(null);
    setEditing(null);
    resetForm();
  };

  const selectDate = (date) => {
    const key = dateKey(date);
    if (key === selectedDate) return;
    setSelectedDate(key);
    setEditing(null);
    resetForm();
  };

  const monthStart = dateKey(new Date(month.getFullYear(), month.getMonth(), 1));
  const monthEnd = dateKey(new Date(month.getFullYear(), month.getMonth() + 1, 0));

  useEffect(() => {
    let cancelled = false;
    OAuth2APIClient.get(EVENTS_URL, { params: { from: monthStart, to: monthEnd } })
      .then((response) => {
        if (!cancelled) setCalendar({ events: response.data, error: '' });
      })
      .catch((error) => {
        console.error('Unable to load calendar events:', error);
        if (!cancelled) setCalendar({ events: [], error: 'Unable to load calendar events. Please try again.' });
      });
    return () => { cancelled = true; };
  }, [monthStart, monthEnd]);

  useEffect(() => {
    let cancelled = false;
    OAuth2APIClient.get(TASKS_URL)
      .then((response) => {
        const { items, undatedCount } = calendarTasks(response.data);
        if (!cancelled) setTasks({ items, undatedCount, error: '' });
      })
      .catch((error) => {
        console.error('Unable to load calendar tasks:', error);
        if (!cancelled) setTasks({ items: [], undatedCount: 0, error: 'Unable to load tasks for the calendar. Please try again.' });
      });
    return () => { cancelled = true; };
  }, []);

  const addEvent = async (event) => {
    event.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setFormError('Enter an event name.');
      return;
    }
    if (endTime && (!startTime || endTime < startTime)) {
      setFormError('The end time must be after the start time.');
      return;
    }
    try {
      const response = await OAuth2APIClient.post(EVENTS_URL, eventPayload({ date: selectedDate, title, startTime, endTime, description }));
      setCalendar((current) => ({ ...current, events: sortEvents([...current.events, response.data]) }));
      resetForm();
    } catch (error) {
      console.error('Unable to save calendar event:', error);
      setFormError('Unable to save this event. Please try again.');
    }
  };
  const startEdit = (calendarEvent) => {
    setSelectedDate(calendarEvent.date);
    setEditing({
      id: calendarEvent.id,
      title: calendarEvent.title || '',
      startTime: shortTime(calendarEvent.startTime),
      endTime: shortTime(calendarEvent.endTime),
      description: calendarEvent.description || '',
    });
    resetForm();
  };

  const saveEdit = async (event) => {
    event.preventDefault();
    const trimmedTitle = editing.title.trim();
    const original = calendar.events.find((item) => item.id === editing.id);
    if (!trimmedTitle) {
      setFormError('Enter an event name.');
      return;
    }
    if (editing.endTime && (!editing.startTime || editing.endTime < editing.startTime)) {
      setFormError('The end time must be after the start time.');
      return;
    }
    try {
      const response = await OAuth2APIClient.put(`${EVENTS_URL}/${editing.id}`, eventPayload({
        ...original,
        title: trimmedTitle,
        startTime: editing.startTime,
        endTime: editing.endTime,
        description: editing.description,
      }));
      setCalendar((current) => ({
        ...current,
        events: sortEvents(current.events.map((item) => (item.id === editing.id ? response.data : item))),
      }));
      setEditing(null);
      setFormError('');
    } catch (error) {
      console.error('Unable to update calendar event:', error);
      setFormError('Unable to update this event. Please try again.');
    }
  };

  const deleteEdit = async () => {
    try {
      await OAuth2APIClient.delete(`${EVENTS_URL}/${editing.id}`);
      setCalendar((current) => ({ ...current, events: current.events.filter((item) => item.id !== editing.id) }));
      setEditing(null);
      setFormError('');
    } catch (error) {
      console.error('Unable to delete calendar event:', error);
      setFormError('Unable to delete this event. Please try again.');
    }
  };
  return (
    <main className="calendar-page">
      <header className="calendar-header">
        <div className="calendar-heading">
          <span className="calendar-icon" aria-hidden="true"><MdCalendarMonth /></span>
          <div>
            <p className="calendar-eyebrow">PERSONAL PLANNING</p>
            <h1>Calendar</h1>
            <p className="calendar-subtitle">Select a day to add and view events. Active tasks appear on their target dates.</p>
          </div>
        </div>
        
      </header>

      {calendar.error && <p className="calendar-error" role="alert">{calendar.error}</p>}
      {tasks.error && <p className="calendar-error" role="alert">{tasks.error}</p>}
      {tasks.undatedCount > 0 && (
        <p className="calendar-error" role="status">
          {tasks.undatedCount} active {tasks.undatedCount === 1 ? 'task has' : 'tasks have'} a missing or invalid target date and cannot be shown.
        </p>
      )}

        <section className="calendar-panel" aria-label="Monthly calendar">
          <div className="calendar-toolbar">
            <h2 aria-live="polite">{monthFormat.format(month)}</h2>
            <div className="calendar-navigation">
              <button type="button" onClick={() => changeMonth(-1)} aria-label="Previous month"><MdChevronLeft aria-hidden="true" /></button>
              <button type="button" onClick={() => {
                const now = new Date();
                setToday(now);
                setMonth(new Date(now.getFullYear(), now.getMonth(), 1));
                selectDate(now);
              }}>Today</button>
              <button type="button" onClick={() => changeMonth(1)} aria-label="Next month"><MdChevronRight aria-hidden="true" /></button>
            </div>
          </div>
          <div className="calendar-grid-scroll">
            <div className="calendar-grid">
              {weekdays.map((day) => <div className="calendar-weekday" key={day}>{day}</div>)}
              {Array.from({ length: cellCount }, (_, index) => {
                const day = index - firstDayOffset + 1;
                if (day < 1 || day > daysInMonth) return <div className="calendar-blank" key={`blank-${index}`} />;
                const date = new Date(month.getFullYear(), month.getMonth(), day);
                const key = dateKey(date);
                const dayEvents = sortEvents(calendar.events.filter((event) => event.date === key));
                const dayTasks = tasks.items.filter((task) => task.date === key);
                const eventNames = dayEvents.map((event) => event.title).join(', ');
                const taskNames = dayTasks.map((task) => task.taskname || 'Untitled task').join(', ');
                return (
                  <div key={key} onClick={() => selectDate(date)} className={`calendar-day${key === selectedDate ? ' is-selected' : ''}${key === dateKey(today) ? ' is-today' : ''}`}>
                    <button
                      type="button"
                      className="calendar-day-select"
                      aria-label={`${dateFormat.format(date)}, ${dayEvents.length} ${dayEvents.length === 1 ? 'event' : 'events'}${eventNames ? `: ${eventNames}` : ''}${dayTasks.length ? `, ${dayTasks.length} ${dayTasks.length === 1 ? 'task' : 'tasks'}: ${taskNames}` : ''}`}
                      aria-pressed={key === selectedDate}
                    >
                      <span className="calendar-day-number">{day}</span>
                    </button>
                    <button
                      type="button"
                      className="calendar-day-add"
                      aria-label={`Add event on ${dateFormat.format(date)}`}
                      onClick={(e) => { e.stopPropagation(); setEditing(null); selectDate(date); }}
                    >
                      <MdAdd aria-hidden="true" />
                    </button>
                    <div className="calendar-day-events">
                      {dayEvents.map((event) => (
                        canEditRecords && editing?.id === event.id ? (
                          <form
                            key={event.id}
                            className="calendar-event-form"
                            aria-label="Edit event"
                            onSubmit={saveEdit}
                            onClick={(e) => e.stopPropagation()}
                            onKeyDown={(e) => { if (e.key === 'Escape') { setEditing(null); setFormError(''); } }}
                          >
                            <EventNameField value={editing.title} onChange={(value) => setEditing({ ...editing, title: value })} autoFocus />
                            <div className="calendar-event-times">
                              <EventTimeField label="From" value={editing.startTime} onChange={(value) => setEditing({ ...editing, startTime: value })} />
                              <EventTimeField label="To" value={editing.endTime} onChange={(value) => setEditing({ ...editing, endTime: value })} />
                            </div>
                            <textarea
                              aria-label="Event description"
                              value={editing.description}
                              onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                              maxLength={1000}
                              rows={2}
                              placeholder="Description"
                            />
                            <button type="submit" className="calendar-event-add">Save</button>
                            <button type="button" className="calendar-event-add" onClick={() => { setEditing(null); setFormError(''); }}>Cancel</button>
                            <button type="button" className="calendar-event-add" onClick={deleteEdit}>Delete</button>
                          </form>                        ) : (
                          <EventElement type={canEditRecords ? 'button' : undefined} className="calendar-event" key={event.id} onClick={canEditRecords ? (e) => { e.stopPropagation(); startEdit(event); } : undefined} title={canEditRecords ? 'Click to edit' : undefined}>
                            {formatTimeRange(event) && <span className="calendar-event-time">{formatTimeRange(event)} </span>}
                            {event.title}
                            {event.description && <span className="calendar-event-description"> {event.description}</span>}
                          </EventElement>
                        )
                      ))}
                      {dayTasks.map((task, index) => (
                        <CalendarTask task={task} key={task.id != null ? `task-${task.id}` : `task-missing-${index}`} />
                      ))}
                    </div>
                    {/* <p className="calendar-event-hint">Enter to save, clear to delete, Esc to cancel</p> */}
                    {canEditRecords && editing && formError && dayEvents.some((event) => event.id === editing.id) && (
                      <p className="calendar-error" role="alert">{formError}</p>
                    )}                    {key === selectedDate && (!editing || !canEditRecords) && (
                      <form className="calendar-event-form" onSubmit={addEvent} aria-label={`Add event on ${dateFormat.format(date)}`}>
                        <EventNameField key={formKey} value={title} onChange={setTitle} autoFocus />
                        <div className="calendar-event-times">
                          <EventTimeField label="From" value={startTime} onChange={setStartTime} />
                          <EventTimeField label="To" value={endTime} onChange={setEndTime} />
                        </div>
                        <textarea
                          aria-label="Event description"
                          value={description}
                          onChange={(event) => setDescription(event.target.value)}
                          maxLength={1000}
                          rows={2}
                          placeholder="Description"
                        />
                        <button type="submit" className="calendar-event-add">Add</button>
                        {formError && <p className="calendar-error" role="alert">{formError}</p>}
                        {/* <span className="calendar-event-hint">Press Enter to save</span> */}
                      </form>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

    </main>
  );
}
