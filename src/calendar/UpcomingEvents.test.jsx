import React from 'react';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import '@testing-library/jest-dom';
import UpcomingEvents from './UpcomingEvents';
import OAuth2APIClient from '../oauth2/OAuth2APIClient';

jest.mock('../oauth2/OAuth2APIClient', () => ({
  __esModule: true,
  default: { get: jest.fn() },
}));

beforeEach(() => {
  jest.useFakeTimers().setSystemTime(new Date(2024, 1, 15, 12));
});

afterEach(() => {
  jest.clearAllMocks();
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
