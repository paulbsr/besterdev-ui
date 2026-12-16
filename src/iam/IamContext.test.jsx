import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { useAuth0 } from '@auth0/auth0-react';
import { IamProvider, useIam } from './IamContext';

jest.mock('@auth0/auth0-react', () => ({
  useAuth0: jest.fn()
}));

const IamState = () => {
  const { iamUser, loading, error } = useIam();

  if (loading) {
    return <div>Loading IAM profile</div>;
  }

  if (error) {
    return <div role="alert">{error.message}</div>;
  }

  return (
    <div>
      {iamUser
        ? `${iamUser.displayName}: ${iamUser.permissions.join(', ')}`
        : 'No IAM profile'}
    </div>
  );
};

const renderIamProvider = () => render(
  <IamProvider>
    <IamState />
  </IamProvider>
);

describe('IamProvider', () => {
  const originalAudience = process.env.REACT_APP_AUTH0_SPA_AUDIENCE;
  const originalApiBaseUrl = process.env.REACT_APP_API_BASE_URL;
  const originalFetch = global.fetch;

  beforeEach(() => {
    process.env.REACT_APP_AUTH0_SPA_AUDIENCE = 'https://api.bester.ie';
    process.env.REACT_APP_API_BASE_URL = 'http://localhost:8000';
    useAuth0.mockReturnValue({
      getAccessTokenSilently: jest.fn().mockResolvedValue('spa-access-token'),
      isAuthenticated: true,
      isLoading: false
    });
  });

  afterEach(() => {
    if (originalAudience === undefined) {
      delete process.env.REACT_APP_AUTH0_SPA_AUDIENCE;
    } else {
      process.env.REACT_APP_AUTH0_SPA_AUDIENCE = originalAudience;
    }

    if (originalApiBaseUrl === undefined) {
      delete process.env.REACT_APP_API_BASE_URL;
    } else {
      process.env.REACT_APP_API_BASE_URL = originalApiBaseUrl;
    }

    global.fetch = originalFetch;
    jest.clearAllMocks();
  });

  test('loads the IAM profile using an SPA access token and configured audience', async () => {
    const profile = {
      id: 8,
      displayName: 'Test User',
      approvalStatus: 'APPROVED',
      enabled: true,
      permissions: ['CALENDAR_ACCESS']
    };
    const getAccessTokenSilently = jest.fn().mockResolvedValue('spa-access-token');
    useAuth0.mockReturnValue({
      getAccessTokenSilently,
      isAuthenticated: true,
      isLoading: false
    });
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: jest.fn().mockResolvedValue(profile)
    });

    renderIamProvider();

    expect(await screen.findByText('Test User: CALENDAR_ACCESS')).toBeInTheDocument();
    expect(getAccessTokenSilently).toHaveBeenCalledWith({
      authorizationParams: { audience: 'https://api.bester.ie' }
    });
    expect(global.fetch).toHaveBeenCalledWith(
      'http://localhost:8000/api/v1/iam/me',
      { headers: { Authorization: 'Bearer spa-access-token' } }
    );
  });

  test('does not request the IAM profile while signed out', () => {
    useAuth0.mockReturnValue({
      getAccessTokenSilently: jest.fn(),
      isAuthenticated: false,
      isLoading: false
    });
    global.fetch = jest.fn();

    renderIamProvider();

    expect(screen.getByText('No IAM profile')).toBeInTheDocument();
    expect(global.fetch).not.toHaveBeenCalled();
  });

  test('exposes IAM request errors to consumers', async () => {
    useAuth0.mockReturnValue({
      getAccessTokenSilently: jest.fn().mockRejectedValue(new Error('Token request failed')),
      isAuthenticated: true,
      isLoading: false
    });

    renderIamProvider();

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Token request failed');
    });
  });
});
