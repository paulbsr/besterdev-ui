import React from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { useAuth0 } from '@auth0/auth0-react';
import PageActuator from './PageActuator';

jest.mock('@auth0/auth0-react', () => ({ useAuth0: jest.fn() }));
jest.mock('../banners/BannerWhite', () => () => null);
jest.mock('../banners/BannerLight', () => () => null);
jest.mock('../breakingnews/BreakingNews', () => () => null);
jest.mock('../cyclopedia/CyclopediaTicker', () => () => null);
jest.mock('../quicks/CombinedCreateFP', () => () => null);
jest.mock('../Footer', () => () => null);

const originalFetch = global.fetch;
const originalAudience = process.env.REACT_APP_AUTH0_SPA_AUDIENCE;
const getAccessTokenSilently = jest.fn();
beforeEach(() => {
  process.env.REACT_APP_AUTH0_SPA_AUDIENCE = 'https://api.bester.ie';
  getAccessTokenSilently.mockReset().mockResolvedValue('user-access-token');
  useAuth0.mockReturnValue({ getAccessTokenSilently });
});
afterEach(() => {
  global.fetch = originalFetch;
  if (originalAudience === undefined) delete process.env.REACT_APP_AUTH0_SPA_AUDIENCE;
  else process.env.REACT_APP_AUTH0_SPA_AUDIENCE = originalAudience;
});

const search = (start, end) => {
  render(<PageActuator />);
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
  expect(getAccessTokenSilently).toHaveBeenCalledWith({
    authorizationParams: { audience: 'https://api.bester.ie' },
  });
  expect(global.fetch).toHaveBeenCalledWith(
    expect.stringMatching(/\/api\/v1\/actuator\/requests\?from=2026-12-31T14&to=2026-12-31T23$/),
    { headers: { Authorization: 'Bearer user-access-token' } }
  );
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

test('reports token failures without requesting history', async () => {
  getAccessTokenSilently.mockRejectedValue(new Error('Sign-in expired'));
  global.fetch = jest.fn();
  search('00', '23');
  expect(await screen.findByRole('alert')).toHaveTextContent('Sign-in expired');
  expect(global.fetch).not.toHaveBeenCalled();
});

test.each([
  ['Health', '/health'],
  ['Memory', '/memory'],
  ['Threads', '/threads'],
  ['Available metrics', '/metrics'],
  ['Request mappings', '/mappings'],
  ['Migration history', '/flyway'],
  ['Thread dump', '/threaddump'],
  ['Recent HTTP exchanges', '/httpexchanges'],
  ['Endpoint discovery', ''],
  ['Show loggers', '/loggers'],
  ['Show caches', '/caches'],
])('loads %s on demand with the user token', async (button, path) => {
  global.fetch = jest.fn().mockResolvedValue({
    ok: true, status: 200, json: async () => ({ example: 'diagnostic result' }),
  });
  render(<PageActuator />);
  expect(global.fetch).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: button }));
  expect(await screen.findByText(/"example": "diagnostic result"/)).toBeInTheDocument();
  expect(global.fetch).toHaveBeenCalledWith(
    expect.stringMatching(new RegExp(`/api/v1/actuator${path}$`)),
    expect.objectContaining({ headers: { Authorization: 'Bearer user-access-token' }, signal: expect.any(AbortSignal) })
  );
});

test('loads a metric with an encoded tag', async () => {
  global.fetch = jest.fn().mockResolvedValue({
    ok: true, status: 200, json: async () => ({ name: 'jvm.memory.used' }),
  });
  render(<PageActuator />);
  fireEvent.change(screen.getByLabelText('Metric name'), { target: { value: 'jvm.memory.used' } });
  fireEvent.change(screen.getByLabelText('Metric tag (optional)'), { target: { value: 'area:heap' } });
  fireEvent.click(screen.getByRole('button', { name: 'Show metric' }));
  expect(await screen.findByText(/"name": "jvm.memory.used"/)).toBeInTheDocument();
  expect(global.fetch).toHaveBeenCalledWith(
    expect.stringMatching(/\/api\/v1\/actuator\/metrics\/jvm\.memory\.used\?tag=area%3Aheap$/),
    expect.objectContaining({ headers: { Authorization: 'Bearer user-access-token' }, signal: expect.any(AbortSignal) })
  );
});

test.each([['DEBUG', 'DEBUG'], ['INHERIT', null]])(
  'updates or resets a logger using %s',
  async (selected, expectedLevel) => {
    global.fetch = jest.fn().mockResolvedValue({ ok: true, status: 204 });
    render(<PageActuator />);
    fireEvent.change(screen.getByLabelText('Logger name'), { target: { value: 'ie.bester' } });
    fireEvent.change(screen.getByLabelText('Logging level'), { target: { value: selected } });
    fireEvent.click(screen.getByRole('button', { name: 'Update logging level' }));
    expect(await screen.findByText('Logging level updated for ie.bester.')).toBeInTheDocument();
    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringMatching(/\/api\/v1\/actuator\/loggers$/),
      expect.objectContaining({
        method: 'PUT',
        body: JSON.stringify({ name: 'ie.bester', level: expectedLevel }),
        headers: { Authorization: 'Bearer user-access-token', 'Content-Type': 'application/json' },
        signal: expect.any(AbortSignal),
      })
    );
  }
);

test('only clears the confirmed cache and encodes the manager', async () => {
  global.fetch = jest.fn().mockResolvedValue({ ok: true, status: 204 });
  render(<PageActuator />);
  fireEvent.change(screen.getByLabelText('Cache name'), { target: { value: 'items & more' } });
  fireEvent.change(screen.getByLabelText('Cache manager (optional)'), { target: { value: 'primary cache' } });
  fireEvent.click(screen.getByRole('button', { name: 'Clear cache' }));
  expect(global.fetch).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText('Cache name'), { target: { value: 'different' } });
  fireEvent.click(screen.getByRole('button', { name: 'Confirm clear cache' }));
  expect(await screen.findByText('Cache items & more cleared.')).toBeInTheDocument();
  expect(global.fetch).toHaveBeenCalledWith(
    expect.stringMatching(/\/api\/v1\/actuator\/caches\/items%20%26%20more\?cacheManager=primary\+cache$/),
    expect.objectContaining({ method: 'DELETE', headers: { Authorization: 'Bearer user-access-token' }, signal: expect.any(AbortSignal) })
  );
});

test('requires confirmation and downloads heap dumps as authenticated binary data', async () => {
  const blob = new Blob(['heap']);
  const originalCreateObjectURL = URL.createObjectURL;
  const originalRevokeObjectURL = URL.revokeObjectURL;
  URL.createObjectURL = jest.fn(() => 'blob:heap');
  URL.revokeObjectURL = jest.fn();
  const click = jest.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
  global.fetch = jest.fn().mockResolvedValue({ ok: true, status: 200, blob: async () => blob });
  try {
    render(<PageActuator />);
    fireEvent.click(screen.getByRole('button', { name: 'Download heap dump' }));
    expect(global.fetch).not.toHaveBeenCalled();
    expect(screen.getByText(/contain sensitive data/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Confirm heap dump download' }));
    expect(await screen.findByText('Heap dump download started.')).toBeInTheDocument();
    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringMatching(/\/api\/v1\/actuator\/heapdump$/),
      expect.objectContaining({ headers: { Authorization: 'Bearer user-access-token' }, signal: expect.any(AbortSignal) })
    );
    expect(URL.createObjectURL).toHaveBeenCalledWith(blob);
    expect(click).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:heap'));
  } finally {
    click.mockRestore();
    URL.createObjectURL = originalCreateObjectURL;
    URL.revokeObjectURL = originalRevokeObjectURL;
  }
});

test('shows diagnostic failures and does not report success', async () => {
  global.fetch = jest.fn().mockResolvedValue({ ok: false, status: 403 });
  render(<PageActuator />);
  fireEvent.click(screen.getByRole('button', { name: 'Memory' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Memory: IAM request failed with status 403');
  expect(screen.queryByText(/Heap dump download started/)).not.toBeInTheDocument();
});

test('cancels a pending diagnostic and ignores its eventual result', async () => {
  let resolveResponse;
  global.fetch = jest.fn().mockImplementation(() => new Promise((resolve) => { resolveResponse = resolve; }));
  render(<PageActuator />);
  fireEvent.click(screen.getByRole('button', { name: 'Memory' }));
  await waitFor(() => expect(global.fetch).toHaveBeenCalledTimes(1));
  const signal = global.fetch.mock.calls[0][1].signal;
  fireEvent.click(screen.getByRole('button', { name: 'Cancel diagnostic request' }));
  expect(signal.aborted).toBe(true);
  expect(screen.getByText('Diagnostic request cancelled.')).toBeInTheDocument();
  await act(async () => resolveResponse({ ok: true, status: 200, json: async () => ({ stale: 'data' }) }));
  expect(screen.queryByText(/"stale"/)).not.toBeInTheDocument();
});
