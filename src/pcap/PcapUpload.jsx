import React, { useCallback, useEffect, useState } from 'react';
import OAuth2APIClient from '../oauth2/OAuth2APIClient';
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
      const response = await OAuth2APIClient.get(URL, { caller: 'PcapUpload' });
      if (!Array.isArray(response.data)) throw new Error('The API returned an unexpected response.');
      setUploads(response.data);
    } catch (error) {
      setListError(errorMessage(error));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadUploads(); }, [loadUploads]);

  const handleUpload = async (event) => {
    event.preventDefault();
    if (uploading || !file) return;
    if (!file.name.toLowerCase().endsWith('.pcap') || file.name.length > 255) {
      setFailed(true);
      setStatus('Select a .pcap file with a filename of at most 255 characters.');
      return;
    }
    if (file.size < 24 || file.size > MAX_FILE_SIZE) {
      setFailed(true);
      setStatus('PCAP files must be between 24 bytes and 35 MB.');
      return;
    }
    setUploading(true);
    setFailed(false);
    setStatus('Uploading capture to S3...');
    try {
      await OAuth2APIClient.post(URL, file, {
        caller: 'PcapUpload',
        params: { filename: file.name },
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
              <p>Upload a PCAP capture for future analysis.</p>
            </div>
          </header>
          <div className="audio-intelligence-layout">
            <section className="home-panel audio-intelligence-panel" aria-labelledby="pcap-upload-heading">
              <div className="home-panel-heading"><h2 id="pcap-upload-heading">Upload a capture</h2></div>
              <form onSubmit={handleUpload}>
                <div className="audio-intelligence-field">
                  <label htmlFor="pcap-file">Select PCAP file</label>
                  <div className="audio-intelligence-recorder-controls">
                    <input id="pcap-file" type="file" accept=".pcap" disabled={uploading}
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
                  <small>Only .pcap files, up to 35 MB. Captures may contain sensitive data.</small>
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
