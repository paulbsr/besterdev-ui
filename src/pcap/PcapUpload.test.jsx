import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import PcapUpload from './PcapUpload';
import OAuth2APIClient from '../oauth2/OAuth2APIClient';

jest.mock('../oauth2/OAuth2APIClient', () => ({
  __esModule: true, default: { get: jest.fn(), post: jest.fn() },
}));
jest.mock('../banners/BannerWhite', () => () => null);
jest.mock('../banners/BannerLight', () => () => null);
jest.mock('../gradientlines/GradientLine', () => () => null);
jest.mock('../gradientlines/GradientLineThin', () => () => null);
jest.mock('../breakingnews/BreakingNews', () => () => null);
jest.mock('../cyclopedia/CyclopediaTicker', () => () => null);
jest.mock('../quicks/CombinedCreateFP', () => () => null);
jest.mock('../Footer', () => () => null);

beforeEach(() => {
  jest.resetAllMocks();
  OAuth2APIClient.get.mockResolvedValue({ data: [] });
});

function select(file) {
  fireEvent.change(screen.getByLabelText('Select PCAP file'), { target: { files: [file] } });
  fireEvent.click(screen.getByRole('button', { name: 'Upload capture' }));
}

test('uploads the file and refreshes the capture list', async () => {
  OAuth2APIClient.get.mockResolvedValueOnce({ data: [] }).mockResolvedValueOnce({ data: [{
    id: 1, filename: 'capture.pcap', fileSize: 24, uploadedAt: '2026-01-01T00:00:00Z',
  }] });
  OAuth2APIClient.post.mockResolvedValue({ data: {} });
  render(<PcapUpload />);
  await screen.findByText('No captures have been uploaded yet.');
  const file = new File([new Uint8Array(24)], 'capture.pcap');
  select(file);
  expect(await screen.findByText('Upload completed successfully.')).toBeInTheDocument();
  await waitFor(() => expect(OAuth2APIClient.get).toHaveBeenCalledTimes(2));
  expect(OAuth2APIClient.post).toHaveBeenCalledWith('/api/v1/pcap', file, {
    caller: 'PcapUpload',
    params: { filename: 'capture.pcap' },
    headers: { 'Content-Type': 'application/octet-stream' },
  });
  expect(await screen.findByRole('cell', { name: 'capture.pcap' })).toBeInTheDocument();
});

test.each([
  ['wrong extension', new File([new Uint8Array(24)], 'capture.txt'), '.pcap file'],
  ['empty file', new File([], 'capture.pcap'), 'between 24 bytes and 35 MB'],
  ['oversized file', Object.defineProperty(new File(['x'], 'capture.pcap'), 'size', { value: 35 * 1024 * 1024 + 1 }), 'between 24 bytes and 35 MB'],
])('rejects %s without uploading', async (_label, file, message) => {
  render(<PcapUpload />);
  await screen.findByText('No captures have been uploaded yet.');
  select(file);
  expect(screen.getByRole('alert')).toHaveTextContent(message);
  expect(OAuth2APIClient.post).not.toHaveBeenCalled();
});

test('reports upload and list errors', async () => {
  OAuth2APIClient.get.mockRejectedValue(new Error('List unavailable'));
  OAuth2APIClient.post.mockRejectedValue(new Error('Upload unavailable'));
  render(<PcapUpload />);
  expect(await screen.findByText('Could not load captures: List unavailable')).toBeInTheDocument();
  select(new File([new Uint8Array(24)], 'capture.pcap'));
  expect(await screen.findByText('Upload failed: Upload unavailable')).toBeInTheDocument();
});
