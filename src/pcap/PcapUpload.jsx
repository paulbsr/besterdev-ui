import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth0 } from '@auth0/auth0-react';
import { Sparkles } from 'lucide-react';
import PcapDnsActivity from './PcapDnsActivity';
import PcapHttpActivity from './PcapHttpActivity';
import PcapHostAnalysis from './PcapHostAnalysis';
import { requestIamApi } from '../iam/IamApiClient';
import BannerWhite from '../banners/BannerWhite';
import BannerLight from '../banners/BannerLight';
import GradientLine from '../gradientlines/GradientLine';
import GradientLineThin from '../gradientlines/GradientLineThin';
import BreakingNews from '../breakingnews/BreakingNews';
import CyclopediaTicker from '../cyclopedia/CyclopediaTicker';
import CombinedCreateFP from '../quicks/CombinedCreateFP';
import Footer from '../Footer';
import '../HomePage.css';
import '../transcription/AudioIntelligence.css';
import './PcapUpload.css';

const MAX_FILE_SIZE = 35 * 1024 * 1024;
const URL = '/api/v1/pcap';

function errorMessage(error) {
  return error.response?.data?.message || error.message || 'An unexpected error occurred.';
}

function validMetrics(metrics) {
  const nonNegative = (value) => Number.isFinite(value) && value >= 0;
  return metrics && ['capturedBytes', 'uniqueSourceIps', 'uniqueDestinationIps', 'truncatedPackets', 'malformedPackets']
    .every((key) => nonNegative(metrics[key]))
    && ['durationSeconds', 'averagePacketsPerSecond'].every((key) => metrics[key] === null || nonNegative(metrics[key]))
    && (metrics.untimestampedPackets === undefined || nonNegative(metrics.untimestampedPackets))
    && Array.isArray(metrics.detectedProtocols) && metrics.detectedProtocols.every((name) => typeof name === 'string');
}

function validHostAnalysis(details) {
  const nonNegative = (value) => Number.isFinite(value) && value >= 0;
  const validCounts = (item, keys) => keys.every((key) => nonNegative(item[key]));
  return details && ['totalHosts', 'totalMacAddresses', 'totalConversations', 'totalPorts']
    .every((key) => nonNegative(details[key]))
    && Array.isArray(details.hosts) && details.hosts.every((host) => host && typeof host.address === 'string'
      && Array.isArray(host.macAddresses) && host.macAddresses.every((mac) => typeof mac === 'string')
      && typeof host.additionalMacAddresses === 'boolean'
      && validCounts(host, ['packets', 'sentPackets', 'receivedPackets', 'sentBytes', 'receivedBytes']))
    && Array.isArray(details.macAddresses) && details.macAddresses.every((mac) => mac && typeof mac.address === 'string'
      && validCounts(mac, ['packets', 'sentBytes', 'receivedBytes']))
    && Array.isArray(details.conversations) && details.conversations.every((conversation) =>
      conversation && typeof conversation.firstAddress === 'string' && typeof conversation.secondAddress === 'string'
      && validCounts(conversation, ['packets', 'firstToSecondPackets', 'secondToFirstPackets',
        'firstToSecondBytes', 'secondToFirstBytes']))
    && Array.isArray(details.ports) && details.ports.every((port) => port && typeof port.protocol === 'string'
      && validCounts(port, ['port', 'packets', 'sourcePackets', 'destinationPackets']));
}

function validDnsActivity(activity) {
  const nonNegative = (value) => Number.isFinite(value) && value >= 0;
  return activity && ['queryPackets', 'responsePackets', 'unclassifiedPackets', 'failedResponsePackets',
    'unknownResponseCodes', 'timedResponses', 'totalQueriedNames'].every((key) => nonNegative(activity[key]))
    && (activity.averageResponseMillis === null || nonNegative(activity.averageResponseMillis))
    && Array.isArray(activity.queriedNames) && activity.queriedNames.every((item) =>
      item && typeof item.name === 'string' && nonNegative(item.packets))
    && Array.isArray(activity.responseCodes) && activity.responseCodes.every((item) =>
      item && nonNegative(item.code) && nonNegative(item.packets));
}

function validHttpActivity(activity) {
  return activity && ['hosts', 'urls', 'methods', 'responseCodes'].every((key) => {
    const counts = activity[key];
    return counts && Number.isFinite(counts.total) && counts.total >= 0
      && Array.isArray(counts.entries) && counts.entries.every((item) =>
        item && typeof item.name === 'string' && Number.isFinite(item.packets) && item.packets >= 0);
  });
}

export default function PcapUpload() {
  const { getAccessTokenSilently } = useAuth0();
  const [file, setFile] = useState(null);
  const [uploads, setUploads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState('');
  const [uploading, setUploading] = useState(false);
  const [status, setStatus] = useState('');
  const [failed, setFailed] = useState(false);
  const [analysingId, setAnalysingId] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [analysisError, setAnalysisError] = useState('');
  const [insights, setInsights] = useState({});
  const analysisVersion = useRef(0);

  const loadUploads = useCallback(async () => {
    setLoading(true);
    setListError('');
    try {
      const response = await requestIamApi(getAccessTokenSilently, URL, { diagnostics: true });
      if (!Array.isArray(response)) throw new Error('The API returned an unexpected response.');
      setUploads(response);
    } catch (error) {
      setListError(errorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [getAccessTokenSilently]);

  useEffect(() => { loadUploads(); }, [loadUploads]);

  const handleUpload = async (event) => {
    event.preventDefault();
    if (uploading || !file) return;
    const pcapng = file.name.toLowerCase().endsWith('.pcapng');
    if ((!file.name.toLowerCase().endsWith('.pcap') && !pcapng) || file.name.length > 255) {
      setFailed(true);
      setStatus('Select a .pcap or .pcapng file with a filename of at most 255 characters.');
      return;
    }
    const minimumSize = pcapng ? 28 : 24;
    if (file.size < minimumSize || file.size > MAX_FILE_SIZE) {
      setFailed(true);
      setStatus(`Capture files must be between ${minimumSize} bytes and 35 MB.`);
      return;
    }
    setUploading(true);
    setFailed(false);
    setStatus('Uploading capture to S3...');
    try {
      await requestIamApi(getAccessTokenSilently, `${URL}?filename=${encodeURIComponent(file.name)}`, {
        method: 'POST',
        body: file,
        diagnostics: true,
        headers: { 'Content-Type': 'application/octet-stream' },
      });
      setStatus('Upload completed successfully.');
      await loadUploads();
    } catch (error) {
      setFailed(true);
      setStatus(`Upload failed: ${errorMessage(error)}`);
    } finally {
      setUploading(false);
    }
  };

  const handleAnalyse = async (capture) => {
    if (analysingId !== null) return;
    analysisVersion.current += 1;
    setInsights({});
    setAnalysingId(capture.id);
    setAnalysis(null);
    setAnalysisError('');
    try {
      const result = await requestIamApi(getAccessTokenSilently, `${URL}/${capture.id}/analyse`, {
        method: 'POST',
        diagnostics: true,
      });
      if (!result || typeof result.packetCount !== 'number'
        || !Array.isArray(result.protocols) || !Array.isArray(result.topEndpoints)
        || (result.metrics != null && !validMetrics(result.metrics))
        || (result.hostAnalysis != null && !validHostAnalysis(result.hostAnalysis))
        || (result.dnsActivity != null && !validDnsActivity(result.dnsActivity))
        || (result.httpActivity != null && !validHttpActivity(result.httpActivity))) {
        throw new Error('The API returned an unexpected analysis response.');
      }
      setAnalysis(result);
    } catch (error) {
      setAnalysisError(errorMessage(error));
    } finally {
      setAnalysingId(null);
    }
  };

  const handleInsight = async (address) => {
    if (insights[address]?.loading) return;
    const version = analysisVersion.current;
    setInsights((current) => ({ ...current, [address]: { loading: true } }));
    try {
      const result = await requestIamApi(getAccessTokenSilently, `${URL}/endpoint-insight`, {
        method: 'POST',
        body: JSON.stringify({ address }),
        diagnostics: true,
      });
      if (!result || typeof result.insight !== 'string' || !result.insight.trim()) {
        throw new Error('The API returned an unexpected insight response.');
      }
      if (analysisVersion.current === version) {
        setInsights((current) => ({ ...current, [address]: { text: result.insight } }));
      }
    } catch (error) {
      if (analysisVersion.current === version) {
        setInsights((current) => ({ ...current, [address]: { error: errorMessage(error) } }));
      }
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
              <p className="home-eyebrow">PACKET CAPTURES</p>
              <h1>Wireshark</h1>
              <p>Upload a PCAP or PCAPNG capture, then analyse its network traffic.</p>
            </div>
          </header>
          <section className="home-panel pcap-captures" aria-labelledby="pcap-captures-heading">
            <div className="home-panel-heading"><h2 id="pcap-captures-heading">Capture management</h2></div>
            <div className="audio-intelligence-layout">
              <form className="audio-intelligence-panel" onSubmit={handleUpload} aria-labelledby="pcap-upload-heading">
                <h3 id="pcap-upload-heading">Upload a capture</h3>
                <div className="audio-intelligence-field">
                  <label htmlFor="pcap-file">Select PCAP file</label>
                  <div className="audio-intelligence-recorder-controls">
                    <input id="pcap-file" type="file" accept=".pcap,.pcapng" disabled={uploading}
                      onChange={(event) => {
                        setFile(event.target.files[0] || null);
                        setStatus('');
                        setFailed(false);
                      }} />
                  </div>
                  {file && <div className="audio-intelligence-file-metadata">
                    <span>{file.name}</span>
                    <span>Size: {(file.size / 1024 / 1024).toFixed(2)} MB</span>
                  </div>}
                  <small>Only .pcap or .pcapng files, up to 35 MB. Captures may contain sensitive data.</small>
                </div>
                <div className="audio-intelligence-actions">
                  <button className="audio-intelligence-submit" type="submit" disabled={!file || uploading}>
                    {uploading ? 'Uploading...' : 'Upload capture'}
                  </button>
                  {status && <section className={`audio-intelligence-status audio-intelligence-status--${failed ? 'error' : uploading ? 'processing' : 'success'}`}
                    role={failed ? 'alert' : 'status'} aria-live="polite">
                    <p className="audio-intelligence-status-message">{status}</p>
                  </section>}
                </div>
              </form>
              <div className="audio-intelligence-results">
                <h3 id="pcap-list-heading">Uploaded captures</h3>
              {loading ? <p role="status">Loading captures...</p>
                : listError ? <p role="alert">Could not load captures: {listError}</p>
                  : uploads.length === 0 ? <p>No captures have been uploaded yet.</p>
                    : <div className="audio-intelligence-transcriptions-table-wrap">
                      <table className="audio-intelligence-transcriptions-table">
                        <thead><tr><th>Filename</th><th>Size</th><th>Uploaded</th><th>Analysis</th></tr></thead>
                        <tbody>{uploads.map((upload) => <tr key={upload.id}>
                          <td>{upload.filename}</td>
                          <td>{(upload.fileSize / 1024 / 1024).toFixed(2)} MB</td>
                          <td>{new Date(upload.uploadedAt).toLocaleString()}</td>
                          <td><button className="audio-intelligence-transcription-name" type="button"
                            aria-label={`Analyse ${upload.filename}`} disabled={analysingId !== null}
                            onClick={() => handleAnalyse(upload)}>
                            {analysingId === upload.id ? 'Analysing...' : 'Analyse'}
                          </button></td>
                        </tr>)}</tbody>
                      </table>
                    </div>}
              </div>
            </div>
          </section>
          <section className="home-panel audio-intelligence-results" aria-labelledby="pcap-analysis-heading">
            <div className="home-panel-heading"><h2 id="pcap-analysis-heading">Capture analysis</h2></div>
            {analysingId !== null ? <p role="status">Analysing capture...</p>
              : analysisError ? <p role="alert">Could not analyse capture: {analysisError}</p>
                : !analysis ? <p>Select an uploaded capture to analyse.</p>
                  : <div className="audio-intelligence-analysis">
                    <p><strong>{analysis.filename}</strong></p>
                    <p>Packets: {analysis.packetCount.toLocaleString()}</p>
                    <p>First packet: {analysis.firstPacketAt ? new Date(analysis.firstPacketAt).toLocaleString() : 'Not available'}</p>
                    <p>Last packet: {analysis.lastPacketAt ? new Date(analysis.lastPacketAt).toLocaleString() : 'Not available'}</p>
                    {analysis.metrics ? <>
                      <p>Capture duration: {analysis.metrics.durationSeconds === null ? 'Not available'
                        : `${analysis.metrics.durationSeconds.toLocaleString(undefined, { maximumFractionDigits: 9 })} seconds`}</p>
                      <p>Average packet rate: {analysis.metrics.averagePacketsPerSecond === null ? 'Not available'
                        : `${analysis.metrics.averagePacketsPerSecond.toLocaleString(undefined, { maximumFractionDigits: 9 })} packets/sec`}</p>
                      {analysis.metrics.untimestampedPackets > 0 && <p>
                        {analysis.metrics.untimestampedPackets.toLocaleString()}{' '}
                        {analysis.metrics.untimestampedPackets === 1 ? 'packet has' : 'packets have'} no timestamp;
                        {' '}duration and rate are unavailable.
                        First and last timestamps only include timestamped packets.
                      </p>}
                      <p>Total captured data: {(analysis.metrics.capturedBytes / 1024 / 1024).toFixed(2)} MiB
                        {' '}({analysis.metrics.capturedBytes.toLocaleString()} packet bytes)</p>
                      <p>Unique source IPs: {analysis.metrics.uniqueSourceIps.toLocaleString()}</p>
                      <p>Unique destination IPs: {analysis.metrics.uniqueDestinationIps.toLocaleString()}</p>
                      <p>Protocols detected: {analysis.metrics.detectedProtocols.length
                        ? analysis.metrics.detectedProtocols.map((name) => name.toUpperCase()).join(', ') : 'None'}</p>
                      <p>Capture errors: {analysis.metrics.truncatedPackets.toLocaleString()} truncated packets;
                        {' '}{analysis.metrics.malformedPackets.toLocaleString()} malformed packets detected by TShark.</p>
                      <p>Dropped packets cannot be reliably determined from every capture.</p>
                    </> : <p>Additional capture metrics are unavailable; update the API.</p>}
                    <h4>Protocols</h4>
                    {analysis.protocols.length ? <ul>{analysis.protocols.map((item) =>
                      <li key={item.name}>{item.name}: {item.packets.toLocaleString()} packets</li>)}</ul> : <p>No packets found.</p>}
                    <h4>Top IP endpoints</h4>
                    <p>Reverse DNS names are unverified.</p>
                    <p>Ask OpenAI sends only the selected IP address to OpenAI. AI answers are unverified and do not include a live lookup.</p>
                    {analysis.topEndpoints.length ? <ul>{analysis.topEndpoints.map((item) =>
                      <li key={item.name}><span>{item.name}{item.hostname ? ` (${item.hostname})`
                        : item.dnsStatus === 'NOT_FOUND' ? ' (no reverse DNS record)' : ' (DNS unavailable)'}:
                        {' '}{item.packets.toLocaleString()} packets</span>{' '}
                        <button className="audio-intelligence-transcription-name" type="button"
                          aria-label={`Ask OpenAI about ${item.name}`} title="Ask OpenAI about this IP address"
                          disabled={insights[item.name]?.loading} onClick={() => handleInsight(item.name)}>
                          <Sparkles size={16} aria-hidden="true" />
                        </button>
                        {insights[item.name]?.loading && <p role="status">Asking OpenAI...</p>}
                        {insights[item.name]?.error && <p role="alert">Could not get OpenAI insight: {insights[item.name].error}</p>}
                        {insights[item.name]?.text && <p style={{ whiteSpace: 'pre-wrap' }}>{insights[item.name].text}</p>}
                      </li>)}</ul> : <p>No IP endpoints found.</p>}
                    <PcapDnsActivity activity={analysis.dnsActivity} />
                    <PcapHttpActivity activity={analysis.httpActivity} />
                    <PcapHostAnalysis details={analysis.hostAnalysis} endpoints={analysis.topEndpoints} />
                  </div>}
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
}
