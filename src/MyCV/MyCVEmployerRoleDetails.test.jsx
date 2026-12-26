import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { toast } from 'react-toastify';
import OAuth2APIClient from '../oauth2/OAuth2APIClient';
import useRecordEditPermission from '../iam/useRecordEditPermission';
import MyCVEmployerRoleDetails from './MyCVEmployerRoleDetails';
import { requestIamApi } from '../iam/IamApiClient';

jest.mock('@mui/material', () => ({ Tooltip: ({ children }) => <>{children}</> }));
jest.mock('@auth0/auth0-react', () => ({ useAuth0: () => ({ getAccessTokenSilently: mockGetToken }) }));
jest.mock('../iam/IamApiClient', () => ({ requestIamApi: jest.fn() }));
jest.mock('react-toastify', () => ({ toast: { success: jest.fn(), error: jest.fn() } }));
jest.mock('../oauth2/OAuth2APIClient', () => ({ delete: jest.fn() }));
jest.mock('../iam/useRecordEditPermission', () => jest.fn(() => true));
jest.mock('./MyCVEmployerRoleDetailsCreate', () => () => <div>Role detail creation form</div>);

const mockGetToken = jest.fn();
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

test('hides role detail numbers while preserving their order and editability', () => {
  const details = [
    { roledetail_id: 1, roledetail_name: '10', roledetail_desc: 'Tenth' },
    { roledetail_id: 2, roledetail_name: '2', roledetail_desc: 'Second' },
    { roledetail_id: 3, roledetail_name: '1', roledetail_desc: 'First' },
  ];
  const employers = [{ employer_id: 1, employer_roles: [{ role_id: 2, role_detail: details }] }];
  const { container } = render(<MyCVEmployerRoleDetails mycvdata2={employers} employer_id2={1} role_idd={2}
    role_desc="Role description" setCheckForRecords={jest.fn()} />);

  const displayedDetails = Array.from(container.querySelectorAll('.mycvhover'))
    .map((element) => element.textContent.trim());
  expect(displayedDetails.slice(1)).toEqual(['First', 'Second', 'Tenth']);
  expect(details.map((detail) => detail.roledetail_name)).toEqual(['10', '2', '1']);
  fireEvent.click(screen.getAllByRole('button', { name: 'Edit role detail' })[0]);
  expect(screen.getByDisplayValue('1')).toBeInTheDocument();
  expect(screen.getByDisplayValue('First')).toBeInTheDocument();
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

test('only allows permitted visitors to edit a description and discards cancelled changes', () => {
  const props = { mycvdata2: data, employer_id2: 1, role_idd: 2, role_desc: 'Role description', setCheckForRecords: jest.fn() };
  useRecordEditPermission.mockReturnValue(false);
  const { rerender } = render(<MyCVEmployerRoleDetails {...props} />);
  expect(screen.queryByRole('button', { name: 'Edit role description' })).not.toBeInTheDocument();

  useRecordEditPermission.mockReturnValue(true);
  rerender(<MyCVEmployerRoleDetails {...props} />);
  expect(screen.getByRole('button', { name: 'Edit role description' }).textContent).toBe('');
  fireEvent.click(screen.getByRole('button', { name: 'Edit role description' }));
  fireEvent.change(screen.getByRole('textbox', { name: 'Role description' }), { target: { value: 'Draft' } });
  fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
  expect(requestIamApi).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Edit role description' }));
  expect(screen.getByRole('textbox', { name: 'Role description' })).toHaveValue('Role description');

  useRecordEditPermission.mockReturnValue(false);
  rerender(<MyCVEmployerRoleDetails {...props} />);
  expect(screen.queryByRole('textbox', { name: 'Role description' })).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Save' })).not.toBeInTheDocument();
});

test('saves the role description using the signed-in user and refreshes the CV', async () => {
  requestIamApi.mockResolvedValue(null);
  const refresh = jest.fn();
  render(<MyCVEmployerRoleDetails mycvdata2={data} employer_id2={1} role_idd={2}
    role_desc="Role description" setCheckForRecords={refresh} />);
  fireEvent.click(screen.getByRole('button', { name: 'Edit role description' }));
  fireEvent.change(screen.getByRole('textbox', { name: 'Role description' }), { target: { value: 'Updated description' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save' }));

  expect(requestIamApi).toHaveBeenCalledWith(mockGetToken, '/api/v1/iam/cv/roles/2/description', {
    method: 'PUT', body: JSON.stringify({ role_desc: 'Updated description' }),
  });
  await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));
  expect(toast.success).toHaveBeenCalledWith('Role description updated.');
  expect(screen.getByRole('button', { name: 'Edit role description' })).toBeInTheDocument();
});

test('resizes the description editor as its content grows and shrinks', () => {
  const originalScrollHeight = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'scrollHeight');
  Object.defineProperty(HTMLTextAreaElement.prototype, 'scrollHeight', {
    configurable: true,
    get() { return this.value.length > 30 ? 240 : this.value === 'x' ? 20 : 120; },
  });

  try {
    render(<MyCVEmployerRoleDetails mycvdata2={data} employer_id2={1} role_idd={2}
      role_desc="Role description" setCheckForRecords={jest.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Edit role description' }));
    const textarea = screen.getByRole('textbox', { name: 'Role description' });
    const initialHeight = parseFloat(textarea.style.height);
    fireEvent.change(textarea, { target: { value: 'A much longer role description that spans more lines.' } });
    expect(parseFloat(textarea.style.height)).toBeGreaterThan(initialHeight);
    fireEvent.change(textarea, { target: { value: 'Short' } });
    expect(parseFloat(textarea.style.height)).toBe(initialHeight);
  } finally {
    if (originalScrollHeight) {
      Object.defineProperty(HTMLTextAreaElement.prototype, 'scrollHeight', originalScrollHeight);
    } else {
      delete HTMLTextAreaElement.prototype.scrollHeight;
    }
  }
});

test('keeps the description draft and reports failed saves', async () => {
  jest.spyOn(console, 'error').mockImplementation(() => {});
  requestIamApi.mockRejectedValue(new Error('Request failed'));
  const refresh = jest.fn();
  render(<MyCVEmployerRoleDetails mycvdata2={data} employer_id2={1} role_idd={2}
    role_desc="Role description" setCheckForRecords={refresh} />);
  fireEvent.click(screen.getByRole('button', { name: 'Edit role description' }));
  fireEvent.change(screen.getByRole('textbox', { name: 'Role description' }), { target: { value: 'Draft' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save' }));
  await waitFor(() => expect(toast.error).toHaveBeenCalledWith('Unable to update the role description.'));
  expect(refresh).not.toHaveBeenCalled();
  expect(screen.getByRole('textbox', { name: 'Role description' })).toHaveValue('Draft');
});
