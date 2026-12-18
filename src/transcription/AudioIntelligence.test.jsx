import React from 'react';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import '@testing-library/jest-dom';
import AudioIntelligence from './AudioIntelligence';
import OAuth2APIClient from '../oauth2/OAuth2APIClient';

jest.mock('../oauth2/OAuth2APIClient', () => ({
  __esModule: true,
  default: { get: jest.fn(), post: jest.fn() },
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

beforeEach(() => {
  OAuth2APIClient.get.mockResolvedValue({ data: [] });
});

function selectFile() {
  fireEvent.change(screen.getByLabelText('Select audio file'), {
    target: { files: [new File(['audio'], 'recording.mp3', { type: 'audio/mpeg' })] },
  });
}

test('defaults to text search while allowing another search mode', async () => {
  render(<AudioIntelligence />);
  const searchMode = screen.getByLabelText('Search mode');
  expect(searchMode).toHaveValue('TEXT');

  fireEvent.change(screen.getByLabelText('Search conversations'), {
    target: { value: 'meeting' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Search' }));
  await waitFor(() => expect(OAuth2APIClient.get).toHaveBeenCalledWith(
    '/api/v1/transcription/search',
    expect.objectContaining({ params: { q: 'meeting', mode: 'TEXT', limit: 20 } }),
  ));

  const searchButton = await screen.findByRole('button', { name: 'Search' });
  fireEvent.change(searchMode, { target: { value: 'HYBRID' } });
  fireEvent.click(searchButton);
  await waitFor(() => expect(OAuth2APIClient.get).toHaveBeenCalledWith(
    '/api/v1/transcription/search',
    expect.objectContaining({ params: { q: 'meeting', mode: 'HYBRID', limit: 20 } }),
  ));
});

test('clears the conversation search query and results', async () => {
  OAuth2APIClient.get
    .mockResolvedValueOnce({ data: [{ id: 'one', title: 'Meeting notes', originalFilename: 'meeting.mp3' }] })
    .mockResolvedValueOnce({
      data: {
        results: [{
          recordingId: 'one',
          originalFilename: 'meeting.mp3',
          content: 'Found transcript excerpt.',
          matchType: 'HYBRID',
        }],
      },
    });

  render(<AudioIntelligence />);
  const searchInput = screen.getByLabelText('Search conversations');
  fireEvent.change(searchInput, { target: { value: 'meeting' } });
  fireEvent.click(screen.getByRole('button', { name: 'Search' }));

  expect(await screen.findByText('Found transcript excerpt.')).toBeInTheDocument();
  expect(screen.getByText('Meeting notes', { selector: 'strong' })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Clear' }));

  expect(searchInput).toHaveValue('');
  expect(screen.queryByText('Found transcript excerpt.')).not.toBeInTheDocument();
  expect(screen.queryByText('No matching conversations found.')).not.toBeInTheDocument();
});

test('highlights literal submitted phrases in search excerpts', async () => {
  OAuth2APIClient.get
    .mockResolvedValueOnce({ data: [] })
    .mockResolvedValueOnce({
      data: {
        results: [
          { recordingId: 'one', content: 'C++ planning and c++ review.' },
          { recordingId: 'two', content: 'A related conversation.' },
        ],
      },
    })
    .mockResolvedValueOnce({
      data: { results: [{ recordingId: 'two', content: 'A related conversation.' }] },
    });

  render(<AudioIntelligence />);
  const searchInput = screen.getByLabelText('Search conversations');
  fireEvent.change(searchInput, { target: { value: '  C++  ' } });
  fireEvent.click(screen.getByRole('button', { name: 'Search' }));

  const firstMatch = await screen.findByText('C++', { selector: 'mark' });
  const excerpt = firstMatch.closest('p');
  expect(Array.from(excerpt.querySelectorAll('mark'), mark => mark.textContent)).toEqual(['C++', 'c++']);
  expect(screen.getByText('A related conversation.').querySelector('mark')).toBeNull();

  fireEvent.change(searchInput, { target: { value: 'related' } });
  expect(excerpt.querySelectorAll('mark')).toHaveLength(2);
  fireEvent.click(screen.getByRole('button', { name: 'Search' }));
  expect(await screen.findByText('related', { selector: 'mark' })).toBeInTheDocument();
  expect(screen.queryByText('C++', { selector: 'mark' })).not.toBeInTheDocument();
});

test('highlights the submitted search phrase in an opened transcript and clears it', async () => {
  OAuth2APIClient.get
    .mockResolvedValueOnce({ data: [{ id: 'one', title: 'Meeting' }] })
    .mockResolvedValueOnce({
      data: { results: [{ recordingId: 'one', content: 'C++ planning.' }] },
    })
    .mockResolvedValueOnce({
      data: { transcriptText: 'C++ planning. We discussed c++ again.' },
    });

  render(<AudioIntelligence />);
  const searchInput = screen.getByLabelText('Search conversations');
  fireEvent.change(searchInput, { target: { value: 'C++' } });
  fireEvent.click(screen.getByRole('button', { name: 'Search' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Open conversation' }));

  const transcript = screen.getByRole('heading', { name: 'Transcript' })
    .closest('section').querySelector('.audio-intelligence-transcript');
  await waitFor(() => expect(transcript.querySelectorAll('mark')).toHaveLength(2));
  expect(Array.from(transcript.querySelectorAll('mark'), mark => mark.textContent)).toEqual(['C++', 'c++']);
  const transcriptText = transcript.textContent;
  fireEvent.change(searchInput, { target: { value: 'planning' } });
  expect(transcript.querySelectorAll('mark')).toHaveLength(2);
  fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
  expect(transcript.querySelectorAll('mark')).toHaveLength(0);
  expect(transcript.textContent).toBe(transcriptText);
});

test('searches and highlights only the transcript currently displayed in its card', async () => {
  OAuth2APIClient.get
    .mockResolvedValueOnce({
      data: [{ id: 'one', title: 'Meeting' }],
    })
    .mockResolvedValueOnce({
      data: { transcriptText: 'Local search term. This line is unrelated. Another term here.' },
    });

  render(<AudioIntelligence />);
  fireEvent.click(await screen.findByRole('button', { name: 'Meeting' }));

  const transcriptCard = screen.getByRole('heading', { name: 'Transcript' }).closest('section');
  await within(transcriptCard).findByText(/Local search term/);
  const searchInput = within(transcriptCard).getByRole('searchbox', { name: 'Search this transcript' });
  fireEvent.change(searchInput, { target: { value: 'term' } });

  expect(within(transcriptCard).getByRole('status')).toHaveTextContent('2 matches');
  expect(Array.from(transcriptCard.querySelectorAll('.audio-intelligence-transcript mark'), mark => mark.textContent))
    .toEqual(['term', 'term']);
  expect(OAuth2APIClient.get).toHaveBeenCalledTimes(2);
  expect(OAuth2APIClient.get).not.toHaveBeenCalledWith(
    '/api/v1/transcription/search',
    expect.anything(),
  );
});

test('shows elapsed transcript segment times in minutes and seconds', async () => {
  OAuth2APIClient.get
    .mockResolvedValueOnce({
      data: [{ id: 'one', title: 'Meeting' }],
    })
    .mockResolvedValueOnce({
      data: {
        transcriptText: 'Opening thought. Next thought. Later thought.',
        segments: [
          { start: 5.2, end: 10.1, text: 'Opening thought.' },
          { start: 12.8, end: 25.9, text: 'Next thought.' },
          { start: 3605.9, end: 3606, text: 'Later thought.' },
        ],
      },
    });

  render(<AudioIntelligence />);
  fireEvent.click(await screen.findByRole('button', { name: 'Meeting' }));

  const transcriptCard = screen.getByRole('heading', { name: 'Transcript' }).closest('section');
  expect(await within(transcriptCard).findByText('Opening thought.')).toBeInTheDocument();
  expect(within(transcriptCard).getByText('00:05', { selector: 'time' })).toHaveAttribute('datetime', 'PT5S');
  expect(within(transcriptCard).getByText('00:12', { selector: 'time' })).toBeInTheDocument();
  expect(within(transcriptCard).getByText('60:05', { selector: 'time' })).toHaveAttribute('datetime', 'PT3605S');
  expect(within(transcriptCard).getByText('· 1:00:06')).toBeInTheDocument();

  fireEvent.change(
    within(transcriptCard).getByRole('searchbox', { name: 'Search this transcript' }),
    { target: { value: 'thought' } },
  );
  expect(within(transcriptCard).getByRole('status')).toHaveTextContent(
    '3 matches found at 00:05, 00:12, 60:05',
  );
});

test('uses the list name in the transcript when a title is missing', async () => {
  OAuth2APIClient.get
    .mockResolvedValueOnce({ data: [{ id: 'one', originalFilename: 'recording.mp3' }, { id: 'two' }] })
    .mockResolvedValueOnce({ data: { transcriptText: 'First transcript.' } })
    .mockResolvedValueOnce({ data: { transcriptText: 'Second transcript.' } });

  render(<AudioIntelligence />);
  const transcriptHeading = screen.getByRole('heading', { name: 'Transcript' }).parentElement;
  fireEvent.click(await screen.findByRole('button', { name: 'recording.mp3' }));
  await screen.findByText('First transcript.');
  expect(within(transcriptHeading).getByText('recording.mp3')).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'Transcription 2' }));
  await screen.findByText('Second transcript.');
  expect(within(transcriptHeading).getByText('Transcription 2')).toBeInTheDocument();
});

test('filters conversation search results by recording', async () => {
  OAuth2APIClient.get
    .mockResolvedValueOnce({
      data: [
        { id: 'one', originalFilename: 'meeting.mp3' },
        { id: 'two', originalFilename: 'interview.mp3' },
      ],
    })
    .mockResolvedValueOnce({
      data: {
        results: [
          { recordingId: 'one', content: 'Meeting result.' },
          { recordingId: 'two', content: 'Interview result.' },
        ],
      },
    });

  render(<AudioIntelligence />);
  const recordingFilter = screen.getByLabelText('Recording to search');
  await screen.findByRole('option', { name: 'meeting.mp3' });

  fireEvent.change(screen.getByLabelText('Search conversations'), {
    target: { value: 'conversation' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Search' }));
  expect(await screen.findByText('Meeting result.')).toBeInTheDocument();
  expect(screen.getByText('Interview result.')).toBeInTheDocument();

  fireEvent.change(recordingFilter, { target: { value: 'two' } });
  expect(screen.queryByText('Meeting result.')).not.toBeInTheDocument();
  expect(screen.getByText('Interview result.')).toBeInTheDocument();

  fireEvent.change(recordingFilter, { target: { value: '' } });
  expect(screen.getByText('Meeting result.')).toBeInTheDocument();
  expect(screen.getByText('Interview result.')).toBeInTheDocument();

  fireEvent.change(recordingFilter, { target: { value: 'two' } });
  fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
  expect(recordingFilter).toHaveValue('');
});

test('lists available transcriptions and loads a selected transcript and analysis', async () => {
  OAuth2APIClient.get.mockResolvedValueOnce({
    data: [
      {
        id: 'one',
        title: 'Meeting notes',
        originalFilename: 'meeting-notes.mp3',
        createdAt: '2026-12-10T20:18:42.123Z',
        durationSeconds: 3725,
        fileSize: 1572864,
      },
      {
        id: 'two',
        originalFilename: 'interview.mp3',
        createdAt: '2025-02-02',
        durationSeconds: 0,
        fileSize: 512,
      },
      {
        id: 'three',
        title: 'Unprocessed recording',
      },
    ],
  }).mockResolvedValueOnce({
    data: {
      recordingId: 'one',
      transcriptText: 'First available transcript.',
      summary: 'Meeting agenda details.',
      keyPoints: ['Discussed the schedule.'],
      topics: ['Scheduling', { name: 'Budget review', category: 'Finance' }],
      entities: [{ name: 'Acme', type: 'organization' }],
    },
  });

  render(<AudioIntelligence />);

  const table = await screen.findByRole('table');
  expect(within(table).getAllByRole('columnheader').map(header => header.textContent)).toEqual([
    'ID',
    'Name',
    'Date',
    'Duration',
    'Size',
    'Listen',
  ]);
  expect(within(table).getByText('one')).toBeInTheDocument();
  expect(within(table).getByText('2026-12-10T20:18')).toBeInTheDocument();
  expect(within(table).getByText('2025-02-02')).toBeInTheDocument();
  expect(within(table).getByText('1:02:05')).toBeInTheDocument();
  expect(within(table).getByText('1.50 MB')).toBeInTheDocument();
  expect(within(table).getByText('00:00')).toBeInTheDocument();
  expect(within(table).getByText('512 B')).toBeInTheDocument();
  expect(within(table).getAllByText('Not available')).toHaveLength(2);
  expect(within(table).getByRole('button', { name: 'Meeting notes' })).toBeInTheDocument();
  expect(within(table).getByRole('button', { name: 'interview.mp3' })).toBeInTheDocument();
  expect(within(screen.getByLabelText('Recording to search')).getByRole('option', { name: 'Meeting notes' })).toBeInTheDocument();

  fireEvent.click(within(table).getByRole('button', { name: 'Meeting notes' }));
  expect(await screen.findByText('First available transcript.')).toBeInTheDocument();
  expect(screen.getByText('Meeting agenda details.')).toBeInTheDocument();
  expect(screen.getByText('Discussed the schedule.')).toBeInTheDocument();
  expect(
    within(screen.getByRole('heading', { name: 'Transcript' }).parentElement)
      .getByText('Meeting notes')
  ).toBeInTheDocument();
  expect(
    within(screen.getByRole('heading', { name: 'Transcript' }).parentElement)
      .getByText('· 1:02:05')
  ).toBeInTheDocument();
  expect(
    within(screen.getByRole('heading', { name: 'Analysis results' }).parentElement)
      .getByText('Meeting notes')
  ).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Summary' })).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Topics' })).toBeInTheDocument();
  expect(screen.getByText('Scheduling')).toBeInTheDocument();
  const topicRow = screen.getByText('Budget review').closest('.audio-intelligence-analysis-item-row');
  expect(within(topicRow).getByText('Finance')).toBeInTheDocument();
  expect(within(topicRow).getByText('Category:')).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Entities' })).toBeInTheDocument();
  expect(screen.getByText('Acme')).toBeInTheDocument();
  const entityRow = screen.getByText('Acme').closest('.audio-intelligence-analysis-item-row');
  expect(within(entityRow).queryByText('organization')).not.toBeInTheDocument();
  expect(within(entityRow).queryByText('Category:')).not.toBeInTheDocument();
  expect(within(table).getByRole('button', { name: 'Meeting notes' })).toHaveAttribute('aria-pressed', 'true');
  expect(OAuth2APIClient.get).toHaveBeenCalledWith('/api/v1/transcription', {
    caller: 'AudioIntelligence',
  });
  expect(OAuth2APIClient.get).toHaveBeenCalledWith('/api/v1/transcription/one', {
    caller: 'AudioIntelligence',
  });
});

test('reports detail request failures and missing saved results', async () => {
  OAuth2APIClient.get
    .mockResolvedValueOnce({ data: [{ recordingId: 35, title: 'Meeting' }] })
    .mockRejectedValueOnce(new Error('Network unavailable'))
    .mockResolvedValueOnce({ data: { recordingId: 35, transcriptText: null, summary: null } });

  render(<AudioIntelligence />);
  const name = await screen.findByRole('button', { name: 'Meeting' });
  fireEvent.click(name);
  expect(await screen.findByRole('alert')).toHaveTextContent('Could not load transcription: Network unavailable');
  fireEvent.click(name);
  expect(await screen.findByText('No transcript is available for this recording.')).toBeInTheDocument();
  expect(screen.getByText('No analysis is available for this recording.')).toBeInTheDocument();
  expect(OAuth2APIClient.get).toHaveBeenCalledWith('/api/v1/transcription/35', {
    caller: 'AudioIntelligence',
  });
});

test('keeps the most recently selected transcription when responses arrive out of order', async () => {
  let resolveFirst;
  OAuth2APIClient.get
    .mockResolvedValueOnce({ data: [{ id: 1, title: 'First' }, { id: 2, title: 'Second' }] })
    .mockImplementationOnce(() => new Promise(resolve => { resolveFirst = resolve; }))
    .mockResolvedValueOnce({ data: { transcriptText: 'Second transcript.', summary: 'Second summary.' } });

  render(<AudioIntelligence />);
  fireEvent.click(await screen.findByRole('button', { name: 'First' }));
  fireEvent.click(screen.getByRole('button', { name: 'Second' }));
  expect(await screen.findByText('Second transcript.')).toBeInTheDocument();
  await act(async () => resolveFirst({ data: { transcriptText: 'First transcript.', summary: 'First summary.' } }));
  expect(screen.getByText('Second summary.')).toBeInTheDocument();
  expect(screen.queryByText('First transcript.')).not.toBeInTheDocument();
});

test('shows idle, processing and success states and resets on file selection', async () => {
  let resolveCreate;
  OAuth2APIClient.post
    .mockImplementationOnce(() => new Promise(resolve => { resolveCreate = resolve; }))
    .mockResolvedValueOnce({ data: {} })
    .mockResolvedValueOnce({
      data: {
        transcriptText: 'Hello. How are you?',
        segments: [
          { start: 5.2, text: 'Hello.' },
          { start: 12.8, text: 'How are you?' },
        ],
      },
    })
    .mockResolvedValueOnce({ data: {} });
  global.fetch = jest.fn().mockResolvedValue({ ok: true });

  render(<AudioIntelligence />);
  const recordingCard = within(screen.getByRole('region', { name: 'Make or Select an Audio Recording' }));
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
  const transcript = screen.getByRole('heading', { name: 'Transcript' })
    .closest('section').querySelector('.audio-intelligence-transcript');
  const transcriptLines = transcript.querySelectorAll('.audio-intelligence-transcript-line');
  expect(transcriptLines).toHaveLength(2);
  expect(transcriptLines[0]).toHaveTextContent('Hello.');
  expect(transcriptLines[0].querySelector('time')).toHaveTextContent('00:05');
  expect(transcriptLines[1]).toHaveTextContent('How are you?');
  expect(transcriptLines[1].querySelector('time')).toHaveTextContent('00:12');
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
  expect(screen.getByRole('status')).toHaveTextContent('Processing failed while creating recording: Upload failed');
});

describe('browser recording', () => {
  let originalMediaDevices;
  let originalMediaRecorder;
  let originalCreateObjectURL;
  let originalRevokeObjectURL;
  let originalCrypto;
  let recorder;
  let track;

  beforeEach(() => {
    originalMediaDevices = Object.getOwnPropertyDescriptor(navigator, 'mediaDevices');
    originalMediaRecorder = global.MediaRecorder;
    originalCreateObjectURL = URL.createObjectURL;
    originalRevokeObjectURL = URL.revokeObjectURL;
    originalCrypto = Object.getOwnPropertyDescriptor(global, 'crypto');
    let randomByte = 0;
    Object.defineProperty(global, 'crypto', {
      configurable: true,
      value: { getRandomValues: array => array.fill(randomByte++) },
    });
    track = { stop: jest.fn() };
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: { getUserMedia: jest.fn().mockResolvedValue({ getTracks: () => [track] }) },
    });
    global.MediaRecorder = class {
      static isTypeSupported(type) { return type === 'audio/webm;codecs=opus'; }
      constructor(stream, options) {
        this.mimeType = options.mimeType;
        this.state = 'inactive';
        recorder = this;
      }
      start() { this.state = 'recording'; }
      pause() { this.state = 'paused'; }
      resume() { this.state = 'recording'; }
      stop() {
        this.state = 'inactive';
        if (this.finalChunk) this.ondataavailable?.({ data: this.finalChunk });
        this.onstop?.();
      }
      emit(data) { this.ondataavailable({ data }); }
    };
    URL.createObjectURL = jest.fn(() => 'blob:recording');
    URL.revokeObjectURL = jest.fn();
  });

  afterEach(() => {
    cleanup();
    if (originalMediaDevices) Object.defineProperty(navigator, 'mediaDevices', originalMediaDevices);
    else delete navigator.mediaDevices;
    global.MediaRecorder = originalMediaRecorder;
    URL.createObjectURL = originalCreateObjectURL;
    URL.revokeObjectURL = originalRevokeObjectURL;
    if (originalCrypto) Object.defineProperty(global, 'crypto', originalCrypto);
    else delete global.crypto;
  });

  test('places recording controls before the file picker in the same bar', async () => {
    render(<AudioIntelligence />);
    await screen.findByText('No transcriptions are available yet.');
    const bar = within(screen.getByRole('group', { name: 'Recording and file selection' }));
    const controls = bar.getAllByRole('button');
    expect(controls.map(button => button.textContent)).toEqual(['Record', 'Pause', 'Stop']);
    expect(controls[2].compareDocumentPosition(bar.getByLabelText('Select audio file')) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  test('warns before leaving while recording or paused, and removes the warning when stopped or unmounted', async () => {
    const shouldWarn = () => {
      const event = new Event('beforeunload', { cancelable: true });
      window.dispatchEvent(event);
      return event.defaultPrevented;
    };

    const { unmount } = render(<AudioIntelligence />);
    expect(shouldWarn()).toBe(false);
    fireEvent.click(screen.getByRole('button', { name: 'Record' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Pause' })).toBeEnabled());
    expect(shouldWarn()).toBe(true);

    fireEvent.click(screen.getByRole('button', { name: 'Pause' }));
    expect(shouldWarn()).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Resume' }));
    expect(shouldWarn()).toBe(true);

    recorder.finalChunk = new Blob(['audio'], { type: 'audio/webm;codecs=opus' });
    fireEvent.click(screen.getByRole('button', { name: 'Stop' }));
    await screen.findByLabelText('Recording playback');
    expect(shouldWarn()).toBe(false);

    fireEvent.click(screen.getByRole('button', { name: 'Record' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Pause' })).toBeEnabled());
    expect(shouldWarn()).toBe(true);
    unmount();
    expect(shouldWarn()).toBe(false);
  });

  test('records, previews and submits through the existing workflow', async () => {
    OAuth2APIClient.post
      .mockResolvedValueOnce({ data: { recordingId: '123', uploadUrl: 'https://example.test/upload' } })
      .mockResolvedValueOnce({ data: {} })
      .mockResolvedValueOnce({ data: { transcriptText: 'Hello.' } })
      .mockResolvedValueOnce({ data: {} });
    global.fetch = jest.fn().mockResolvedValue({ ok: true });

    const { unmount } = render(<AudioIntelligence />);
    const now = jest.spyOn(Date, 'now').mockReturnValue(1000);
    fireEvent.click(screen.getByRole('button', { name: 'Record' }));
    await screen.findByRole('button', { name: 'Pause' });
    await waitFor(() => expect(screen.getByRole('button', { name: 'Pause' })).toBeEnabled());
    expect(navigator.mediaDevices.getUserMedia).toHaveBeenCalledWith({ audio: true });
    expect(screen.getByLabelText('Select audio file')).toBeDisabled();
    expect(screen.getByText('Recording in progress')).toBeInTheDocument();
    now.mockReturnValue(61000);
    fireEvent.click(screen.getByRole('button', { name: 'Pause' }));
    expect(recorder.state).toBe('paused');
    expect(screen.getByText('Recording paused')).toBeInTheDocument();
    expect(screen.queryByText('Recording in progress')).not.toBeInTheDocument();
    now.mockReturnValue(90000);
    fireEvent.click(screen.getByRole('button', { name: 'Resume' }));
    expect(recorder.state).toBe('recording');
    expect(screen.getByText('Recording in progress')).toBeInTheDocument();
    recorder.finalChunk = new Blob(['audio'], { type: 'audio/webm;codecs=opus' });
    now.mockReturnValue(93000);
    fireEvent.click(screen.getByRole('button', { name: 'Stop' }));
    now.mockRestore();
    expect(track.stop).toHaveBeenCalled();
    expect(screen.queryByText('Recording in progress')).not.toBeInTheDocument();
    expect(await screen.findByLabelText('Recording playback')).toHaveAttribute('src', 'blob:recording');
    expect(screen.getByRole('button', { name: 'Start processing' })).toBeDisabled();

    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(screen.getByRole('button', { name: 'Start processing' }));
    await waitFor(() => expect(screen.getByRole('status')).toHaveClass('audio-intelligence-status--success'));
    expect(OAuth2APIClient.post.mock.calls[0][1]).toMatchObject({
      contentType: 'audio/webm;codecs=opus',
      fileSize: 5,
      durationSeconds: 63,
      consentConfirmed: true,
    });
    expect(OAuth2APIClient.post.mock.calls[0][1].originalFilename).toMatch(/^recording-[0-9a-f]{32}\.webm$/);
    expect(global.fetch.mock.calls[0][1].body).toBeInstanceOf(File);
    unmount();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:recording');
  });

  test('uses a new upload filename when retrying the same browser recording', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    OAuth2APIClient.post.mockRejectedValue(new Error('Internal Server Error'));
    render(<AudioIntelligence />);
    fireEvent.click(screen.getByRole('button', { name: 'Record' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Stop' })).toBeEnabled());
    recorder.finalChunk = new Blob(['audio'], { type: 'audio/webm;codecs=opus' });
    fireEvent.click(screen.getByRole('button', { name: 'Stop' }));
    await screen.findByLabelText('Recording playback');
    fireEvent.click(screen.getByRole('checkbox'));

    fireEvent.click(screen.getByRole('button', { name: 'Start processing' }));
    await waitFor(() => expect(screen.getByRole('status')).toHaveClass('audio-intelligence-status--error'));
    const firstFilename = OAuth2APIClient.post.mock.calls[0][1].originalFilename;
    fireEvent.click(screen.getByRole('button', { name: 'Start processing' }));
    await waitFor(() => expect(OAuth2APIClient.post).toHaveBeenCalledTimes(2));
    const secondFilename = OAuth2APIClient.post.mock.calls[1][1].originalFilename;
    expect(firstFilename).toMatch(/^recording-[0-9a-f]{32}\.webm$/);
    expect(secondFilename).toMatch(/^recording-[0-9a-f]{32}\.webm$/);
    expect(secondFilename).not.toBe(firstFilename);
  });

  test('rejects oversized recordings and releases the microphone', async () => {
    render(<AudioIntelligence />);
    fireEvent.click(screen.getByRole('button', { name: 'Record' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Stop' })).toBeEnabled());
    act(() => recorder.emit({ size: 25 * 1024 * 1024 + 1 }));
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('exceeded the 25 MB limit'));
    expect(track.stop).toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Start processing' })).toBeDisabled();
  });

  test('reports microphone permission errors', async () => {
    navigator.mediaDevices.getUserMedia.mockRejectedValue(new Error('Permission denied'));
    render(<AudioIntelligence />);
    fireEvent.click(screen.getByRole('button', { name: 'Record' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Permission denied');
    expect(screen.getByLabelText('Select audio file')).toBeEnabled();
  });

  test('clears the preview and consent when choosing a different file', async () => {
    render(<AudioIntelligence />);
    fireEvent.click(screen.getByRole('button', { name: 'Record' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Stop' })).toBeEnabled());
    recorder.finalChunk = new Blob(['audio'], { type: 'audio/webm;codecs=opus' });
    fireEvent.click(screen.getByRole('button', { name: 'Stop' }));
    await screen.findByLabelText('Recording playback');
    fireEvent.click(screen.getByRole('checkbox'));
    selectFile();
    expect(screen.queryByLabelText('Recording playback')).not.toBeInTheDocument();
    expect(screen.getByRole('checkbox')).not.toBeChecked();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:recording');
  });

  test('releases the microphone on unmount while recording', async () => {
    const { unmount } = render(<AudioIntelligence />);
    fireEvent.click(screen.getByRole('button', { name: 'Record' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Stop' })).toBeEnabled());
    unmount();
    expect(recorder.state).toBe('inactive');
    expect(track.stop).toHaveBeenCalled();
  });

  test('releases the microphone if permission resolves after unmount', async () => {
    let resolveStream;
    navigator.mediaDevices.getUserMedia.mockReturnValue(new Promise(resolve => { resolveStream = resolve; }));
    const { unmount } = render(<AudioIntelligence />);
    fireEvent.click(screen.getByRole('button', { name: 'Record' }));
    unmount();
    resolveStream({ getTracks: () => [track] });
    await waitFor(() => expect(track.stop).toHaveBeenCalled());
  });
});
