const HOURS = Array.from({ length: 24 }, (_, hour) => String(hour).padStart(2, '0'));
const MINUTES = ['00', '15', '30', '45'];

// Time picker limited to quarter-hour minutes; value is "HH:mm" or "".
export default function EventTimeField({ label, value, onChange, disabled, className }) {
  const [hour, minute] = value ? value.split(':') : ['', ''];
  const minuteOptions = minute && !MINUTES.includes(minute) ? [...MINUTES, minute].sort() : MINUTES;

  return (
    <div className="event-time-field" role="group" aria-label={label}>
      <span className="event-time-label">{label}</span>
      <div className="event-time-selects">
        <select
          className={className}
          aria-label={`${label} hour`}
          value={hour}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value ? `${e.target.value}:${minute || '00'}` : '')}
        >
          <option value="">--</option>
          {HOURS.map((h) => <option key={h} value={h}>{h}</option>)}
        </select>
        <select
          className={className}
          aria-label={`${label} minutes`}
          value={minute}
          disabled={disabled || !hour}
          onChange={(e) => onChange(`${hour}:${e.target.value}`)}
        >
          {!hour && <option value="">--</option>}
          {minuteOptions.map((m) => <option key={m} value={m}>{m}</option>)}
        </select>
      </div>
    </div>
  );
}
