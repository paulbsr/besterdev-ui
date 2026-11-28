import { useState } from 'react';

export const EVENT_NAMES = ['Paul', 'Helen', 'Daniel', 'David'];
const OTHER = '__other__';

// Dropdown of known names plus "Other…", which reveals a free-text input.
export default function EventNameField({ value, onChange, disabled, autoFocus, className, customClassName }) {
  const [custom, setCustom] = useState(() => value !== '' && !EVENT_NAMES.includes(value));

  const handleSelect = (e) => {
    if (e.target.value === OTHER) {
      setCustom(true);
      onChange('');
    } else {
      setCustom(false);
      onChange(e.target.value);
    }
  };

  return (
    <>
      <select
        className={className}
        aria-label="Event name"
        value={custom ? OTHER : value}
        onChange={handleSelect}
        disabled={disabled}
        autoFocus={autoFocus}
      >
        <option value="" disabled>Select a name</option>
        {EVENT_NAMES.map((name) => <option key={name} value={name}>{name}</option>)}
        <option value={OTHER}>Other…</option>
      </select>
      {custom && (
        <input
          className={customClassName || className}
          aria-label="Custom event name"
          placeholder="Enter a name"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          maxLength={200}
          disabled={disabled}
          autoFocus
        />
      )}
    </>
  );
}
