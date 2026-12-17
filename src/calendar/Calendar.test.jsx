import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import Calendar from './Calendar';
import OAuth2APIClient from '../oauth2/OAuth2APIClient';
import useRecordEditPermission from '../iam/useRecordEditPermission';

jest.mock('../iam/useRecordEditPermission', () => jest.fn(() => true));
jest.mock('../oauth2/OAuth2APIClient', () => ({
  __esModule: true,
  default: { get: jest.fn(), post: jest.fn(), put: jest.fn(), delete: jest.fn() },
}));

beforeEach(() => {
  useRecordEditPermission.mockReturnValue(true);
  jest.useFakeTimers().setSystemTime(new Date(2024, 1, 15, 12));
  OAuth2APIClient.get.mockResolvedValue({ data: [] });
});

test('shows events without editing controls when permission is absent', async () => {
  useRecordEditPermission.mockReturnValue(false);
  OAuth2APIClient.get.mockResolvedValue({ data: [{ id: 1, date: '2024-02-10', title: 'Existing' }] });
  render(<Calendar />);
  expect(await screen.findByText('Existing')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Existing' })).not.toBeInTheDocument();
  expect(screen.getAllByRole('button', { name: /Add event on/ }).length).toBeGreaterThan(0);
});

afterEach(() => {
  jest.clearAllMocks();
  jest.restoreAllMocks();
  jest.useRealTimers();
});

test('loads the visible month and saves a new event on Enter', async () => {
  OAuth2APIClient.get.mockResolvedValue({ data: [{ id: 1, date: '2024-02-10', title: 'Existing' }] });
  OAuth2APIClient.post.mockResolvedValue({ data: { id: 2, date: '2024-02-29', title: 'Leap day meeting' } });
  render(<Calendar />);

  expect(await screen.findByRole('button', { name: /10 February 2024, 1 event: Existing/ })).toBeInTheDocument();
  expect(OAuth2APIClient.get).toHaveBeenCalledWith('/api/v1/calendar/events', {
    params: { from: '2024-02-01', to: '2024-02-29' },
  });

  fireEvent.click(screen.getByRole('button', { name: 'Thursday, 29 February 2024, 0 events' }));
  fireEvent.change(screen.getByLabelText('Event name'), { target: { value: '__other__' } });
  fireEvent.change(screen.getByLabelText('Custom event name'), { target: { value: '  Leap day meeting  ' } });
  fireEvent.submit(screen.getByRole('form', { name: /Add event on/ }));

  expect(await screen.findByRole('button', { name: /29 February 2024, 1 event: Leap day meeting/ })).toBeInTheDocument();
  expect(OAuth2APIClient.post).toHaveBeenCalledWith('/api/v1/calendar/events', {
    date: '2024-02-29',
    title: 'Leap day meeting',
    startTime: null,
    endTime: null,
    description: null,
  });
});

test('validates blank names and reports save failures', async () => {
  jest.spyOn(console, 'error').mockImplementation(() => {});
  OAuth2APIClient.post.mockRejectedValue(new Error('fail'));
  render(<Calendar />);
  fireEvent.click(screen.getByRole('button', { name: 'Thursday, 29 February 2024, 0 events' }));

  fireEvent.submit(screen.getByRole('form', { name: /Add event on/ }));
  expect(screen.getByRole('alert')).toHaveTextContent('Enter an event name.');
  expect(OAuth2APIClient.post).not.toHaveBeenCalled();

  fireEvent.change(screen.getByLabelText('Event name'), { target: { value: 'Helen' } });
  fireEvent.submit(screen.getByRole('form', { name: /Add event on/ }));
  await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Unable to save this event'));
  expect(screen.getByLabelText('Event name')).toHaveValue('Helen');
});

test('shows an event description and the + button opens the add form for that day', async () => {
  OAuth2APIClient.get.mockResolvedValue({ data: [
    { id: 1, date: '2024-02-10', title: 'Dentist', startTime: '09:00:00', description: 'Bring forms' },
  ] });
  render(<Calendar />);

  expect(await screen.findByText('Bring forms')).toBeInTheDocument();
  expect(screen.queryByRole('form', { name: /Add event on/ })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Add event on Thursday, 29 February 2024' }));
  expect(screen.getByRole('form', { name: 'Add event on Thursday, 29 February 2024' })).toBeInTheDocument();
});

test('shows an error when events cannot be loaded', async () => {
  jest.spyOn(console, 'error').mockImplementation(() => {});
  OAuth2APIClient.get.mockImplementation((url) => url === '/api/v1/calendar/events'
    ? Promise.reject(new Error('fail'))
    : Promise.resolve({ data: [] }));
  render(<Calendar />);
  expect(await screen.findByRole('alert')).toHaveTextContent('Unable to load calendar events');
});

test('shows active tasks on their target dates without creating calendar events', async () => {
  OAuth2APIClient.get.mockImplementation((url) => Promise.resolve({
    data: url === '/api/v1/tasks' ? [
      { id: 1, taskname: 'Prepare notes', taskowner: 'Alex', taskstatus: 'START', tasktargetdate: '2024-02-10' },
      { id: 2, taskname: 'Implement feature', taskowner: 'Sam', taskstatus: 'WIP', tasktargetdate: [2024, 2, 10] },
      { id: 3, taskname: 'Fix issue', taskowner: 'Pat', taskstatus: 'PROBLEM', tasktargetdate: '2024-03-01T00:00:00' },
      { id: 4, taskname: 'Completed task', taskstatus: 'DONE', tasktargetdate: '2024-02-10' },
      { id: 5, taskname: 'Invalid date', taskstatus: 'START', tasktargetdate: '2024-02-30' },
    ] : [{ id: 1, date: '2024-02-10', title: 'Meeting' }],
  }));
  render(<Calendar />);

  const taskLink = await screen.findByRole('link', { name: /Prepare notes/ });
  expect(taskLink).toHaveAttribute('href', '/taskedit/1');
  expect(taskLink).toHaveClass('calendar-task--start');
  expect(taskLink).toHaveTextContent('Start · Alex');
  const wip = screen.getByRole('link', { name: /Implement feature/ });
  expect(wip).toHaveClass('calendar-task--wip');
  expect(wip).toHaveTextContent('In progress · Sam');
  expect(screen.getByRole('button', { name: /10 February 2024, 1 event: Meeting, 2 tasks: Prepare notes, Implement feature/ })).toBeInTheDocument();
  expect(screen.queryByText('Completed task')).not.toBeInTheDocument();
  expect(screen.getByRole('status')).toHaveTextContent('1 active task has a missing or invalid target date');
  expect(screen.queryByRole('form', { name: 'Edit event' })).not.toBeInTheDocument();
  expect(OAuth2APIClient.post).not.toHaveBeenCalled();

  fireEvent.click(screen.getByRole('button', { name: 'Next month' }));
  const issue = await screen.findByRole('link', { name: /Fix issue/ });
  expect(issue).toHaveClass('calendar-task--problem');
  expect(issue).toHaveTextContent('Issue · Pat');
  expect(screen.getByRole('button', { name: /1 March 2024, 0 events, 1 task: Fix issue/ })).toBeInTheDocument();
  expect(OAuth2APIClient.get).toHaveBeenCalledWith('/api/v1/tasks');
});

test('reports task load errors without hiding calendar events', async () => {
  jest.spyOn(console, 'error').mockImplementation(() => {});
  OAuth2APIClient.get.mockImplementation((url) => url === '/api/v1/tasks'
    ? Promise.reject(new Error('fail'))
    : Promise.resolve({ data: [{ id: 1, date: '2024-02-10', title: 'Meeting' }] }));
  render(<Calendar />);

  expect(await screen.findByRole('alert')).toHaveTextContent('Unable to load tasks for the calendar');
  expect(await screen.findByText('Meeting')).toBeInTheDocument();
});

test('clicking an event opens all fields for editing, saves, deletes and cancels', async () => {
  OAuth2APIClient.get.mockResolvedValue({ data: [
    { id: 1, date: '2024-02-10', title: 'Old', startTime: '09:00:00', description: 'Desc' },
    { id: 2, date: '2024-02-11', title: 'Remove me' },
  ] });
  OAuth2APIClient.put.mockResolvedValue({ data: { id: 1, date: '2024-02-10', title: 'New', startTime: '10:15:00', description: 'Desc' } });
  OAuth2APIClient.delete.mockResolvedValue({});
  render(<Calendar />);

  fireEvent.click(await screen.findByText('Old'));
  const form = screen.getByRole('form', { name: 'Edit event' });
  expect(screen.getByLabelText('From hour')).toHaveValue('09');
  expect(screen.getByLabelText('Event description')).toHaveValue('Desc');
  fireEvent.change(screen.getByLabelText('Custom event name'), { target: { value: ' New ' } });
  fireEvent.change(screen.getByLabelText('From hour'), { target: { value: '10' } });
  fireEvent.change(screen.getByLabelText('From minutes'), { target: { value: '15' } });
  fireEvent.submit(form);
  expect(await screen.findByText('New')).toBeInTheDocument();
  expect(OAuth2APIClient.put).toHaveBeenCalledWith('/api/v1/calendar/events/1', { date: '2024-02-10', title: 'New', startTime: '10:15', endTime: null, description: 'Desc' });

  fireEvent.click(screen.getByText('Remove me'));
  fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
  await waitFor(() => expect(screen.queryByText('Remove me')).not.toBeInTheDocument());
  expect(OAuth2APIClient.delete).toHaveBeenCalledWith('/api/v1/calendar/events/2');

  fireEvent.click(screen.getByText('New'));
  fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
  expect(screen.queryByRole('form', { name: 'Edit event' })).not.toBeInTheDocument();
});