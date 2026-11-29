import React from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import '@testing-library/jest-dom';
import UpcomingEvents from './UpcomingEvents';
import OAuth2APIClient from '../oauth2/OAuth2APIClient';

jest.mock('../oauth2/OAuth2APIClient', () => ({
  __esModule: true,
  default: { get: jest.fn(), post: jest.fn(), put: jest.fn(), delete: jest.fn() },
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
  expect(screen.getByRole('button', { name: /Dentist/ })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /Lunch/ })).toBeInTheDocument();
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

test('marks events as past when their end time is reached', async () => {
  jest.setSystemTime(new Date(2024, 1, 15, 11, 59, 59));
  OAuth2APIClient.get.mockResolvedValue({ data: [
    { id: 1, date: '2024-02-15', title: 'Finished', startTime: '10:00:00', endTime: '11:30:00' },
    { id: 2, date: '2024-02-15', title: 'Ending', startTime: '11:00:00', endTime: '12:00:00' },
    { id: 3, date: '2024-02-16', title: 'Tomorrow', startTime: '10:00:00', endTime: '11:30:00' },
    { id: 4, date: '2024-02-15', title: 'No end time', startTime: '10:00:00' },
  ] });
  render(<MemoryRouter><UpcomingEvents /></MemoryRouter>);

  expect(await screen.findByRole('button', { name: /Finished/ })).toHaveClass('is-past');
  expect(screen.getByRole('button', { name: /Ending/ })).not.toHaveClass('is-past');
  expect(screen.getByRole('button', { name: /Tomorrow/ })).not.toHaveClass('is-past');
  expect(screen.getByRole('button', { name: /No end time/ })).not.toHaveClass('is-past');

  act(() => { jest.advanceTimersByTime(1000); });
  expect(screen.getByRole('button', { name: /Ending/ })).toHaveClass('is-past');
});

test('lists events by day with earliest start times first and all-day events last', async () => {
  OAuth2APIClient.get.mockResolvedValue({ data: [
    { id: 1, date: '2024-02-16', title: 'All day' },
    { id: 2, date: '2024-02-16', title: 'Morning', startTime: '09:00:00', endTime: '10:00:00' },
    { id: 3, date: '2024-02-16', title: 'Evening', startTime: '18:30:00' },
  ] });
  render(<MemoryRouter><UpcomingEvents /></MemoryRouter>);

  await screen.findByText('Friday 16 February');
  const titles = screen.getAllByRole('button').map((button) => button.textContent).filter(Boolean);
  expect(titles).toEqual(['09:00–10:00Morning', '18:30Evening', 'All day']);
});

test('edits every field of an event and saves with the form', async () => {
  OAuth2APIClient.get.mockResolvedValue({ data: [
    { id: 1, date: '2024-02-16', title: 'Dentist', startTime: '09:00:00', endTime: '10:00:00', description: 'Old' },
  ] });
  OAuth2APIClient.put.mockResolvedValue({ data: {
    id: 1, date: '2024-02-16', title: 'Dental appointment', startTime: '11:45:00', endTime: '12:00:00', description: 'Bring forms',
  } });
  render(<MemoryRouter><UpcomingEvents /></MemoryRouter>);

  fireEvent.click(await screen.findByRole('button', { name: /Dentist/ }));
  const form = screen.getByRole('form', { name: 'Edit event' });
  expect(screen.getByRole('textbox', { name: 'Custom event name' })).toHaveFocus();
  expect(screen.getByLabelText('From hour')).toHaveValue('09');
  expect(Array.from(screen.getByLabelText('From minutes').options).map((o) => o.value)).toEqual(['00', '15', '30', '45']);
  fireEvent.change(screen.getByRole('textbox', { name: 'Custom event name' }), { target: { value: '  Dental appointment  ' } });
  fireEvent.change(screen.getByLabelText('From hour'), { target: { value: '11' } });
  fireEvent.change(screen.getByLabelText('From minutes'), { target: { value: '45' } });
  fireEvent.change(screen.getByLabelText('To hour'), { target: { value: '12' } });
  fireEvent.change(screen.getByRole('textbox', { name: 'Event description' }), { target: { value: ' Bring forms ' } });
  fireEvent.submit(form);

  expect(await screen.findByRole('button', { name: /Dental appointment/ })).toHaveTextContent('11:45–12:00');
  expect(OAuth2APIClient.put).toHaveBeenCalledWith('/api/v1/calendar/events/1', {
    date: '2024-02-16',
    title: 'Dental appointment',
    startTime: '11:45',
    endTime: '12:00',
    description: 'Bring forms',
  });
});

test('cancels with Escape and rejects an end time before the start time', async () => {
  OAuth2APIClient.get.mockResolvedValue({ data: [{ id: 1, date: '2024-02-16', title: 'Dentist' }] });
  render(<MemoryRouter><UpcomingEvents /></MemoryRouter>);

  fireEvent.click(await screen.findByRole('button', { name: 'Dentist' }));
  fireEvent.change(screen.getByLabelText('From hour'), { target: { value: '10' } });
  fireEvent.change(screen.getByLabelText('To hour'), { target: { value: '09' } });
  fireEvent.submit(screen.getByRole('form', { name: 'Edit event' }));
  expect(screen.getByRole('alert')).toHaveTextContent('end time must be after');
  expect(OAuth2APIClient.put).not.toHaveBeenCalled();

  fireEvent.keyDown(screen.getByRole('textbox', { name: 'Custom event name' }), { key: 'Escape' });
  expect(screen.getByRole('button', { name: 'Dentist' })).toBeInTheDocument();
});

test('deletes an event with the Delete button', async () => {
  OAuth2APIClient.get.mockResolvedValue({ data: [{ id: 1, date: '2024-02-16', title: 'Dentist' }] });
  OAuth2APIClient.delete.mockResolvedValue({});
  render(<MemoryRouter><UpcomingEvents /></MemoryRouter>);

  fireEvent.click(await screen.findByRole('button', { name: 'Dentist' }));
  fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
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
  fireEvent.change(screen.getByRole('textbox', { name: 'Custom event name' }), { target: { value: 'New appointment' } });
  fireEvent.submit(screen.getByRole('form', { name: 'Edit event' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Unable to save this event');
  expect(screen.getByRole('textbox', { name: 'Custom event name' })).toHaveValue('New appointment');
  fireEvent.submit(screen.getByRole('form', { name: 'Edit event' }));
  expect(await screen.findByRole('button', { name: 'New appointment' })).toBeInTheDocument();
  await waitFor(() => expect(OAuth2APIClient.put).toHaveBeenCalledTimes(2));
  jest.restoreAllMocks();
});

test('picks a name from the dropdown and lets Other take a custom value', async () => {
  OAuth2APIClient.get.mockResolvedValue({ data: [{ id: 1, date: '2024-02-16', title: 'Dentist' }] });
  OAuth2APIClient.put.mockResolvedValue({ data: { id: 1, date: '2024-02-16', title: 'Helen' } });
  render(<MemoryRouter><UpcomingEvents /></MemoryRouter>);

  fireEvent.click(await screen.findByRole('button', { name: 'Dentist' }));
  const select = screen.getByRole('combobox', { name: 'Event name' });
  expect(Array.from(select.options).map((option) => option.text)).toEqual(
    ['Select a name', 'Paul', 'Helen', 'Daniel', 'David', 'Other…'],
  );
  expect(select).toHaveValue('__other__');
  expect(screen.getByRole('textbox', { name: 'Custom event name' })).toHaveValue('Dentist');

  fireEvent.change(select, { target: { value: 'Helen' } });
  expect(screen.queryByRole('textbox', { name: 'Custom event name' })).not.toBeInTheDocument();
  fireEvent.submit(screen.getByRole('form', { name: 'Edit event' }));
  expect(await screen.findByRole('button', { name: 'Helen' })).toBeInTheDocument();
  expect(OAuth2APIClient.put).toHaveBeenCalledWith('/api/v1/calendar/events/1', expect.objectContaining({ title: 'Helen' }));
});

test('the + next to a date adds a new event on that day', async () => {
  OAuth2APIClient.get.mockResolvedValue({ data: [{ id: 1, date: '2024-02-16', title: 'Dentist' }] });
  OAuth2APIClient.post.mockResolvedValue({ data: { id: 2, date: '2024-02-16', title: 'Daniel', startTime: '08:30:00' } });
  render(<MemoryRouter><UpcomingEvents /></MemoryRouter>);

  fireEvent.click(await screen.findByRole('button', { name: 'Add event on Friday 16 February' }));
  expect(screen.queryByRole('button', { name: 'Delete' })).not.toBeInTheDocument();
  fireEvent.submit(screen.getByRole('form', { name: 'Add event' }));
  expect(screen.getByRole('alert')).toHaveTextContent('Enter an event name.');

  fireEvent.change(screen.getByRole('combobox', { name: 'Event name' }), { target: { value: 'Daniel' } });
  fireEvent.change(screen.getByLabelText('From hour'), { target: { value: '08' } });
  fireEvent.change(screen.getByLabelText('From minutes'), { target: { value: '30' } });
  fireEvent.submit(screen.getByRole('form', { name: 'Add event' }));

  expect(await screen.findByRole('button', { name: /Daniel/ })).toHaveTextContent('08:30');
  expect(OAuth2APIClient.post).toHaveBeenCalledWith('/api/v1/calendar/events', {
    date: '2024-02-16',
    title: 'Daniel',
    startTime: '08:30',
    endTime: null,
    description: null,
  });
});