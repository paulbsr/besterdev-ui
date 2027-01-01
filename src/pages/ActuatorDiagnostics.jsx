import React, { useEffect, useRef, useState } from 'react';
import { requestIamApi } from '../iam/IamApiClient';

const BASE_PATH = '/api/v1/actuator';
const LOG_LEVELS = ['TRACE', 'DEBUG', 'INFO', 'WARN', 'ERROR', 'FATAL', 'OFF'];

const READ_ACTIONS = [
  { title: 'Health', path: '/health' },
  { title: 'Memory', path: '/memory' },
  { title: 'Threads', path: '/threads' },
  { title: 'Available metrics', path: '/metrics' },
  { title: 'Request mappings', path: '/mappings' },
  { title: 'Migration history', path: '/flyway' },
  { title: 'Thread dump', path: '/threaddump' },
  { title: 'Recent HTTP exchanges', path: '/httpexchanges' },
  { title: 'Endpoint discovery', path: '' },
];

export default function ActuatorDiagnostics({ getAccessTokenSilently, apiBaseUrl }) {
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const activeRequest = useRef(null);
  const resultHeading = useRef(null);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [metricName, setMetricName] = useState('');
  const [metricTag, setMetricTag] = useState('');
  const [loggerName, setLoggerName] = useState('');
  const [loggerLevel, setLoggerLevel] = useState('INFO');
  const [cacheName, setCacheName] = useState('');
  const [cacheManager, setCacheManager] = useState('');
  const [pendingCache, setPendingCache] = useState(null);
  const [confirmHeapDump, setConfirmHeapDump] = useState(false);

  useEffect(() => () => {
    if (activeRequest.current) activeRequest.current.abort();
  }, []);

  const run = async (title, path, options = {}, successMessage) => {
    if (busyRef.current) return false;
    const controller = new AbortController();
    activeRequest.current = controller;
    busyRef.current = true;
    setBusy(true);
    setError('');
    setResult(null);
    try {
      const data = await requestIamApi(getAccessTokenSilently, `${BASE_PATH}${path}`, {
        baseUrl: apiBaseUrl,
        ...options,
        signal: controller.signal,
      });
      if (controller.signal.aborted) return false;
      if (options.responseType === 'blob') {
        const url = URL.createObjectURL(data);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'besterdev-heapdump.hprof';
        document.body.appendChild(link);
        try {
          link.click();
        } finally {
          link.remove();
          setTimeout(() => URL.revokeObjectURL(url), 0);
        }
      }
      setResult({ title, data: options.responseType === 'blob' ? null : data, message: successMessage });
      if (resultHeading.current) resultHeading.current.focus();
      return true;
    } catch (failure) {
      if (!controller.signal.aborted) {
        setError(`${title}: ${failure.message || 'An unexpected error occurred.'}`);
        if (resultHeading.current) resultHeading.current.focus();
      }
      return false;
    } finally {
      if (activeRequest.current === controller) {
        activeRequest.current = null;
        busyRef.current = false;
        if (!controller.signal.aborted) setBusy(false);
      }
    }
  };

  const cancelRequest = () => {
    if (activeRequest.current) activeRequest.current.abort();
    activeRequest.current = null;
    busyRef.current = false;
    setBusy(false);
    setResult({ title: 'Request cancelled', message: 'Diagnostic request cancelled.' });
  };

  const showMetric = (event) => {
    event.preventDefault();
    const name = metricName.trim();
    if (!name) return;
    const params = new URLSearchParams();
    if (metricTag.trim()) params.append('tag', metricTag.trim());
    const query = params.toString();
    run(`Metric: ${name}`, `/metrics/${encodeURIComponent(name)}${query ? `?${query}` : ''}`);
  };

  const updateLogger = (event) => {
    event.preventDefault();
    const name = loggerName.trim();
    if (!name) return;
    run('Logging level', '/loggers', {
      method: 'PUT',
      body: JSON.stringify({ name, level: loggerLevel === 'INHERIT' ? null : loggerLevel }),
    }, `Logging level updated for ${name}.`);
  };

  const confirmClearCache = async () => {
    if (!pendingCache) return;
    const params = new URLSearchParams();
    if (pendingCache.manager) params.set('cacheManager', pendingCache.manager);
    const query = params.toString();
    const success = await run('Clear cache',
      `/caches/${encodeURIComponent(pendingCache.name)}${query ? `?${query}` : ''}`,
      { method: 'DELETE' }, `Cache ${pendingCache.name} cleared.`);
    if (success) setPendingCache(null);
  };

  const downloadHeapDump = async () => {
    const success = await run('Heap dump', '/heapdump', { responseType: 'blob' },
      'Heap dump download started.');
    if (success) setConfirmHeapDump(false);
  };

  return (
    <>
      <section className="home-panel actuator-panel" aria-labelledby="actuator-diagnostics-heading">
        <div className="home-panel-heading"><h2 id="actuator-diagnostics-heading">Diagnostics</h2></div>
        <p className="actuator-description">Select a diagnostic to inspect its latest response.</p>
        <div className="actuator-actions">
          {READ_ACTIONS.map(({ title, path }) => (
            <button key={title} type="button" disabled={busy} onClick={() => run(title, path)}>{title}</button>
          ))}
        </div>
        <form className="actuator-form" onSubmit={showMetric}>
          <label>Metric name
            <input value={metricName} onChange={(event) => setMetricName(event.target.value)} placeholder="jvm.memory.used" required />
          </label>
          <label>Metric tag (optional)
            <input value={metricTag} onChange={(event) => setMetricTag(event.target.value)} placeholder="area:heap" />
          </label>
          <button type="submit" disabled={busy || !metricName.trim()}>Show metric</button>
        </form>
        <div className="actuator-danger-zone">
          {!confirmHeapDump ? (
            <button type="button" disabled={busy} onClick={() => setConfirmHeapDump(true)}>Download heap dump</button>
          ) : (
            <div className="actuator-confirmation">
              <p>Heap dumps can be large, use server and browser resources, and contain sensitive data.</p>
              <div className="actuator-actions">
                <button type="button" disabled={busy} onClick={downloadHeapDump}>Confirm heap dump download</button>
                <button type="button" disabled={busy} onClick={() => setConfirmHeapDump(false)}>Cancel heap dump</button>
              </div>
            </div>
          )}
        </div>
      </section>

      <div className="actuator-management-grid">
        <section className="home-panel actuator-panel" aria-labelledby="actuator-loggers-heading">
          <div className="home-panel-heading"><h2 id="actuator-loggers-heading">Logging</h2></div>
          <button type="button" disabled={busy} onClick={() => run('Loggers', '/loggers')}>Show loggers</button>
          <form className="actuator-form" onSubmit={updateLogger}>
            <label>Logger name
              <input value={loggerName} onChange={(event) => setLoggerName(event.target.value)} placeholder="ie.bester.besterdevapi" required />
            </label>
            <label>Logging level
              <select value={loggerLevel} onChange={(event) => setLoggerLevel(event.target.value)}>
                {LOG_LEVELS.map((level) => <option key={level} value={level}>{level}</option>)}
                <option value="INHERIT">Reset to inherited</option>
              </select>
            </label>
            <button type="submit" disabled={busy || !loggerName.trim()}>Update logging level</button>
          </form>
        </section>

        <section className="home-panel actuator-panel" aria-labelledby="actuator-caches-heading">
          <div className="home-panel-heading"><h2 id="actuator-caches-heading">Caches</h2></div>
          <button type="button" disabled={busy} onClick={() => run('Caches', '/caches')}>Show caches</button>
          <form className="actuator-form" onSubmit={(event) => {
            event.preventDefault();
            if (cacheName.trim()) setPendingCache({ name: cacheName.trim(), manager: cacheManager.trim() });
          }}>
            <label>Cache name
              <input value={cacheName} onChange={(event) => setCacheName(event.target.value)} required />
            </label>
            <label>Cache manager (optional)
              <input value={cacheManager} onChange={(event) => setCacheManager(event.target.value)} />
            </label>
            <button type="submit" disabled={busy || !cacheName.trim()}>Clear cache</button>
          </form>
          {pendingCache && (
            <div className="actuator-confirmation">
              <p>Clear cache <strong>{pendingCache.name}</strong>{pendingCache.manager && <> in <strong>{pendingCache.manager}</strong></>}?</p>
              <div className="actuator-actions">
                <button type="button" disabled={busy} onClick={confirmClearCache}>Confirm clear cache</button>
                <button type="button" disabled={busy} onClick={() => setPendingCache(null)}>Cancel cache clear</button>
              </div>
            </div>
          )}
        </section>
      </div>

      <section className="home-panel actuator-panel" aria-labelledby="actuator-result-heading" aria-busy={busy}>
        <div className="home-panel-heading"><h2 id="actuator-result-heading" ref={resultHeading} tabIndex={-1}>Diagnostic response</h2></div>
        {busy ? (
          <div className="actuator-actions">
            <p role="status">Loading diagnostic...</p>
            <button type="button" onClick={cancelRequest}>Cancel diagnostic request</button>
          </div>
        )
          : error ? <p role="alert">{error}</p>
            : result ? (
              <>
                <h3>{result.title}</h3>
                <p role="status">{result.message || `${result.title} loaded.`}</p>
                {!result.message && <pre className="actuator-response">{JSON.stringify(result.data, null, 2)}</pre>}
              </>
            ) : <p className="actuator-description">Choose a diagnostic or action to see its response.</p>}
      </section>
    </>
  );
}
