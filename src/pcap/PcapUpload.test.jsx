import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { useAuth0 } from '@auth0/auth0-react';
import PcapUpload from './PcapUpload';
import { subscribe } from '../consolelogs/ConsoleCapture';

jest.mock('@auth0/auth0-react', () => ({ useAuth0: jest.fn() }));
jest.mock('../banners/BannerWhite', () => () => null);
jest.mock('../banners/BannerLight', () => () => null);
jest.mock('../gradientlines/GradientLine', () => () => null);
jest.mock('../gradientlines/GradientLineThin', () => () => null);
jest.mock('../breakingnews/BreakingNews', () => () => null);
jest.mock('../cyclopedia/CyclopediaTicker', () => () => null);
jest.mock('../quicks/CombinedCreateFP', () => () => null);
jest.mock('../Footer', () => () => null);

const originalFetch = global.fetch;
const originalAudience = process.env.REACT_APP_AUTH0_SPA_AUDIENCE;
const originalApiBaseUrl = process.env.REACT_APP_API_BASE_URL;
const getAccessTokenSilently = jest.fn();
const apiBaseUrl = 'http://localhost:8000';
const response = (data) => ({ ok: true, status: 200, json: async () => data });

beforeEach(() => {
  jest.resetAllMocks();
  process.env.REACT_APP_AUTH0_SPA_AUDIENCE = 'https://api.example.test';
  process.env.REACT_APP_API_BASE_URL = apiBaseUrl;
  getAccessTokenSilently.mockResolvedValue('user-access-token');
  useAuth0.mockReturnValue({ getAccessTokenSilently });
  global.fetch = jest.fn().mockResolvedValue(response([]));
});

afterEach(() => {
  global.fetch = originalFetch;
  if (originalAudience === undefined) delete process.env.REACT_APP_AUTH0_SPA_AUDIENCE;
  else process.env.REACT_APP_AUTH0_SPA_AUDIENCE = originalAudience;
  if (originalApiBaseUrl === undefined) delete process.env.REACT_APP_API_BASE_URL;
  else process.env.REACT_APP_API_BASE_URL = originalApiBaseUrl;
});

function select(file) {
  fireEvent.change(screen.getByLabelText('Select PCAP file'), { target: { files: [file] } });
  fireEvent.click(screen.getByRole('button', { name: 'Upload capture' }));
}

test('uploads the file and refreshes the capture list', async () => {
  global.fetch.mockResolvedValueOnce(response([])).mockResolvedValueOnce(response({}))
    .mockResolvedValueOnce(response([{
      id: 1, filename: 'capture #1.pcap', fileSize: 24, uploadedAt: '2026-01-01T00:00:00Z',
    }]));
  render(<PcapUpload />);
  await screen.findByText('No captures have been uploaded yet.');
  const file = new File([new Uint8Array(24)], 'capture #1.pcap');
  select(file);
  expect(await screen.findByText('Upload completed successfully.')).toBeInTheDocument();
  await waitFor(() => expect(global.fetch).toHaveBeenCalledTimes(3));
  expect(getAccessTokenSilently).toHaveBeenCalledWith({
    authorizationParams: { audience: 'https://api.example.test' },
  });
  expect(global.fetch).toHaveBeenNthCalledWith(1, `${apiBaseUrl}/api/v1/pcap`, {
    headers: { Authorization: 'Bearer user-access-token' },
  });
  expect(global.fetch).toHaveBeenNthCalledWith(2, `${apiBaseUrl}/api/v1/pcap?filename=capture%20%231.pcap`, {
    method: 'POST',
    body: file,
    headers: { 'Content-Type': 'application/octet-stream', Authorization: 'Bearer user-access-token' },
  });
  expect(await screen.findByRole('cell', { name: 'capture #1.pcap' })).toBeInTheDocument();
});

test('uploads a PCAPNG file', async () => {
  render(<PcapUpload />);
  await screen.findByText('No captures have been uploaded yet.');
  expect(screen.getByLabelText('Select PCAP file')).toHaveAttribute('accept', '.pcap,.pcapng');
  const file = new File([new Uint8Array(28)], 'capture.PCAPNG');
  select(file);
  expect(await screen.findByText('Upload completed successfully.')).toBeInTheDocument();
  expect(global.fetch).toHaveBeenNthCalledWith(2, `${apiBaseUrl}/api/v1/pcap?filename=capture.PCAPNG`, {
    method: 'POST',
    body: file,
    headers: { 'Content-Type': 'application/octet-stream', Authorization: 'Bearer user-access-token' },
  });
});

test.each([
  ['wrong extension', new File([new Uint8Array(24)], 'capture.txt'), '.pcap or .pcapng file'],
  ['empty file', new File([], 'capture.pcap'), 'between 24 bytes and 35 MB'],
  ['oversized file', Object.defineProperty(new File(['x'], 'capture.pcap'), 'size', { value: 35 * 1024 * 1024 + 1 }), 'between 24 bytes and 35 MB'],
  ['short PCAPNG file', new File([new Uint8Array(27)], 'capture.pcapng'), 'between 28 bytes and 35 MB'],
])('rejects %s without uploading', async (_label, file, message) => {
  render(<PcapUpload />);
  await screen.findByText('No captures have been uploaded yet.');
  select(file);
  expect(screen.getByRole('alert')).toHaveTextContent(message);
  expect(global.fetch).toHaveBeenCalledTimes(1);
});

test('reports upload and list errors', async () => {
  global.fetch.mockRejectedValueOnce(new Error('List unavailable'))
    .mockRejectedValueOnce(new Error('Upload unavailable'));
  render(<PcapUpload />);
  expect(await screen.findByText('Could not load captures: List unavailable')).toBeInTheDocument();
  select(new File([new Uint8Array(24)], 'capture.pcap'));
  expect(await screen.findByText('Upload failed: Upload unavailable')).toBeInTheDocument();
});

test('reports rejected authentication without sending an API request', async () => {
  getAccessTokenSilently.mockRejectedValue(new Error('Sign-in expired'));
  render(<PcapUpload />);
  expect(await screen.findByText('Could not load captures: Sign-in expired')).toBeInTheDocument();
  expect(global.fetch).not.toHaveBeenCalled();
});

test('reports PCAP HTTP errors in diagnostics', async () => {
  const entries = [];
  const unsubscribe = subscribe((entry) => entries.push(entry));
  try {
    global.fetch.mockResolvedValue({ ok: false, status: 401 });
    render(<PcapUpload />);
    expect(await screen.findByText('Could not load captures: IAM request failed with status 401.')).toBeInTheDocument();
    await waitFor(() => expect(entries.some((entry) => entry.message.includes('PCAP GET: HTTP 401'))).toBe(true));
  } finally {
    unsubscribe();
  }
});
