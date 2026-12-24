import React from 'react';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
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
  const captures = screen.getByRole('region', { name: 'Capture management' });
  expect(within(captures).getByRole('form', { name: 'Upload a capture' })).toBeInTheDocument();
  expect(within(captures).getByRole('heading', { name: 'Uploaded captures' })).toBeInTheDocument();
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

test('analyses a selected capture and shows the returned summary', async () => {
  let resolveAnalysis;
  const analysisResponse = new Promise((resolve) => { resolveAnalysis = resolve; });
  global.fetch.mockResolvedValueOnce(response([{
    id: 7, filename: 'traffic.pcapng', fileSize: 28, uploadedAt: '2026-01-01T00:00:00Z',
  }])).mockReturnValueOnce(analysisResponse);
  render(<PcapUpload />);
  const button = await screen.findByRole('button', { name: 'Analyse traffic.pcapng' });
  fireEvent.click(button);
  expect(await screen.findByText('Analysing capture...')).toBeInTheDocument();
  expect(button).toBeDisabled();
  await waitFor(() => expect(global.fetch).toHaveBeenNthCalledWith(2, `${apiBaseUrl}/api/v1/pcap/7/analyse`, {
    method: 'POST',
    headers: { Authorization: 'Bearer user-access-token' },
  }));
  resolveAnalysis(response({
    id: 7, filename: 'traffic.pcapng', packetCount: 3,
    firstPacketAt: '2026-01-01T00:00:00Z', lastPacketAt: '2026-01-01T00:01:00Z',
    protocols: [{ name: 'TCP', packets: 3 }],
    metrics: {
      durationSeconds: 60, averagePacketsPerSecond: 0.05, capturedBytes: 1200,
      uniqueSourceIps: 2, uniqueDestinationIps: 3, detectedProtocols: ['ip', 'tcp', 'tls'],
      truncatedPackets: 1, malformedPackets: 2,
    },
    topEndpoints: [
      { name: '192.0.2.1', packets: 2, hostname: 'device.example.test', dnsStatus: 'RESOLVED' },
      { name: '192.0.2.2', packets: 1, hostname: null, dnsStatus: 'NOT_FOUND' },
      { name: '192.0.2.3', packets: 1, hostname: null, dnsStatus: 'UNAVAILABLE' },
    ],
  }));
  expect(await screen.findByText('Packets: 3')).toBeInTheDocument();
  expect(screen.getByText('Capture duration: 60 seconds')).toBeInTheDocument();
  expect(screen.getByText('Average packet rate: 0.05 packets/sec')).toBeInTheDocument();
  expect(screen.getByText('Total captured data: 0.00 MiB (1,200 packet bytes)')).toBeInTheDocument();
  expect(screen.getByText('Unique source IPs: 2')).toBeInTheDocument();
  expect(screen.getByText('Unique destination IPs: 3')).toBeInTheDocument();
  expect(screen.getByText('Protocols detected: IP, TCP, TLS')).toBeInTheDocument();
  expect(screen.getByText('Capture errors: 1 truncated packets; 2 malformed packets detected by TShark.')).toBeInTheDocument();
  expect(screen.getByText('TCP: 3 packets')).toBeInTheDocument();
  expect(screen.getByText('192.0.2.1 (device.example.test): 2 packets')).toBeInTheDocument();
  expect(screen.getByText('192.0.2.2 (no reverse DNS record): 1 packets')).toBeInTheDocument();
  expect(screen.getByText('192.0.2.3 (DNS unavailable): 1 packets')).toBeInTheDocument();
  expect(screen.getByText(/First packet:/)).not.toHaveTextContent('Not available');
  expect(button).toBeEnabled();
});

test('reports analysis failures and permits retry', async () => {
  global.fetch.mockResolvedValueOnce(response([{
    id: 7, filename: 'traffic.pcap', fileSize: 24, uploadedAt: '2026-01-01T00:00:00Z',
  }])).mockRejectedValueOnce(new Error('Analysis unavailable'))
    .mockResolvedValueOnce(response({
      id: 7, filename: 'traffic.pcap', packetCount: 0,
      firstPacketAt: null, lastPacketAt: null, protocols: [], topEndpoints: [],
      metrics: { durationSeconds: null, averagePacketsPerSecond: null, capturedBytes: 0,
        uniqueSourceIps: 0, uniqueDestinationIps: 0, detectedProtocols: [], truncatedPackets: 0, malformedPackets: 0 },
    }));
  render(<PcapUpload />);
  const button = await screen.findByRole('button', { name: 'Analyse traffic.pcap' });
  fireEvent.click(button);
  expect(await screen.findByRole('alert')).toHaveTextContent('Could not analyse capture: Analysis unavailable');
  fireEvent.click(button);
  expect(await screen.findByText('No packets found.')).toBeInTheDocument();
  expect(screen.getByText('No IP endpoints found.')).toBeInTheDocument();
  expect(screen.getByText('First packet: Not available')).toBeInTheDocument();
  expect(screen.getByText('Capture duration: Not available')).toBeInTheDocument();
  expect(screen.getByText('Average packet rate: Not available')).toBeInTheDocument();
  expect(screen.getByText('Protocols detected: None')).toBeInTheDocument();
});

test('shows zero duration without calculating a packet rate', async () => {
  global.fetch.mockResolvedValueOnce(response([{
    id: 7, filename: 'traffic.pcap', fileSize: 24, uploadedAt: '2026-01-01T00:00:00Z',
  }])).mockResolvedValueOnce(response({
    id: 7, filename: 'traffic.pcap', packetCount: 1, protocols: [], topEndpoints: [],
    metrics: { durationSeconds: 0, averagePacketsPerSecond: null, capturedBytes: 42,
      uniqueSourceIps: 1, uniqueDestinationIps: 1, detectedProtocols: ['udp'], truncatedPackets: 0, malformedPackets: 0 },
  }));
  render(<PcapUpload />);
  fireEvent.click(await screen.findByRole('button', { name: 'Analyse traffic.pcap' }));
  expect(await screen.findByText('Capture duration: 0 seconds')).toBeInTheDocument();
  expect(screen.getByText('Average packet rate: Not available')).toBeInTheDocument();
});

test('explains unavailable timing for packets without timestamps', async () => {
  global.fetch.mockResolvedValueOnce(response([{
    id: 7, filename: 'traffic.pcapng', fileSize: 28, uploadedAt: '2026-01-01T00:00:00Z',
  }])).mockResolvedValueOnce(response({
    id: 7, filename: 'traffic.pcapng', packetCount: 2, protocols: [], topEndpoints: [],
    metrics: { durationSeconds: null, averagePacketsPerSecond: null, capturedBytes: 84,
      uniqueSourceIps: 1, uniqueDestinationIps: 1, detectedProtocols: ['udp'], truncatedPackets: 0,
      malformedPackets: 0, untimestampedPackets: 1 },
  }));
  render(<PcapUpload />);
  fireEvent.click(await screen.findByRole('button', { name: 'Analyse traffic.pcapng' }));
  expect(await screen.findByText(/1 packet has no timestamp; duration and rate are unavailable/)).toBeInTheDocument();
  expect(screen.getByText('Average packet rate: Not available')).toBeInTheDocument();
});

test('shows host, MAC, conversation and port details with only existing DNS results', async () => {
  global.fetch.mockResolvedValueOnce(response([{
    id: 7, filename: 'traffic.pcap', fileSize: 24, uploadedAt: '2026-01-01T00:00:00Z',
  }])).mockResolvedValueOnce(response({
    id: 7, filename: 'traffic.pcap', packetCount: 2, protocols: [],
    topEndpoints: [{ name: '192.0.2.1', packets: 2, hostname: 'device.example.test', dnsStatus: 'RESOLVED' }],
    hostAnalysis: {
      hosts: [
        { address: '192.0.2.1', packets: 2, sentPackets: 1, receivedPackets: 1, sentBytes: 100,
          receivedBytes: 60, macAddresses: ['00:11:22:33:44:55'], additionalMacAddresses: false },
        { address: '2001:db8::1', packets: 1, sentPackets: 0, receivedPackets: 1, sentBytes: 0,
          receivedBytes: 60, macAddresses: [], additionalMacAddresses: false },
      ],
      totalHosts: 51,
      macAddresses: [{ address: '00:11:22:33:44:55', packets: 2, sentBytes: 100, receivedBytes: 60 }],
      totalMacAddresses: 1,
      conversations: [{ firstAddress: '192.0.2.1', secondAddress: '2001:db8::1', packets: 2,
        firstToSecondPackets: 1, secondToFirstPackets: 1, firstToSecondBytes: 100, secondToFirstBytes: 60 }],
      totalConversations: 1,
      ports: [{ protocol: 'UDP', port: 53, packets: 2, sourcePackets: 1, destinationPackets: 1 }],
      totalPorts: 1,
    },
  }));
  render(<PcapUpload />);
  fireEvent.click(await screen.findByRole('button', { name: 'Analyse traffic.pcap' }));
  const section = await screen.findByRole('region', { name: 'IP address and host analysis' });
  expect(within(section).getByText('Showing 2 of 51.')).toBeInTheDocument();
  const hostTable = within(section).getAllByRole('table')[0];
  const hostRow = within(hostTable).getByRole('cell', { name: '192.0.2.1' }).closest('tr');
  expect(hostRow).toHaveTextContent('device.example.test (unverified)');
  expect(hostRow).toHaveTextContent('00:11:22:33:44:55');
  expect(hostRow).toHaveTextContent('100');
  expect(within(section).getByText('Not looked up')).toBeInTheDocument();
  expect(within(section).getByRole('columnheader', { name: 'A to B bytes' })).toBeInTheDocument();
  expect(within(section).getByRole('cell', { name: 'UDP' })).toBeInTheDocument();
  expect(within(section).getByRole('cell', { name: '53' })).toBeInTheDocument();
  expect(global.fetch).toHaveBeenCalledTimes(2);
});

test('asks OpenAI about only the selected endpoint and shows the answer', async () => {
  let resolveInsight;
  const pending = new Promise((resolve) => { resolveInsight = resolve; });
  global.fetch.mockResolvedValueOnce(response([{
    id: 7, filename: 'traffic.pcap', fileSize: 24, uploadedAt: '2026-01-01T00:00:00Z',
  }])).mockResolvedValueOnce(response({
    id: 7, filename: 'traffic.pcap', packetCount: 1, protocols: [],
    topEndpoints: [{ name: '192.0.2.1', packets: 1, hostname: 'example.test', dnsStatus: 'RESOLVED' }],
  })).mockReturnValueOnce(pending);
  render(<PcapUpload />);
  fireEvent.click(await screen.findByRole('button', { name: 'Analyse traffic.pcap' }));
  const button = await screen.findByRole('button', { name: 'Ask OpenAI about 192.0.2.1' });
  fireEvent.click(button);
  expect(screen.getByText('Asking OpenAI...')).toBeInTheDocument();
  expect(button).toBeDisabled();
  await waitFor(() => expect(global.fetch).toHaveBeenNthCalledWith(3, `${apiBaseUrl}/api/v1/pcap/endpoint-insight`, {
    method: 'POST',
    body: JSON.stringify({ address: '192.0.2.1' }),
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer user-access-token' },
  }));
  resolveInsight(response({ insight: 'This is a documentation address.' }));
  expect(await screen.findByText('This is a documentation address.')).toBeInTheDocument();
  expect(button).toBeEnabled();
});

test('reports an OpenAI error and allows retry', async () => {
  global.fetch.mockResolvedValueOnce(response([{
    id: 7, filename: 'traffic.pcap', fileSize: 24, uploadedAt: '2026-01-01T00:00:00Z',
  }])).mockResolvedValueOnce(response({
    id: 7, filename: 'traffic.pcap', packetCount: 1, protocols: [],
    topEndpoints: [{ name: '192.0.2.1', packets: 1, dnsStatus: 'NOT_FOUND' }],
  })).mockRejectedValueOnce(new Error('OpenAI unavailable'))
    .mockResolvedValueOnce(response({ insight: 'Try a registry lookup.' }));
  render(<PcapUpload />);
  fireEvent.click(await screen.findByRole('button', { name: 'Analyse traffic.pcap' }));
  const button = await screen.findByRole('button', { name: 'Ask OpenAI about 192.0.2.1' });
  fireEvent.click(button);
  expect(await screen.findByRole('alert')).toHaveTextContent('Could not get OpenAI insight: OpenAI unavailable');
  fireEvent.click(button);
  expect(await screen.findByText('Try a registry lookup.')).toBeInTheDocument();
});

test('discards an old insight when another analysis starts', async () => {
  let resolveInsight;
  const pending = new Promise((resolve) => { resolveInsight = resolve; });
  const analysis = {
    id: 7, filename: 'traffic.pcap', packetCount: 1, protocols: [],
    topEndpoints: [{ name: '192.0.2.1', packets: 1, dnsStatus: 'NOT_FOUND' }],
  };
  global.fetch.mockResolvedValueOnce(response([{
    id: 7, filename: 'traffic.pcap', fileSize: 24, uploadedAt: '2026-01-01T00:00:00Z',
  }])).mockResolvedValueOnce(response(analysis)).mockReturnValueOnce(pending)
    .mockResolvedValueOnce(response(analysis));
  render(<PcapUpload />);
  const analyse = await screen.findByRole('button', { name: 'Analyse traffic.pcap' });
  fireEvent.click(analyse);
  fireEvent.click(await screen.findByRole('button', { name: 'Ask OpenAI about 192.0.2.1' }));
  await waitFor(() => expect(global.fetch).toHaveBeenCalledTimes(3));
  fireEvent.click(analyse);
  await screen.findByRole('button', { name: 'Ask OpenAI about 192.0.2.1' });
  await act(async () => { resolveInsight(response({ insight: 'Old insight' })); });
  expect(screen.queryByText('Old insight')).not.toBeInTheDocument();
});
