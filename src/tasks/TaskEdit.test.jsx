import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import '@testing-library/jest-dom';
import { MemoryRouter } from 'react-router-dom';
import OAuth2APIClient from '../oauth2/OAuth2APIClient';
import TaskEdit from './TaskEdit';
import TaskRecordAccordion_forTaskEdit from './TaskRecordAccordion_forTaskEdit';

jest.mock('../oauth2/OAuth2APIClient', () => ({ get: jest.fn(), put: jest.fn() }));

test('displays task details immediately and preserves inline editing', async () => {
  OAuth2APIClient.get.mockResolvedValue({
    data: {
      id: 42,
      taskname: 'Update documentation',
      taskrequirement: 'Describe the feature',
      taskUrl: 'https://example.com',
      tasktargetdate: '2025-10-15',
      taskstatus: 'START',
      tasks: [],
    },
  });
  render(<MemoryRouter><TaskEdit task_id="42" /></MemoryRouter>);

  expect(await screen.findByRole('heading', { name: 'Update documentation' })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Update documentation' })).not.toBeInTheDocument();
  expect(screen.getByText('Describe the feature')).toBeInTheDocument();
  expect(screen.getByText('STATUS')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Edit task' }));
  expect(screen.getByLabelText('Task name')).toHaveValue('Update documentation');
  expect(screen.getByLabelText('Requirement')).toHaveValue('Describe the feature');
  fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
  expect(screen.getByRole('heading', { name: 'Update documentation' })).toBeInTheDocument();

  OAuth2APIClient.put.mockResolvedValue({ status: 202 });
  fireEvent.click(screen.getByRole('button', { name: 'Edit task' }));
  fireEvent.change(screen.getByLabelText('Task name'), { target: { value: 'Updated documentation' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save' }));
  await waitFor(() => expect(OAuth2APIClient.put).toHaveBeenCalledWith(
    expect.stringContaining('/tasks/update/taskdetails/42'),
    expect.objectContaining({
      taskname: 'Updated documentation',
      tasktargetdate: '2025-10-15',
      taskUrl: 'https://example.com',
    })
  ));
});

test('expands the requirement textarea to fit its content', async () => {
  const originalScrollHeight = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'scrollHeight');
  let scrollHeight = 160;
  Object.defineProperty(HTMLTextAreaElement.prototype, 'scrollHeight', {
    configurable: true,
    get: () => scrollHeight,
  });

  try {
    OAuth2APIClient.get.mockResolvedValue({
      data: {
        id: 42,
        taskname: 'Update documentation',
        taskrequirement: 'A long requirement',
        taskUrl: 'https://example.com',
        tasktargetdate: '2025-10-15',
        taskstatus: 'START',
        tasks: [],
      },
    });
    render(<MemoryRouter><TaskEdit task_id="42" /></MemoryRouter>);

    fireEvent.click(await screen.findByRole('button', { name: 'Edit task' }));
    const requirement = screen.getByLabelText('Requirement');
    expect(requirement).toHaveStyle({ height: '160px' });

    scrollHeight = 240;
    fireEvent.change(requirement, { target: { value: 'An even longer requirement' } });
    expect(requirement).toHaveStyle({ height: '240px' });
  } finally {
    if (originalScrollHeight) {
      Object.defineProperty(HTMLTextAreaElement.prototype, 'scrollHeight', originalScrollHeight);
    } else {
      delete HTMLTextAreaElement.prototype.scrollHeight;
    }
  }
});

test.each([
  ['active', 'WIP'],
  ['completed', 'DONE'],
])('displays %s progress records as a list in date order', (label, latestStatus) => {
  const tasks = [
    { childid: 1, childrecord: 'Earlier progress', status: 'START', date: '2025-01-01' },
    { childid: 2, childrecord: 'Latest progress', status: latestStatus, date: '2025-02-01' },
  ];

  render(<TaskRecordAccordion_forTaskEdit parenttask={{ tasks }} taskstatus={latestStatus} />);

  const items = within(screen.getByRole('list')).getAllByRole('listitem');
  expect(items).toHaveLength(2);
  expect(items[0]).toHaveTextContent('Latest progress');
  expect(items[1]).toHaveTextContent('Earlier progress');
});
