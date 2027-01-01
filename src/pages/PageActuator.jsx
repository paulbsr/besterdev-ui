import React, { useRef, useState } from 'react';
import { useAuth0 } from '@auth0/auth0-react';
import { requestIamApi } from '../iam/IamApiClient';
import BannerWhite from '../banners/BannerWhite';
import BannerLight from '../banners/BannerLight';
import GradientLine from '../gradientlines/GradientLine';
import GradientLineThin from '../gradientlines/GradientLineThin';
import BreakingNews from '../breakingnews/BreakingNews';
import CyclopediaTicker from '../cyclopedia/CyclopediaTicker';
import CombinedCreateFP from '../quicks/CombinedCreateFP';
import Footer from '../Footer';
import ActuatorDiagnostics from './ActuatorDiagnostics';
import '../HomePage.css';
import '../transcription/AudioIntelligence.css';
import './PageActuator.css';

// Request history is held per server, so default to the deployed API even in development.
const API_BASE_URL = process.env.REACT_APP_API_BASE_URL
  || 'https://besterdev-api-13a0246c9cf2.herokuapp.com';

const HOURS = Array.from({ length: 24 }, (_, hour) => String(hour).padStart(2, '0'));

// Converts an ISO-8601 duration such as "PT1M2.5S" to readable text.
function formatDuration(value) {
  const match = /^PT(?:(\d+)H)?(?:(\d+)M)?(?:([\d.]+)S)?$/.exec(value || '');
  if (!match) return value || '-';
  const [, hours = 0, minutes = 0, seconds = 0] = match;
  const millis = Number(hours) * 3600000 + Number(minutes) * 60000 + Number(seconds) * 1000;
  return millis < 1000 ? `${Math.round(millis)} ms` : `${(millis / 1000).toFixed(2)} s`;
}

export default function PageActuator() {
  const { getAccessTokenSilently } = useAuth0();
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [startHour, setStartHour] = useState('00');
  const [endHour, setEndHour] = useState('23');
  const [exchanges, setExchanges] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const requestVersion = useRef(0);
  const invalidRange = startHour > endHour;

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!date || invalidRange) return;
    requestVersion.current += 1;
    const version = requestVersion.current;
    setLoading(true);
    setError('');
    setExchanges(null);
    try {
      const result = await requestIamApi(
        getAccessTokenSilently,
        `/api/v1/actuator/requests?from=${date}T${startHour}&to=${date}T${endHour}`,
        { baseUrl: API_BASE_URL }
      );
      if (!Array.isArray(result?.exchanges)) throw new Error('The API returned an unexpected response.');
      if (requestVersion.current !== version) return;
      setExchanges([...result.exchanges].sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp)));
    } catch (failure) {
      if (requestVersion.current === version) setError(failure.message || 'An unexpected error occurred.');
    } finally {
      if (requestVersion.current === version) setLoading(false);
    }
  };

  return (
    <div className="home-route audio-intelligence-route" data-theme="dark">
      <BannerWhite /><GradientLine /><BannerLight /><GradientLineThin />
      <BreakingNews /><GradientLineThin /><CyclopediaTicker /><GradientLineThin />
      <CombinedCreateFP className="home-quick-adds home-quick-adds-tight" />
      <main className="home-page audio-intelligence-page">
        <div className="home-dashboard">
          <header className="home-intro audio-intelligence-intro">
            <div>
              <p className="home-eyebrow">SYSTEM</p>
              <h1>Actuator</h1>
              <p>Inspect and manage BesterDev API diagnostics.</p>
            </div>
          </header>
          <section className="home-panel" aria-labelledby="system-requests-search-heading">
            <div className="home-panel-heading"><h2 id="system-requests-search-heading">Request history</h2></div>
            <p className="actuator-description">Search recorded HTTP requests by UTC date and time.</p>
            <form className="system-requests-form" onSubmit={handleSubmit}>
              <label>Date
                <input type="date" value={date} required onChange={(event) => setDate(event.target.value)} />
              </label>
              <label>Start time
                <select value={startHour} onChange={(event) => setStartHour(event.target.value)}>
                  {HOURS.map((hour) => <option key={hour} value={hour}>{hour}:00</option>)}
                </select>
              </label>
              <label>End time
                <select value={endHour} onChange={(event) => setEndHour(event.target.value)}>
                  {HOURS.map((hour) => <option key={hour} value={hour}>{hour}:59</option>)}
                </select>
              </label>
              <button className="audio-intelligence-submit" type="submit" disabled={!date || invalidRange || loading}>
                {loading ? 'Loading...' : 'Show requests'}
              </button>
            </form>
            {invalidRange && <p role="alert">End time must not be before start time.</p>}
          </section>
          <section className="home-panel audio-intelligence-results actuator-history-results" aria-labelledby="system-requests-results-heading">
            <div className="home-panel-heading"><h2 id="system-requests-results-heading">Results</h2></div>
            {loading ? <p role="status">Loading requests...</p>
              : error ? <p role="alert">Could not load requests: {error}</p>
                : !exchanges ? <p>Select a date and time range.</p>
                  : exchanges.length === 0 ? <p>No requests were recorded in this period.</p>
                    : <>
                      <p role="status">{exchanges.length} request{exchanges.length === 1 ? '' : 's'}</p>
                      <div className="audio-intelligence-transcriptions-table-wrap">
                        <table className="audio-intelligence-transcriptions-table">
                          <thead><tr><th>Time (UTC)</th><th>Method</th><th>URI</th><th>Status</th><th>Time taken</th></tr></thead>
                          <tbody>{exchanges.map((exchange, index) => <tr key={`${exchange.timestamp}-${index}`}>
                            <td>{exchange.timestamp.replace('T', ' ').replace(/(\.\d+)?Z$/, '')}</td>
                            <td>{exchange.request?.method}</td>
                            <td className="system-requests-uri">{exchange.request?.uri}</td>
                            <td>{exchange.response?.status}</td>
                            <td>{formatDuration(exchange.timeTaken)}</td>
                          </tr>)}</tbody>
                        </table>
                      </div>
                    </>}
          </section>
          <ActuatorDiagnostics getAccessTokenSilently={getAccessTokenSilently} apiBaseUrl={API_BASE_URL} />
        </div>
      </main>
      <Footer />
    </div>
  );
}
