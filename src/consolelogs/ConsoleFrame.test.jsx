import React from 'react';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import '@testing-library/jest-dom';
import useRecordEditPermission from '../iam/useRecordEditPermission';
import ConsoleFrame from './ConsoleFrame';
import { recordApiResult } from './ConsoleCapture';

jest.mock('../iam/useRecordEditPermission', () => jest.fn());

beforeEach(() => {
  useRecordEditPermission.mockReturnValue(true);
});

test('only authorised users can view diagnostics, and revocation clears them', async () => {
  useRecordEditPermission.mockReturnValue(false);
  const { rerender } = render(<ConsoleFrame />);
  expect(screen.queryByRole('button', { name: 'Show console output' })).not.toBeInTheDocument();

  useRecordEditPermission.mockReturnValue(true);
  rerender(<ConsoleFrame />);
  fireEvent.click(screen.getByRole('button', { name: 'Show console output' }));
  act(() => recordApiResult({ url: '/api/v1/tasks/123', method: 'get' }, 200, 15));
  expect(await screen.findByText(/Tasks GET: HTTP 200 \(15 ms\)/)).toBeInTheDocument();

  useRecordEditPermission.mockReturnValue(false);
  rerender(<ConsoleFrame />);
  expect(screen.queryByRole('region', { name: 'Console Output' })).not.toBeInTheDocument();
  useRecordEditPermission.mockReturnValue(true);
  rerender(<ConsoleFrame />);
  fireEvent.click(screen.getByRole('button', { name: 'Show console output' }));
  expect(screen.queryByText(/Tasks GET/)).not.toBeInTheDocument();
});

test('shows safe API and console summaries, filters and copies without sensitive data', async () => {
  const originalClipboard = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
  const writeText = jest.fn().mockResolvedValue();
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
  const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
  const { unmount } = render(<ConsoleFrame />);

  try {
    fireEvent.click(screen.getByRole('button', { name: 'Show console output' }));
    act(() => {
      recordApiResult({ url: '/api/v1/tasks/private-name?token=secret', method: 'get' }, 503, 42);
      recordApiResult({ url: '/api/v1/calendar/events', method: 'post' }, 201, 12);
      recordApiResult({ url: '/api/v1/pcap?filename=private-name', method: 'post' }, 401, 20);
      console.error('Unable to save calendar event:', { token: 'secret' });
      console.error('Bearer secret person@example.com', { password: 'secret' });
    });

    expect(await screen.findByText(/Tasks GET: HTTP 503 \(42 ms\)/)).toHaveTextContent('Retry later');
    expect(screen.getByText(/Calendar POST: HTTP 201/)).toBeInTheDocument();
    expect(screen.getByText(/PCAP POST: HTTP 401/)).toBeInTheDocument();
    expect(screen.getByText(/Unable to save the calendar event/)).toBeInTheDocument();
    expect(screen.getByText(/Application error/)).toBeInTheDocument();
    expect(screen.getByText(/Backend: Responded/)).toBeInTheDocument();
    expect(screen.queryByText(/secret|person@example.com|private-name/)).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Severity'), { target: { value: 'error' } });
    fireEvent.change(screen.getByLabelText('Search'), { target: { value: 'tasks' } });
    const entries = screen.getByLabelText('Diagnostic entries');
    expect(within(entries).getByText(/Tasks GET/)).toBeInTheDocument();
    expect(within(entries).queryByText(/Calendar POST|Application error/)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Copy' }));
    await waitFor(() => expect(writeText).toHaveBeenCalledTimes(1));
    expect(writeText.mock.calls[0][0]).toContain('Tasks GET');
    expect(writeText.mock.calls[0][0]).not.toMatch(/secret|person@example.com|private-name/);
    expect(await screen.findByRole('status')).toHaveTextContent('Diagnostics copied');

    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
    expect(screen.getByText('No matching diagnostics.')).toBeInTheDocument();
  } finally {
    unmount();
    errorSpy.mockRestore();
    if (originalClipboard) Object.defineProperty(navigator, 'clipboard', originalClipboard);
    else delete navigator.clipboard;
  }
});

test('updates browser connection status', () => {
  const original = Object.getOwnPropertyDescriptor(navigator, 'onLine');
  Object.defineProperty(navigator, 'onLine', { configurable: true, value: true });
  const { unmount } = render(<ConsoleFrame />);
  try {
    fireEvent.click(screen.getByRole('button', { name: 'Show console output' }));
    expect(screen.getByText('Browser connection: Online')).toBeInTheDocument();
    Object.defineProperty(navigator, 'onLine', { configurable: true, value: false });
    fireEvent(window, new Event('offline'));
    expect(screen.getByText('Browser connection: Offline')).toBeInTheDocument();
    Object.defineProperty(navigator, 'onLine', { configurable: true, value: true });
    fireEvent(window, new Event('online'));
    expect(screen.getByText('Browser connection: Online')).toBeInTheDocument();
  } finally {
    unmount();
    if (original) Object.defineProperty(navigator, 'onLine', original);
    else delete navigator.onLine;
  }
});

test('reports missing responses and clipboard failures', async () => {
  const originalClipboard = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: jest.fn().mockRejectedValue(new Error('denied')) } });
  const { unmount } = render(<ConsoleFrame />);
  try {
    fireEvent.click(screen.getByRole('button', { name: 'Show console output' }));
    act(() => recordApiResult({ url: '/api/v1/tasks', method: 'get' }, undefined, 10));
    expect(await screen.findByText(/No response.*Check your connection/)).toBeInTheDocument();
    expect(screen.getByText(/Backend: No response/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Copy' }));
    expect(await screen.findByRole('status')).toHaveTextContent('Unable to copy diagnostics');
  } finally {
    unmount();
    if (originalClipboard) Object.defineProperty(navigator, 'clipboard', originalClipboard);
    else delete navigator.clipboard;
  }
});
