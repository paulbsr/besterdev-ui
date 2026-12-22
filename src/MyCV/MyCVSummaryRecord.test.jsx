import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { toast } from 'react-toastify';
import { requestIamApi } from '../iam/IamApiClient';
import useRecordEditPermission from '../iam/useRecordEditPermission';
import MyCVSummaryRecord from './MyCVSummaryRecord';

jest.mock('@mui/material', () => ({ Tooltip: ({ children }) => <>{children}</> }));
jest.mock('@auth0/auth0-react', () => ({ useAuth0: () => ({ getAccessTokenSilently: mockGetToken }) }));
jest.mock('../iam/IamApiClient', () => ({ requestIamApi: jest.fn() }));
jest.mock('../iam/useRecordEditPermission', () => jest.fn());
jest.mock('react-toastify', () => ({ toast: { success: jest.fn(), error: jest.fn() } }));

const mockGetToken = jest.fn();
const summary = { id: 7, career_summary: 'First paragraph.\n\nSecond paragraph.' };

beforeEach(() => {
  useRecordEditPermission.mockReturnValue(true);
});

afterEach(() => {
  jest.restoreAllMocks();
  jest.clearAllMocks();
});

test('displays the summary paragraphs and only exposes editing with permission', () => {
  useRecordEditPermission.mockReturnValue(false);
  const { rerender } = render(<MyCVSummaryRecord summary={summary} onSaved={jest.fn()} />);
  expect(screen.getByText('First paragraph.')).toBeInTheDocument();
  expect(screen.getByText('Second paragraph.')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Edit professional summary' })).not.toBeInTheDocument();

  useRecordEditPermission.mockReturnValue(true);
  rerender(<MyCVSummaryRecord summary={summary} onSaved={jest.fn()} />);
  fireEvent.click(screen.getByRole('button', { name: 'Edit professional summary' }));
  expect(screen.getByRole('textbox', { name: 'Professional summary' })).toHaveValue(summary.career_summary);
  fireEvent.change(screen.getByRole('textbox', { name: 'Professional summary' }), { target: { value: 'Draft' } });
  fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
  expect(requestIamApi).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Edit professional summary' }));
  expect(screen.getByRole('textbox', { name: 'Professional summary' })).toHaveValue(summary.career_summary);

  useRecordEditPermission.mockReturnValue(false);
  rerender(<MyCVSummaryRecord summary={summary} onSaved={jest.fn()} />);
  expect(screen.queryByRole('textbox', { name: 'Professional summary' })).not.toBeInTheDocument();
});

test('saves the complete summary with paragraph breaks using the visitor token', async () => {
  requestIamApi.mockResolvedValue(null);
  const onSaved = jest.fn();
  render(<MyCVSummaryRecord summary={summary} onSaved={onSaved} />);
  fireEvent.click(screen.getByRole('button', { name: 'Edit professional summary' }));
  fireEvent.change(screen.getByRole('textbox', { name: 'Professional summary' }),
    { target: { value: 'Revised first paragraph.\n\nRevised second paragraph.' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save' }));

  expect(requestIamApi).toHaveBeenCalledWith(mockGetToken, '/api/v1/iam/cv/summary/7', {
    method: 'PUT',
    body: JSON.stringify({ career_summary: 'Revised first paragraph.\n\nRevised second paragraph.' }),
  });
  await waitFor(() => expect(onSaved).toHaveBeenCalledTimes(1));
  expect(toast.success).toHaveBeenCalledWith('Professional summary updated.');
});

test('retains the draft and reports save failures', async () => {
  jest.spyOn(console, 'error').mockImplementation(() => {});
  requestIamApi.mockRejectedValue(new Error('Request failed'));
  const onSaved = jest.fn();
  render(<MyCVSummaryRecord summary={summary} onSaved={onSaved} />);
  fireEvent.click(screen.getByRole('button', { name: 'Edit professional summary' }));
  fireEvent.change(screen.getByRole('textbox', { name: 'Professional summary' }), { target: { value: 'Draft' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save' }));

  await waitFor(() => expect(toast.error).toHaveBeenCalledWith('Unable to update the professional summary.'));
  expect(onSaved).not.toHaveBeenCalled();
  expect(screen.getByRole('textbox', { name: 'Professional summary' })).toHaveValue('Draft');
});
