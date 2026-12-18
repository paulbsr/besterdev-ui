import OAuth2APIClient from './OAuth2APIClient';
import { getAccessToken } from './OAuth2TokenService';
import { subscribe } from '../consolelogs/ConsoleCapture';

jest.mock('./OAuth2TokenService', () => ({ getAccessToken: jest.fn() }));

test('reports successful and failed API requests without changing their results', async () => {
  getAccessToken.mockResolvedValue('private-token');
  const listener = jest.fn();
  const unsubscribe = subscribe(listener);
  const responseAdapter = jest.fn((config) => Promise.resolve({ config, status: 200, data: 'result', headers: {} }));
  const failedAdapter = jest.fn((config) => Promise.reject({ config, response: { status: 403 } }));
  const networkAdapter = jest.fn((config) => Promise.reject({ config, message: 'private network error' }));

  try {
    const response = await OAuth2APIClient.get('/api/v1/tasks/42', { adapter: responseAdapter });
    expect(response.data).toBe('result');
    const failure = OAuth2APIClient.get('/api/v1/tasks/42', { adapter: failedAdapter });
    await expect(failure).rejects.toMatchObject({ response: { status: 403 } });
    await expect(OAuth2APIClient.get('/api/v1/tasks/42', { adapter: networkAdapter })).rejects.toMatchObject({ message: 'private network error' });
    await Promise.resolve();
    expect(listener).toHaveBeenCalledTimes(3);
    expect(listener.mock.calls[0][0]).toMatchObject({ kind: 'api', type: 'log', receivedResponse: true });
    expect(listener.mock.calls[1][0]).toMatchObject({ kind: 'api', type: 'error', receivedResponse: true });
    expect(listener.mock.calls[2][0]).toMatchObject({ kind: 'api', type: 'error', receivedResponse: false });
    expect(JSON.stringify(listener.mock.calls)).not.toMatch(/private-token|private network error|\/42/);
  } finally {
    unsubscribe();
  }
});
