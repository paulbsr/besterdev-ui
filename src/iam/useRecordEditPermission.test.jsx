import React from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { useAuth0 } from '@auth0/auth0-react';
import { useIam } from './IamContext';
import useRecordEditPermission from './useRecordEditPermission';

jest.mock('@auth0/auth0-react', () => ({ useAuth0: jest.fn() }));
jest.mock('./IamContext', () => ({ useIam: jest.fn() }));

function PermissionState() {
  return <span>{useRecordEditPermission() ? 'allowed' : 'denied'}</span>;
}

test.each([
  ['anonymous', false, false, null, null, 'denied'],
  ['loading', true, true, null, null, 'denied'],
  ['IAM error', true, false, new Error('Unavailable'), null, 'denied'],
  ['missing permission', true, false, null, [], 'denied'],
  ['assigned permission', true, false, null, ['RECORDS_EDIT_DELETE'], 'allowed'],
])('%s user has the expected edit permission', (_label, isAuthenticated, loading, error, permissions, expected) => {
  useAuth0.mockReturnValue({ isAuthenticated });
  useIam.mockReturnValue({
    loading,
    error,
    iamUser: permissions && { approvalStatus: 'APPROVED', enabled: true, permissions },
  });
  render(<PermissionState />);
  expect(screen.getByText(expected)).toBeInTheDocument();
});

test.each([
  ['PENDING', true],
  ['APPROVED', false],
])('denies access when approval is %s and enabled is %s', (approvalStatus, enabled) => {
  useAuth0.mockReturnValue({ isAuthenticated: true });
  useIam.mockReturnValue({
    loading: false,
    error: null,
    iamUser: { approvalStatus, enabled, permissions: ['RECORDS_EDIT_DELETE'] },
  });
  render(<PermissionState />);
  expect(screen.getByText('denied')).toBeInTheDocument();
});
