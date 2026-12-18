import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { toast } from 'react-toastify';
import OAuth2APIClient from '../oauth2/OAuth2APIClient';
import useRecordEditPermission from '../iam/useRecordEditPermission';
import MyCVEmployerRoleDetails from './MyCVEmployerRoleDetails';

jest.mock('@mui/material', () => ({ Tooltip: ({ children }) => <>{children}</> }));
jest.mock('react-toastify', () => ({ toast: { success: jest.fn(), error: jest.fn() } }));
jest.mock('../oauth2/OAuth2APIClient', () => ({ delete: jest.fn() }));
jest.mock('../iam/useRecordEditPermission', () => jest.fn(() => true));
jest.mock('./MyCVEmployerRoleDetailsCreate', () => () => <div>Role detail creation form</div>);

const data = [{
  employer_id: 1,
  employer_roles: [{
    role_id: 2,
    role_detail: [{ roledetail_id: 3, roledetail_name: 'Example', roledetail_desc: 'Detail' }],
  }],
}];

function renderDetails() {
  const setCheckForRecords = jest.fn();
  render(
    <MyCVEmployerRoleDetails
      mycvdata2={data}
      employer_id2={1}
      role_idd={2}
      role_desc="Role description"
      setCheckForRecords={setCheckForRecords}
    />
  );
  fireEvent.click(screen.getByRole('button', { name: 'Edit role detail' }));
  return setCheckForRecords;
}

beforeEach(() => {
  useRecordEditPermission.mockReturnValue(true);
});

afterEach(() => {
  jest.restoreAllMocks();
  jest.clearAllMocks();
});

test('only shows the role detail creation control and form with edit permission', () => {
  const props = { mycvdata2: data, employer_id2: 1, role_idd: 2, role_desc: 'Role description', setCheckForRecords: jest.fn() };
  useRecordEditPermission.mockReturnValue(false);
  const { rerender } = render(<MyCVEmployerRoleDetails {...props} />);
  expect(screen.queryByRole('button', { name: 'Insert additional role detail' })).not.toBeInTheDocument();
  expect(screen.queryByText('Insert additional Role Detail')).not.toBeInTheDocument();

  useRecordEditPermission.mockReturnValue(true);
  rerender(<MyCVEmployerRoleDetails {...props} />);
  fireEvent.click(screen.getByRole('button', { name: 'Insert additional role detail' }));
  expect(screen.getByText('Role detail creation form')).toBeInTheDocument();

  useRecordEditPermission.mockReturnValue(false);
  rerender(<MyCVEmployerRoleDetails {...props} />);
  expect(screen.queryByRole('button', { name: 'Insert additional role detail' })).not.toBeInTheDocument();
  expect(screen.queryByText('Role detail creation form')).not.toBeInTheDocument();
});

test('confirms before purging and uses the role detail endpoint', async () => {
  jest.spyOn(window, 'confirm').mockReturnValue(true);
  OAuth2APIClient.delete.mockResolvedValue({});
  const refresh = renderDetails();

  fireEvent.click(screen.getByRole('button', { name: 'Purge role detail' }));

  expect(window.confirm).toHaveBeenCalledTimes(1);
  expect(OAuth2APIClient.delete).toHaveBeenCalledWith('https://besterdev-api-13a0246c9cf2.herokuapp.com/api/v1/role_detail/delete/3');
  await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));
  expect(toast.success).toHaveBeenCalled();
  expect(screen.getByRole('button', { name: 'Edit role detail' })).toBeInTheDocument();
});

test('does not purge when confirmation is cancelled', () => {
  jest.spyOn(window, 'confirm').mockReturnValue(false);
  const refresh = renderDetails();

  fireEvent.click(screen.getByRole('button', { name: 'Purge role detail' }));

  expect(OAuth2APIClient.delete).not.toHaveBeenCalled();
  expect(refresh).not.toHaveBeenCalled();
});

test('reports a failed purge without refreshing or leaving edit mode', async () => {
  jest.spyOn(window, 'confirm').mockReturnValue(true);
  jest.spyOn(console, 'error').mockImplementation(() => {});
  OAuth2APIClient.delete.mockRejectedValue(new Error('Request failed'));
  const refresh = renderDetails();

  fireEvent.click(screen.getByRole('button', { name: 'Purge role detail' }));

  await waitFor(() => expect(toast.error).toHaveBeenCalledWith('Unable to delete this role detail.'));
  expect(refresh).not.toHaveBeenCalled();
  expect(toast.success).not.toHaveBeenCalled();
  expect(screen.getByRole('button', { name: 'Purge role detail' })).toBeInTheDocument();
});
