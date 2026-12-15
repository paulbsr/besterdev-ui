import { parseTaskDate } from '../tasks/taskDate';

export const TASKS_URL = '/api/v1/tasks';
export const taskStatusLabels = { START: 'Start', WIP: 'In progress', PROBLEM: 'Issue', DONE: 'Complete' };

export function dateKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export function calendarTasks(data, { includeCompleted = false } = {}) {
  if (!Array.isArray(data)) throw new Error('The task API returned an unexpected response.');
  const items = [];
  let undatedCount = 0;
  data.forEach((task) => {
    if (!task || !Object.prototype.hasOwnProperty.call(taskStatusLabels, task.taskstatus)) return;
    if (task.taskstatus === 'DONE' && !includeCompleted) return;
    const date = parseTaskDate(task.tasktargetdate);
    if (!date) {
      undatedCount += 1;
      return;
    }
    items.push({ ...task, date: dateKey(date) });
  });
  return { items, undatedCount };
}

// Days ascending; within a day, earliest start time first and all-day events last.
export function compareEvents(a, b) {
  if (a.date !== b.date) return a.date < b.date ? -1 : 1;
  const aTime = a.startTime || '';
  const bTime = b.startTime || '';
  if (aTime !== bTime) {
    if (!aTime) return 1;
    if (!bTime) return -1;
    return aTime < bTime ? -1 : 1;
  }
  return a.id - b.id;
}

export function sortEvents(events) {
  return [...events].sort(compareEvents);
}

export function shortTime(time) {
  return time ? time.slice(0, 5) : '';
}

export function formatTimeRange(event) {
  const start = shortTime(event.startTime);
  const end = shortTime(event.endTime);
  if (start && end) return `${start}–${end}`;
  return start;
}

// Sends the editable fields; blank optional values become null.
export function eventPayload(fields) {
  return {
    date: fields.date,
    title: fields.title.trim(),
    startTime: fields.startTime || null,
    endTime: fields.endTime || null,
    description: fields.description?.trim() || null,
  };
}
