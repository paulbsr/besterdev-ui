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
