import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import PeopleScorecardCreate from './PeopleScorecardCreate';
import OAuth2APIClient from '../oauth2/OAuth2APIClient';

jest.mock('../oauth2/OAuth2APIClient', () => ({ post: jest.fn() }));

test('shows decorative icons on the scorecard creation controls and can cancel', () => {
  render(<PeopleScorecardCreate />);
  const toggle = screen.getByRole('button', { name: /New task/ });
  fireEvent.click(toggle);

  expect(screen.getByRole('button', { name: 'Add task' }).querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  expect(screen.getByRole('button', { name: 'Cancel' }).querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  expect(toggle).toHaveAttribute('aria-expanded', 'true');
  fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
  expect(toggle).toHaveAttribute('aria-expanded', 'false');
});

test('still submits and closes the scorecard creation form', async () => {
  OAuth2APIClient.post.mockResolvedValue({ status: 200 });
  const setCheckForRecords = jest.fn();
  render(<PeopleScorecardCreate checkForRecords={false} setCheckForRecords={setCheckForRecords} />);
  const toggle = screen.getByRole('button', { name: /New task/ });
  fireEvent.click(toggle);
  fireEvent.change(screen.getByRole('textbox', { name: 'Task name (required)' }), { target: { value: 'New objective' } });
  fireEvent.click(screen.getByRole('button', { name: 'Add task' }));

  await waitFor(() => expect(setCheckForRecords).toHaveBeenCalledWith(true));
  expect(OAuth2APIClient.post).toHaveBeenCalledWith(
    expect.stringContaining('/scorecard_people/create'),
    expect.objectContaining({ taskName: 'New objective' })
  );
  expect(toggle).toHaveAttribute('aria-expanded', 'false');
});
