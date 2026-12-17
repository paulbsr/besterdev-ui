import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { useAuth0 } from '@auth0/auth0-react';
import IamManagementPage from './IamManagementPage';
import { requestIamApi } from '../iam/IamApiClient';

jest.mock('@auth0/auth0-react', () => ({
  useAuth0: jest.fn()
}));
jest.mock('../iam/IamApiClient', () => ({
  requestIamApi: jest.fn()
}));
jest.mock('../banners/BannerLight', () => () => <div />);
jest.mock('../banners/BannerWhite', () => () => <div />);
jest.mock('../gradientlines/GradientLine', () => () => <div />);
jest.mock('../gradientlines/GradientLineThin', () => () => <div />);
jest.mock('../breakingnews/BreakingNews', () => () => <div />);
jest.mock('../cyclopedia/CyclopediaTicker', () => () => <div />);
jest.mock('../quicks/CombinedCreateFP', () => ({ className }) => (
  <div data-testid="combined-create" className={className} />
));
jest.mock('../ToastComponent', () => () => <div />);

describe('IamManagementPage', () => {
  const getAccessTokenSilently = jest.fn();
  const user = {
    id: 2,
    email: 'new.user@example.com',
    displayName: 'New User',
    approvalStatus: 'PENDING',
    enabled: false,
    permissions: []
  };
  const permissions = [
    { permissionCode: 'CALENDAR_ACCESS', description: 'Calendar access' }
  ];

  beforeEach(() => {
    useAuth0.mockReturnValue({ getAccessTokenSilently });
    requestIamApi
      .mockResolvedValueOnce([user])
      .mockResolvedValueOnce(permissions);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  test('loads users and permissions, then saves approval, enabled state, and assignments', async () => {
    requestIamApi.mockResolvedValueOnce({
      ...user,
      approvalStatus: 'APPROVED',
      enabled: true,
      permissions: ['CALENDAR_ACCESS']
    });

    render(<IamManagementPage />);

    expect(screen.getByTestId('combined-create')).toHaveClass('home-quick-adds');
    expect(await screen.findByText('New User')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Approval status for New User'), {
      target: { value: 'APPROVED' }
    });
    fireEvent.click(screen.getByLabelText('Enabled for New User'));
    fireEvent.click(screen.getByLabelText('CALENDAR_ACCESS for New User'));
    fireEvent.click(screen.getByRole('button', { name: 'Save changes for New User' }));

    await waitFor(() => {
      expect(requestIamApi).toHaveBeenLastCalledWith(
        getAccessTokenSilently,
        '/api/v1/iam/users/2',
        {
          method: 'PUT',
          body: JSON.stringify({
            approvalStatus: 'APPROVED',
            enabled: true,
            permissions: ['CALENDAR_ACCESS']
          })
        }
      );
    });
    expect(await screen.findByRole('status')).toHaveTextContent(
      'Saved changes for New User.'
    );
  });

  test('surfaces management API errors', async () => {
    requestIamApi.mockReset().mockRejectedValue(new Error('Access denied'));
    render(<IamManagementPage />);

    expect(await screen.findByRole('alert')).toHaveTextContent('Access denied');
  });
});
