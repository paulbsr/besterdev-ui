import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { useAuth0 } from '@auth0/auth0-react';
import { useIam } from '../iam/IamContext';
import OAuth2APIClient from '../oauth2/OAuth2APIClient';
import HowtoStepAccordion from './HowtoStepAccordion';

jest.mock('@auth0/auth0-react', () => ({ useAuth0: jest.fn() }));
jest.mock('../iam/IamContext', () => ({ useIam: jest.fn() }));
jest.mock('../oauth2/OAuth2APIClient', () => ({ get: jest.fn(), post: jest.fn() }));
jest.mock('../ImageUpload', () => ({ ImageUpload: () => <button>Upload image</button> }));

const activeUser = (permissions) => ({ approvalStatus: 'APPROVED', enabled: true, permissions });

beforeEach(() => {
  OAuth2APIClient.get.mockResolvedValue({
    data: {
      howto_name: 'Example guide',
      howto_steps: [{
        step_id: 1,
        step_number: 1,
        step_name: 'First step',
        step_records: [{ steprecord_id: 2, steprecord_number: 1, steprecord: 'Existing detail' }],
      }],
    },
  });
});

test.each([
  ['signed out', { isAuthenticated: false }, { iamUser: activeUser(['RECORDS_EDIT_DELETE']), loading: false, error: null }, false],
  ['auth loading', { isAuthenticated: true, isLoading: true }, { iamUser: activeUser(['RECORDS_EDIT_DELETE']), loading: true, error: null }, false],
  ['IAM loading', { isAuthenticated: true }, { iamUser: activeUser(['RECORDS_EDIT_DELETE']), loading: true, error: null }, false],
  ['IAM error', { isAuthenticated: true }, { iamUser: activeUser(['RECORDS_EDIT_DELETE']), loading: false, error: new Error('Unavailable') }, false],
  ['without privilege', { isAuthenticated: true }, { iamUser: activeUser(['ADD_EDIT']), loading: false, error: null }, false],
  ['not approved', { isAuthenticated: true }, { iamUser: { ...activeUser(['RECORDS_EDIT_DELETE']), approvalStatus: 'PENDING' }, loading: false, error: null }, false],
  ['disabled', { isAuthenticated: true }, { iamUser: { ...activeUser(['RECORDS_EDIT_DELETE']), enabled: false }, loading: false, error: null }, false],
  ['with privilege', { isAuthenticated: true }, { iamUser: activeUser(['RECORDS_EDIT_DELETE']), loading: false, error: null }, true],
])('controls all creation actions for %s', async (_scenario, auth, iam, allowed) => {
  useAuth0.mockReturnValue(auth);
  useIam.mockReturnValue(iam);
  render(<HowtoStepAccordion howto_ids="1" />);

  fireEvent.click(await screen.findByRole('button', { name: /First step/ }));
  expect(screen.getByText('Existing detail')).toBeInTheDocument();
  expect(Boolean(screen.queryByRole('button', { name: /Add a step Break/ }))).toBe(allowed);
  expect(Boolean(screen.queryByRole('button', { name: /Add a resource Keep/ }))).toBe(allowed);
  expect(Boolean(screen.queryByRole('button', { name: 'Add a step record' }))).toBe(allowed);
  expect(Boolean(screen.queryByRole('button', { name: 'Upload image' }))).toBe(allowed);
});

test('closes an open record form when RECORDS_EDIT_DELETE is revoked', async () => {
  useAuth0.mockReturnValue({ isAuthenticated: true });
  useIam.mockReturnValue({ iamUser: activeUser(['RECORDS_EDIT_DELETE']), loading: false, error: null });
  const { rerender } = render(<HowtoStepAccordion howto_ids="1" />);

  fireEvent.click(await screen.findByRole('button', { name: /First step/ }));
  fireEvent.click(screen.getByRole('button', { name: 'Add a step record' }));
  expect(screen.getByRole('button', { name: 'Add' })).toBeInTheDocument();

  useIam.mockReturnValue({ iamUser: activeUser([]), loading: false, error: null });
  rerender(<HowtoStepAccordion howto_ids="1" />);
  expect(screen.queryByRole('button', { name: 'Add' })).not.toBeInTheDocument();
  expect(screen.getByText('Existing detail')).toBeInTheDocument();
});

test('allows an authorized user to create a step record', async () => {
  useAuth0.mockReturnValue({ isAuthenticated: true });
  useIam.mockReturnValue({ iamUser: activeUser(['RECORDS_EDIT_DELETE']), loading: false, error: null });
  OAuth2APIClient.post.mockResolvedValue({});
  render(<HowtoStepAccordion howto_ids="1" />);

  fireEvent.click(await screen.findByRole('button', { name: /First step/ }));
  fireEvent.click(screen.getByRole('button', { name: 'Add a step record' }));
  fireEvent.change(screen.getByRole('spinbutton', { name: 'Number' }), { target: { value: '2' } });
  fireEvent.change(screen.getByRole('textbox', { name: 'Record Details' }), { target: { value: 'New detail' } });
  fireEvent.click(screen.getByRole('button', { name: 'Add' }));

  await waitFor(() => expect(OAuth2APIClient.post).toHaveBeenCalledWith(
    expect.stringContaining('/howtosteprecord/create'),
    expect.objectContaining({ step_id_fk: 1, steprecord_number: '2', steprecord: 'New detail' })
  ));
});

test('uses the themed tooltip for step edit, save and cancel controls', async () => {
  useAuth0.mockReturnValue({ isAuthenticated: true });
  useIam.mockReturnValue({ iamUser: activeUser(['RECORDS_EDIT_DELETE']), loading: false, error: null });
  render(<HowtoStepAccordion howto_ids="1" />);

  fireEvent.click(await screen.findByRole('button', { name: /First step/ }));
  const edit = screen.getByRole('button', { name: 'Edit step 1' });
  expect(edit).toHaveAttribute('data-tooltip-id');
  expect(edit).toHaveAttribute('data-tooltip-content', 'Edit Step-1');
  const tooltipId = edit.getAttribute('data-tooltip-id');
  fireEvent.click(edit);
  const save = screen.getByRole('button', { name: 'Save step changes' });
  const cancel = screen.getByRole('button', { name: 'Cancel step editing' });
  expect(save).toHaveAttribute('data-tooltip-id', tooltipId);
  expect(save).toHaveAttribute('data-tooltip-content', 'Save changes');
  expect(cancel).toHaveAttribute('data-tooltip-id', tooltipId);
  expect(cancel).toHaveAttribute('data-tooltip-content', 'Cancel editing');
  fireEvent.click(cancel);
  expect(screen.getByRole('button', { name: 'Edit step 1' })).toBeInTheDocument();
});
