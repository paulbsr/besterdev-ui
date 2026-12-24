import React from 'react';
import { act, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { BrowserRouter } from 'react-router-dom';
import { useAuth0 } from '@auth0/auth0-react';
import { useIam } from './iam/IamContext';
import OAuth2APIClient from './oauth2/OAuth2APIClient';
import App from './index';

jest.mock('react-dom', () => ({ ...jest.requireActual('react-dom'), render: jest.fn() }));
jest.mock('@auth0/auth0-react', () => ({
  useAuth0: jest.fn(),
  Auth0Provider: ({ children }) => children,
}));
jest.mock('./iam/IamContext', () => ({
  IamProvider: ({ children }) => children,
  useIam: jest.fn(),
}));
jest.mock('./oauth2/OAuth2APIClient', () => ({ get: jest.fn() }));
jest.mock('./pages/PageHome', () => () => <div>Home page</div>);
jest.mock('./transcription/AudioIntelligence', () => () => <div>Audio Intelligence page</div>);
jest.mock('./pcap/PcapUpload', () => () => <div>Wireshark page</div>);

beforeEach(() => {
  OAuth2APIClient.get.mockResolvedValue({ data: [] });
  useAuth0.mockReturnValue({ isAuthenticated: false, isLoading: false });
  useIam.mockReturnValue({
    iamUser: { approvalStatus: 'APPROVED', enabled: true, permissions: ['AUDIO_ACCESS'] },
    loading: false,
    error: null,
  });
});

test('redirects the root URL to the home page', async () => {
  const log = jest.spyOn(console, 'log').mockImplementation(() => {});
  window.history.replaceState({}, '', '/');
  render(<BrowserRouter><App /></BrowserRouter>);

  expect(await screen.findByText('Home page')).toBeInTheDocument();
  expect(window.location.pathname).toBe('/home');
  log.mockRestore();
});

test('allows an approved user with AUDIO_ACCESS to open transcription', async () => {
  useAuth0.mockReturnValue({ isAuthenticated: true, isLoading: false });
  window.history.replaceState({}, '', '/transcription');
  await act(async () => { render(<BrowserRouter><App /></BrowserRouter>); });

  expect(screen.getByText('Audio Intelligence page')).toBeInTheDocument();
});

test('denies transcription without AUDIO_ACCESS', async () => {
  useAuth0.mockReturnValue({ isAuthenticated: true, isLoading: false });
  useIam.mockReturnValue({
    iamUser: { approvalStatus: 'APPROVED', enabled: true, permissions: ['CALENDAR_ACCESS'] },
    loading: false,
    error: null,
  });
  window.history.replaceState({}, '', '/transcription');
  await act(async () => { render(<BrowserRouter><App /></BrowserRouter>); });

  expect(screen.getByRole('alert')).toHaveTextContent('You do not have permission to view this page.');
  expect(screen.queryByText('Audio Intelligence page')).not.toBeInTheDocument();
});

test('requests login before opening transcription', async () => {
  const loginWithRedirect = jest.fn();
  useAuth0.mockReturnValue({ isAuthenticated: false, isLoading: false, loginWithRedirect });
  window.history.replaceState({}, '', '/transcription?test=1');
  await act(async () => { render(<BrowserRouter><App /></BrowserRouter>); });

  await waitFor(() => expect(loginWithRedirect).toHaveBeenCalledWith({
    appState: { targetUrl: '/transcription?test=1' },
  }));
  expect(screen.queryByText('Audio Intelligence page')).not.toBeInTheDocument();
});

test.each([
  [['PCAP_ACCESS'], true],
  [['AUDIO_ACCESS'], false],
])('requires PCAP_ACCESS for the Wireshark page', async (permissions, allowed) => {
  useAuth0.mockReturnValue({ isAuthenticated: true, isLoading: false });
  useIam.mockReturnValue({
    iamUser: { approvalStatus: 'APPROVED', enabled: true, permissions },
    loading: false,
    error: null,
  });
  window.history.replaceState({}, '', '/networking');
  await act(async () => { render(<BrowserRouter><App /></BrowserRouter>); });
  if (allowed) {
    expect(screen.getByText('Wireshark page')).toBeInTheDocument();
  } else {
    expect(screen.getByRole('alert')).toHaveTextContent('You do not have permission to view this page.');
    expect(screen.queryByText('Wireshark page')).not.toBeInTheDocument();
  }
});
