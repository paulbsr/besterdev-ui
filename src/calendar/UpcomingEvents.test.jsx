import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import '@testing-library/jest-dom';
import UpcomingEvents from './UpcomingEvents';
import OAuth2APIClient from '../oauth2/OAuth2APIClient';

jest.mock('../oauth2/OAuth2APIClient', () => ({
  __esModule: true,
  default: { get: jest.fn(), put: jest.fn(), delete: jest.fn() },
}));

beforeEach(() => {
  jest.useFakeTimers().setSystemTime(new Date(2024, 1, 15, 12));
});

afterEach(() => {
  jest.resetAllMocks();
  jest.useRealTimers();
});

test('requests the next 7 days and groups events by date', async () => {
  OAuth2APIClient.get.mockResolvedValue({ data: [
    { id: 1, date: '2024-02-16', title: 'Dentist' },
    { id: 2, date: '2024-02-16', title: 'Lunch' },
    { id: 3, date: '2024-02-21', title: 'Review' },
  ] });
  render(<MemoryRouter><UpcomingEvents /></MemoryRouter>);

  expect(await screen.findByText('Friday 16 February')).toBeInTheDocument();
  expect(screen.getByText('Dentist')).toBeInTheDocument();
  expect(screen.getByText('Lunch')).toBeInTheDocument();
  expect(screen.getByText('Wednesday 21 February')).toBeInTheDocument();
  expect(OAuth2APIClient.get).toHaveBeenCalledWith('/api/v1/calendar/events', {
    params: { from: '2024-02-15', to: '2024-02-21' },
  });
});

test('shows an empty message when there are no events', async () => {
  OAuth2APIClient.get.mockResolvedValue({ data: [] });
  render(<MemoryRouter><UpcomingEvents /></MemoryRouter>);
  expect(await screen.findByText('No events in the next 7 days.')).toBeInTheDocument();
});

test('edits an event on Enter and cancels changes on Escape', async () => {
  OAuth2APIClient.get.mockResolvedValue({ data: [{ id: 1, date: '2024-02-16', title: 'Dentist' }] });
  OAuth2APIClient.put.mockResolvedValue({ data: { id: 1, date: '2024-02-16', title: 'Dental appointment' } });
  render(<MemoryRouter><UpcomingEvents /></MemoryRouter>);

  fireEvent.click(await screen.findByRole('button', { name: 'Dentist' }));
  const input = screen.getByRole('textbox', { name: 'Edit event name' });
  expect(input).toHaveFocus();
  fireEvent.change(input, { target: { value: '  Dental appointment  ' } });
  fireEvent.keyDown(input, { key: 'Enter' });
  expect(await screen.findByRole('button', { name: 'Dental appointment' })).toBeInTheDocument();
  expect(OAuth2APIClient.put).toHaveBeenCalledWith('/api/v1/calendar/events/1', {
    date: '2024-02-16',
    title: 'Dental appointment',
  });

  fireEvent.click(screen.getByRole('button', { name: 'Dental appointment' }));
  fireEvent.change(screen.getByRole('textbox', { name: 'Edit event name' }), { target: { value: 'Cancelled' } });
  fireEvent.keyDown(screen.getByRole('textbox', { name: 'Edit event name' }), { key: 'Escape' });
  expect(screen.getByRole('button', { name: 'Dental appointment' })).toBeInTheDocument();
  expect(OAuth2APIClient.put).toHaveBeenCalledTimes(1);
});

test('deletes a cleared event and shows the empty state', async () => {
  OAuth2APIClient.get.mockResolvedValue({ data: [{ id: 1, date: '2024-02-16', title: 'Dentist' }] });
  OAuth2APIClient.delete.mockResolvedValue({});
  render(<MemoryRouter><UpcomingEvents /></MemoryRouter>);

  fireEvent.click(await screen.findByRole('button', { name: 'Dentist' }));
  fireEvent.change(screen.getByRole('textbox', { name: 'Edit event name' }), { target: { value: ' ' } });
  fireEvent.keyDown(screen.getByRole('textbox', { name: 'Edit event name' }), { key: 'Enter' });
  expect(await screen.findByText('No events in the next 7 days.')).toBeInTheDocument();
  expect(OAuth2APIClient.delete).toHaveBeenCalledWith('/api/v1/calendar/events/1');
});

test('keeps the edit and reports a failed save so it can be retried', async () => {
  jest.spyOn(console, 'error').mockImplementation(() => {});
  OAuth2APIClient.get.mockResolvedValue({ data: [{ id: 1, date: '2024-02-16', title: 'Dentist' }] });
  OAuth2APIClient.put.mockRejectedValueOnce(new Error('fail')).mockResolvedValueOnce({
    data: { id: 1, date: '2024-02-16', title: 'New appointment' },
  });
  render(<MemoryRouter><UpcomingEvents /></MemoryRouter>);

  fireEvent.click(await screen.findByRole('button', { name: 'Dentist' }));
  fireEvent.change(screen.getByRole('textbox', { name: 'Edit event name' }), { target: { value: 'New appointment' } });
  fireEvent.keyDown(screen.getByRole('textbox', { name: 'Edit event name' }), { key: 'Enter' });
  expect(await screen.findByRole('alert')).toHaveTextContent('Unable to update this event');
  expect(screen.getByRole('textbox', { name: 'Edit event name' })).toHaveValue('New appointment');
  fireEvent.keyDown(screen.getByRole('textbox', { name: 'Edit event name' }), { key: 'Enter' });
  expect(await screen.findByRole('button', { name: 'New appointment' })).toBeInTheDocument();
  await waitFor(() => expect(OAuth2APIClient.put).toHaveBeenCalledTimes(2));
  jest.restoreAllMocks();
});
