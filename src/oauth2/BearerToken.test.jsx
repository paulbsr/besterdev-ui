import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { useAuth0 } from '@auth0/auth0-react';
import axios from 'axios';
import { useIam } from '../iam/IamContext';
import BearerToken from './BearerToken';

jest.mock('@auth0/auth0-react', () => ({ useAuth0: jest.fn() }));
jest.mock('../iam/IamContext', () => ({ useIam: jest.fn() }));
jest.mock('axios', () => ({ get: jest.fn() }));
jest.mock('react-toastify', () => ({ toast: { error: jest.fn(), success: jest.fn() } }));

const approvedUser = (permissions) => ({ approvalStatus: 'APPROVED', enabled: true, permissions });

beforeEach(() => {
  jest.clearAllMocks();
});

test.each([
  ['signed out', false, approvedUser(['RECORDS_EDIT_DELETE']), false, null],
  ['without permission', true, approvedUser([]), false, null],
  ['pending', true, { ...approvedUser(['RECORDS_EDIT_DELETE']), approvalStatus: 'PENDING' }, false, null],
  ['disabled', true, { ...approvedUser(['RECORDS_EDIT_DELETE']), enabled: false }, false, null],
  ['loading', true, approvedUser(['RECORDS_EDIT_DELETE']), true, null],
  ['IAM error', true, approvedUser(['RECORDS_EDIT_DELETE']), false, new Error('Unavailable')],
])('hides the Auth0 token control for %s users', (_scenario, isAuthenticated, iamUser, loading, error) => {
  useAuth0.mockReturnValue({ isAuthenticated });
  useIam.mockReturnValue({ iamUser, loading, error });
  render(<BearerToken />);

  expect(screen.queryByText(/GET Bearer JWT from Auth0/)).not.toBeInTheDocument();
  expect(screen.getByText(/GET Bearer JWT from local Vendor/)).toBeInTheDocument();
  expect(axios.get).not.toHaveBeenCalled();
});

test('allows an authorized user to retrieve an Auth0 token without logging it', async () => {
  useAuth0.mockReturnValue({ isAuthenticated: true });
  useIam.mockReturnValue({ iamUser: approvedUser(['RECORDS_EDIT_DELETE']), loading: false, error: null });
  axios.get.mockResolvedValue({ data: { access_token: 'test-token' } });
  const log = jest.spyOn(console, 'log').mockImplementation(() => {});
  render(<BearerToken />);

  fireEvent.click(screen.getByText(/GET Bearer JWT from Auth0/));
  expect(await screen.findByText('test-token')).toBeInTheDocument();
  expect(axios.get).toHaveBeenCalledWith(
    expect.stringContaining('/api/v1/auth0/token'),
    expect.objectContaining({ signal: expect.any(AbortSignal) })
  );
  expect(log).not.toHaveBeenCalled();
  log.mockRestore();
});

test('clears a token when permission is revoked', async () => {
  useAuth0.mockReturnValue({ isAuthenticated: true });
  useIam.mockReturnValue({ iamUser: approvedUser(['RECORDS_EDIT_DELETE']), loading: false, error: null });
  axios.get.mockResolvedValue({ data: { access_token: 'test-token' } });
  const { rerender } = render(<BearerToken />);

  fireEvent.click(screen.getByText(/GET Bearer JWT from Auth0/));
  expect(await screen.findByText('test-token')).toBeInTheDocument();
  useIam.mockReturnValue({ iamUser: approvedUser([]), loading: false, error: null });
  rerender(<BearerToken />);
  expect(screen.queryByText('test-token')).not.toBeInTheDocument();

  useIam.mockReturnValue({ iamUser: approvedUser(['RECORDS_EDIT_DELETE']), loading: false, error: null });
  rerender(<BearerToken />);
  expect(screen.queryByText('test-token')).not.toBeInTheDocument();
});

test('discards an in-flight Auth0 response if permission is revoked', async () => {
  useAuth0.mockReturnValue({ isAuthenticated: true });
  useIam.mockReturnValue({ iamUser: approvedUser(['RECORDS_EDIT_DELETE']), loading: false, error: null });
  let resolveRequest;
  axios.get.mockReturnValue(new Promise((resolve) => { resolveRequest = resolve; }));
  const { rerender } = render(<BearerToken />);

  fireEvent.click(screen.getByText(/GET Bearer JWT from Auth0/));
  const signal = axios.get.mock.calls[0][1].signal;
  useIam.mockReturnValue({ iamUser: approvedUser([]), loading: false, error: null });
  rerender(<BearerToken />);
  expect(signal.aborted).toBe(true);

  useIam.mockReturnValue({ iamUser: approvedUser(['RECORDS_EDIT_DELETE']), loading: false, error: null });
  rerender(<BearerToken />);
  await act(async () => resolveRequest({ data: { access_token: 'late-token' } }));
  expect(screen.queryByText('late-token')).not.toBeInTheDocument();
});
