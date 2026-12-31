import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import PageSystemRequests from './PageSystemRequests';

jest.mock('../banners/BannerWhite', () => () => null);
jest.mock('../banners/BannerLight', () => () => null);
jest.mock('../breakingnews/BreakingNews', () => () => null);
jest.mock('../cyclopedia/CyclopediaTicker', () => () => null);
jest.mock('../quicks/CombinedCreateFP', () => () => null);
jest.mock('../Footer', () => () => null);

const originalFetch = global.fetch;
afterEach(() => { global.fetch = originalFetch; });

const search = (start, end) => {
  render(<PageSystemRequests />);
  fireEvent.change(screen.getByLabelText('Date'), { target: { value: '2026-12-31' } });
  fireEvent.change(screen.getByLabelText('Start time'), { target: { value: start } });
  fireEvent.change(screen.getByLabelText('End time'), { target: { value: end } });
  fireEvent.click(screen.getByRole('button', { name: 'Show requests' }));
};

test('requests the selected period and shows the results newest first', async () => {
  const exchange = (timestamp, uri, timeTaken) => ({
    timestamp, timeTaken, request: { uri, method: 'GET' }, response: { status: 200 },
  });
  global.fetch = jest.fn().mockResolvedValue({
    ok: true,
    json: async () => ({ exchanges: [
      exchange('2026-12-31T14:00:00Z', '/api/older', 'PT0.023S'),
      exchange('2026-12-31T15:00:00Z', '/api/newer', 'PT1.5S'),
    ] }),
  });

  search('14', '23');

  expect(await screen.findByText('2 requests')).toBeInTheDocument();
  expect(global.fetch).toHaveBeenCalledWith(expect.stringMatching(
    /\/api\/v1\/admin\/system\/requests\?from=2026-12-31T14&to=2026-12-31T23$/
  ));
  const rows = screen.getAllByRole('row');
  expect(rows[1]).toHaveTextContent('/api/newer');
  expect(rows[1]).toHaveTextContent('1.50 s');
  expect(rows[2]).toHaveTextContent('23 ms');
});

test('blocks an end time before the start time', () => {
  global.fetch = jest.fn();
  search('15', '14');
  expect(screen.getByRole('alert')).toHaveTextContent('End time must not be before start time.');
  expect(global.fetch).not.toHaveBeenCalled();
});

test('reports an API failure', async () => {
  global.fetch = jest.fn().mockResolvedValue({ ok: false, status: 500 });
  search('00', '23');
  expect(await screen.findByRole('alert')).toHaveTextContent('status 500');
});
