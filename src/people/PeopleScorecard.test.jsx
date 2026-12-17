import React from 'react';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import PeopleScorecard from './PeopleScorecard';
import OAuth2APIClient from '../oauth2/OAuth2APIClient';
import { PeopleScorecardUpdateHelp } from './PeopleScorecardUpdateHelp';

jest.mock('../oauth2/OAuth2APIClient', () => ({ get: jest.fn() }));
jest.mock('../iam/useRecordEditPermission', () => () => true);
jest.mock('./PeopleScorecardCreate', () => () => null);
jest.mock('./PeopleScorecardUpdateHelp', () => ({
  PeopleScorecardUpdateHelp: jest.fn()
}));

test('shows and updates the original status fields under the student labels', async () => {
  OAuth2APIClient.get.mockResolvedValue({
    data: [{
      id: 1,
      year: String(new Date().getFullYear()),
      taskName: 'Test task',
      status_conor_lynch: 'WIP',
      status_felipe_mantov: 'PROBLEM',
      status_leo_pinto: 'DONE',
      status_monique_borje: 'START',
      status_shikha_seth: 'N/A',
      status_thiago_cunha: 'DONE',
      comment_conor_lynch: 'Existing comment'
    }]
  });

  render(<PeopleScorecard />);

  const row = (await screen.findByText('Test task')).closest('tr');
  const cells = within(row).getAllByRole('cell');
  const statuses = ['WIP', 'PROBLEM', 'DONE', 'START', 'N/A', 'DONE'];
  statuses.forEach((status, index) => {
    expect(within(cells[index + 1]).getByRole('button', { name: status }))
      .toBeInTheDocument();
    expect(cells[index + 1].querySelector('.people-status-fill'))
      .toHaveAttribute('data-status', status);
  });
  expect(screen.getByText('Student-1')).toBeInTheDocument();

  act(() => userEvent.click(within(cells[1]).getByRole('button', { name: 'WIP' })));
  fireEvent.mouseDown(await screen.findByRole('combobox'));
  fireEvent.click(screen.getByRole('option', { name: 'PROBLEM' }));
  fireEvent.click(screen.getByRole('button', { name: 'Confirm' }));

  expect(PeopleScorecardUpdateHelp).toHaveBeenCalledWith(
    1,
    'Conor',
    { id: 1, comment_conor_lynch: 'Existing comment', status_conor_lynch: 'PROBLEM' },
    expect.any(Function),
    true,
    expect.any(Object)
  );
});
