import { useEffect, useRef, useState } from 'react';
import useRecordEditPermission from '../iam/useRecordEditPermission';
import { subscribe } from './ConsoleCapture';
import './ConsoleFrame.css';

export default function ConsoleFrame() {
  const canEditRecords = useRecordEditPermission();
  return canEditRecords ? <DiagnosticsPanel /> : null;
}

function DiagnosticsPanel() {
  const [logs, setLogs] = useState([]);
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [online, setOnline] = useState(navigator.onLine);
  const [backend, setBackend] = useState('No request observed');
  const [copyStatus, setCopyStatus] = useState('');
  const bodyRef = useRef(null);

  useEffect(() => subscribe((entry) => {
    setLogs((previous) => [...previous, entry].slice(-200));
    if (entry.kind === 'api') {
      setBackend(entry.receivedResponse ? 'Responded to the last observed request' : 'No response to the last observed request');
    }
  }), []);

  useEffect(() => {
    const updateOnline = () => setOnline(navigator.onLine);
    window.addEventListener('online', updateOnline);
    window.addEventListener('offline', updateOnline);
    return () => {
      window.removeEventListener('online', updateOnline);
      window.removeEventListener('offline', updateOnline);
    };
  }, []);

  const visible = logs.filter((entry) => {
    const line = `${entry.type} ${entry.page} ${entry.message}`.toLowerCase();
    return (filter === 'all' || entry.type === filter) && line.includes(search.toLowerCase());
  });

  useEffect(() => {
    if (open && bodyRef.current) bodyRef.current.scrollTop = bodyRef.current.scrollHeight;
  }, [logs, open]);

  const copyDiagnostics = async () => {
    const lines = [
      `Browser connection: ${online ? 'Online' : 'Offline'}`,
      `Backend: ${backend}`,
      ...visible.map(formatEntry),
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopyStatus('Diagnostics copied.');
    } catch (error) {
      setCopyStatus('Unable to copy diagnostics. Check clipboard permissions.');
    }
  };

  if (!open) {
    return <button type="button" className="diagnostics-toggle" aria-label="Show console output" onClick={() => setOpen(true)}>🖥️</button>;
  }

  return (
    <section className="diagnostics-panel" aria-label="Console Output">
      <header className="diagnostics-header">
        <strong>Console Output</strong>
        <button type="button" onClick={() => setOpen(false)} aria-label="Close console output">×</button>
      </header>
      <div className="diagnostics-status">
        <span>Browser connection: {online ? 'Online' : 'Offline'}</span>
        <span>Backend: {backend}</span>
      </div>
      <div className="diagnostics-controls">
        <label>Severity
          <select value={filter} onChange={(event) => setFilter(event.target.value)}>
            <option value="all">All</option>
            <option value="log">Info</option>
            <option value="warn">Warnings</option>
            <option value="error">Errors</option>
          </select>
        </label>
        <label>Search
          <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} />
        </label>
        <button type="button" onClick={() => { setLogs([]); setCopyStatus(''); }}>Clear</button>
        <button type="button" onClick={copyDiagnostics}>Copy</button>
      </div>
      <p className="diagnostics-privacy">Raw messages, URLs and request data are omitted for privacy. API activity covers the shared API client only.</p>
      <div className="diagnostics-body" ref={bodyRef} aria-label="Diagnostic entries">
        {visible.length === 0 ? <p>No matching diagnostics.</p> : visible.map((entry, index) => (
          <div className={`diagnostics-entry diagnostics-${entry.type}`} key={index}>{formatEntry(entry)}</div>
        ))}
      </div>
      {copyStatus && <p className="diagnostics-copy-status" role="status">{copyStatus}</p>}
    </section>
  );
}

function formatEntry(entry) {
  return `[${new Date(entry.time).toLocaleTimeString()}] [${entry.type.toUpperCase()}] ${entry.page}: ${entry.message}`;
}
