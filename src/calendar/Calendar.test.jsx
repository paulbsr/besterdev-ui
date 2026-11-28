import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import Calendar from './Calendar';
import OAuth2APIClient from '../oauth2/OAuth2APIClient';

jest.mock('../oauth2/OAuth2APIClient', () => ({
  __esModule: true,
  default: { get: jest.fn(), post: jest.fn(), put: jest.fn(), delete: jest.fn() },
}));

beforeEach(() => {
  jest.useFakeTimers().setSystemTime(new Date(2024, 1, 15, 12));
  OAuth2APIClient.get.mockResolvedValue({ data: [] });
});

afterEach(() => {
  jest.clearAllMocks();
  jest.restoreAllMocks();
  jest.useRealTimers();
});

test('loads the visible month and saves a new event on Enter', async () => {
  OAuth2APIClient.get.mockResolvedValue({ data: [{ id: 1, date: '2024-02-10', title: 'Existing' }] });
  OAuth2APIClient.post.mockResolvedValue({ data: { id: 2, date: '2024-02-29', title: 'Leap day meeting' } });
  render(<Calendar />);

  expect(await screen.findByRole('button', { name: /10 February 2024, 1 event: Existing/ })).toBeInTheDocument();
  expect(OAuth2APIClient.get).toHaveBeenCalledWith('/api/v1/calendar/events', {
    params: { from: '2024-02-01', to: '2024-02-29' },
  });

  fireEvent.click(screen.getByRole('button', { name: 'Thursday, 29 February 2024, 0 events' }));
  fireEvent.change(screen.getByLabelText('Event name'), { target: { value: '__other__' } });
  fireEvent.change(screen.getByLabelText('Custom event name'), { target: { value: '  Leap day meeting  ' } });
  fireEvent.submit(screen.getByRole('form', { name: /Add event on/ }));

  expect(await screen.findByRole('button', { name: /29 February 2024, 1 event: Leap day meeting/ })).toBeInTheDocument();
  expect(OAuth2APIClient.post).toHaveBeenCalledWith('/api/v1/calendar/events', {
    date: '2024-02-29',
    title: 'Leap day meeting',
    startTime: null,
    endTime: null,
    description: null,
  });
});

test('validates blank names and reports save failures', async () => {
  jest.spyOn(console, 'error').mockImplementation(() => {});
  OAuth2APIClient.post.mockRejectedValue(new Error('fail'));
  render(<Calendar />);
  fireEvent.click(screen.getByRole('button', { name: 'Thursday, 29 February 2024, 0 events' }));

  fireEvent.submit(screen.getByRole('form', { name: /Add event on/ }));
  expect(screen.getByRole('alert')).toHaveTextContent('Enter an event name.');
  expect(OAuth2APIClient.post).not.toHaveBeenCalled();

  fireEvent.change(screen.getByLabelText('Event name'), { target: { value: 'Helen' } });
  fireEvent.submit(screen.getByRole('form', { name: /Add event on/ }));
  await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Unable to save this event'));
  expect(screen.getByLabelText('Event name')).toHaveValue('Helen');
});

test('shows an error when events cannot be loaded', async () => {
  jest.spyOn(console, 'error').mockImplementation(() => {});
  OAuth2APIClient.get.mockRejectedValue(new Error('fail'));
  render(<Calendar />);
  expect(await screen.findByRole('alert')).toHaveTextContent('Unable to load calendar events');
});

test('clicking an event edits it on Enter, deletes it when cleared, and cancels on Escape', async () => {
  OAuth2APIClient.get.mockResolvedValue({ data: [
    { id: 1, date: '2024-02-10', title: 'Old' },
    { id: 2, date: '2024-02-11', title: 'Remove me' },
  ] });
  OAuth2APIClient.put.mockResolvedValue({ data: { id: 1, date: '2024-02-10', title: 'New' } });
  OAuth2APIClient.delete.mockResolvedValue({});
  render(<Calendar />);

  fireEvent.click(await screen.findByText('Old'));
  fireEvent.change(screen.getByLabelText('Edit event name'), { target: { value: ' New ' } });
  fireEvent.keyDown(screen.getByLabelText('Edit event name'), { key: 'Enter' });
  expect(await screen.findByText('New')).toBeInTheDocument();
  expect(OAuth2APIClient.put).toHaveBeenCalledWith('/api/v1/calendar/events/1', { date: '2024-02-10', title: 'New', startTime: null, endTime: null, description: null });

  fireEvent.click(screen.getByText('Remove me'));
  fireEvent.change(screen.getByLabelText('Edit event name'), { target: { value: '' } });
  fireEvent.keyDown(screen.getByLabelText('Edit event name'), { key: 'Enter' });
  await waitFor(() => expect(screen.queryByText('Remove me')).not.toBeInTheDocument());
  expect(OAuth2APIClient.delete).toHaveBeenCalledWith('/api/v1/calendar/events/2');

  fireEvent.click(screen.getByText('New'));
  fireEvent.keyDown(screen.getByLabelText('Edit event name'), { key: 'Escape' });
  expect(screen.queryByLabelText('Edit event name')).not.toBeInTheDocument();
});
