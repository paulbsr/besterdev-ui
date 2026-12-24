import React, { useCallback, useEffect, useState } from 'react';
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
import '../HomePage.css';
import '../transcription/AudioIntelligence.css';

const MAX_FILE_SIZE = 35 * 1024 * 1024;
const URL = '/api/v1/pcap';

function errorMessage(error) {
  return error.response?.data?.message || error.message || 'An unexpected error occurred.';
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
              <p>Upload a PCAP or PCAPNG capture for future analysis.</p>
            </div>
          </header>
          <div className="audio-intelligence-layout">
            <section className="home-panel audio-intelligence-panel" aria-labelledby="pcap-upload-heading">
              <div className="home-panel-heading"><h2 id="pcap-upload-heading">Upload a capture</h2></div>
              <form onSubmit={handleUpload}>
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
            </section>
            <section className="home-panel audio-intelligence-results" aria-labelledby="pcap-list-heading">
              <div className="home-panel-heading"><h2 id="pcap-list-heading">Uploaded captures</h2></div>
              {loading ? <p role="status">Loading captures...</p>
                : listError ? <p role="alert">Could not load captures: {listError}</p>
                  : uploads.length === 0 ? <p>No captures have been uploaded yet.</p>
                    : <div className="audio-intelligence-transcriptions-table-wrap">
                      <table className="audio-intelligence-transcriptions-table">
                        <thead><tr><th>Filename</th><th>Size</th><th>Uploaded</th></tr></thead>
                        <tbody>{uploads.map((upload) => <tr key={upload.id}>
                          <td>{upload.filename}</td>
                          <td>{(upload.fileSize / 1024 / 1024).toFixed(2)} MB</td>
                          <td>{new Date(upload.uploadedAt).toLocaleString()}</td>
                        </tr>)}</tbody>
                      </table>
                    </div>}
            </section>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
