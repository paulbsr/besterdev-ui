import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import '@testing-library/jest-dom';
import AudioIntelligence from './AudioIntelligence';
import OAuth2APIClient from '../oauth2/OAuth2APIClient';

jest.mock('../oauth2/OAuth2APIClient', () => ({
  __esModule: true,
  default: { post: jest.fn() },
}));
jest.mock('../banners/BannerWhite', () => () => null);
jest.mock('../banners/BannerLight', () => () => null);
jest.mock('../gradientlines/GradientLine', () => () => null);
jest.mock('../gradientlines/GradientLineThin', () => () => null);
jest.mock('../breakingnews/BreakingNews', () => () => null);
jest.mock('../cyclopedia/CyclopediaTicker', () => () => null);
jest.mock('../quicks/CombinedCreateFP', () => () => null);
jest.mock('../Footer', () => () => null);
jest.mock('../ToastComponent', () => () => null);

const originalFetch = global.fetch;

afterEach(() => {
  global.fetch = originalFetch;
  jest.resetAllMocks();
  jest.restoreAllMocks();
});

function selectFile() {
  fireEvent.change(screen.getByLabelText('Select audio file'), {
    target: { files: [new File(['audio'], 'recording.mp3', { type: 'audio/mpeg' })] },
  });
}

test('shows idle, processing and success states and resets on file selection', async () => {
  let resolveCreate;
  OAuth2APIClient.post
    .mockImplementationOnce(() => new Promise(resolve => { resolveCreate = resolve; }))
    .mockResolvedValueOnce({ data: {} })
    .mockResolvedValueOnce({ data: { transcriptText: 'Hello. How are you?' } })
    .mockResolvedValueOnce({ data: {} });
  global.fetch = jest.fn().mockResolvedValue({ ok: true });

  render(<AudioIntelligence />);
  const recordingCard = within(screen.getByRole('region', { name: 'Audio recording' }));
  expect(recordingCard.getByRole('status')).toBeInTheDocument();
  expect(recordingCard.getByRole('button', { name: 'Start processing' })).toBeInTheDocument();
  expect(screen.getByRole('status')).toHaveClass('audio-intelligence-status--idle');
  expect(screen.getByText('Your transcript will appear here...')).toBeInTheDocument();

  selectFile();
  fireEvent.click(screen.getByRole('checkbox'));
  fireEvent.click(screen.getByRole('button', { name: 'Start processing' }));
  expect(screen.getByRole('status')).toHaveClass('audio-intelligence-status--processing');

  resolveCreate({ data: { recordingId: '123', uploadUrl: 'https://example.test/upload' } });
  await waitFor(() => expect(screen.getByRole('status')).toHaveClass('audio-intelligence-status--success'));
  expect(screen.getByRole('status')).toHaveTextContent('Transcription completed successfully.');
  expect(screen.getByText('Hello.').tagName).toBe('P');
  expect(screen.getByText('How are you?').tagName).toBe('P');
  expect(screen.queryByRole('textbox')).not.toBeInTheDocument();

  selectFile();
  expect(screen.getByRole('status')).toHaveClass('audio-intelligence-status--idle');
  expect(screen.getByText('Your transcript will appear here...')).toBeInTheDocument();
});

test('shows an error state when processing fails', async () => {
  jest.spyOn(console, 'error').mockImplementation(() => {});
  OAuth2APIClient.post.mockRejectedValue(new Error('Upload failed'));
  render(<AudioIntelligence />);

  selectFile();
  fireEvent.click(screen.getByRole('checkbox'));
  fireEvent.click(screen.getByRole('button', { name: 'Start processing' }));

  await waitFor(() => expect(screen.getByRole('status')).toHaveClass('audio-intelligence-status--error'));
  expect(screen.getByRole('status')).toHaveTextContent('Processing failed: Upload failed');
});
