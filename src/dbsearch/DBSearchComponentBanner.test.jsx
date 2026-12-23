import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { MemoryRouter } from 'react-router-dom';
import OAuth2APIClient from '../oauth2/OAuth2APIClient';
import DBSearchComponentBanner from './DBSearchComponentBanner';

jest.mock('../oauth2/OAuth2APIClient', () => ({
  get: jest.fn(),
  post: jest.fn(),
}));

beforeEach(() => {
  jest.clearAllMocks();
});

function renderSearch(props = {}) {
  return render(<MemoryRouter><DBSearchComponentBanner {...props} /></MemoryRouter>);
}

test('searches BesterDev and ChatGPT together into separate outputs, then clears', async () => {
  OAuth2APIClient.get.mockResolvedValue({ data: [] });
  OAuth2APIClient.post.mockResolvedValue({ data: { answer: '[A useful answer]' } });
  renderSearch({ includeAI: true });

  expect(screen.queryByRole('radio')).not.toBeInTheDocument();
  expect(screen.getByLabelText('Search query').nextElementSibling).toBe(screen.getByRole('button', { name: 'Search' }));
  fireEvent.change(screen.getByLabelText('Search query'), { target: { value: 'C++ & React' } });
  fireEvent.click(screen.getByRole('button', { name: 'Search' }));

  expect(await screen.findByText(/No record exists/)).toBeInTheDocument();
  expect(await screen.findByText('A useful answer')).toBeInTheDocument();
  expect(OAuth2APIClient.get).toHaveBeenCalledWith(
    expect.stringContaining('keyword=C%2B%2B%20%26%20React'),
    expect.any(Object)
  );
  expect(OAuth2APIClient.post).toHaveBeenCalledWith(
    expect.stringContaining('/api/ask'),
    { question: 'Answer the following in a maximum of three sentences: C++ & React' }
  );

  fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
  expect(screen.getByLabelText('Search query')).toHaveValue('');
  expect(screen.queryByText(/No record exists/)).not.toBeInTheDocument();
  expect(screen.queryByText('A useful answer')).not.toBeInTheDocument();
});
test('displays BesterDev results for a query containing regex characters', async () => {
  OAuth2APIClient.get.mockResolvedValue({
    data: [{ websiteId: 1, websiteName: 'C++ guide', websiteUrl: 'https://example.com', websiteDesc: 'Guide' }],
  });
  OAuth2APIClient.post.mockResolvedValue({ data: { answer: 'A useful answer' } });
  renderSearch({ includeAI: true });

  fireEvent.change(screen.getByLabelText('Search query'), { target: { value: 'C++' } });
  fireEvent.click(screen.getByRole('button', { name: 'Search' }));
  expect(await screen.findByText('C++')).toBeInTheDocument();
});

test('displays web resources returned by name or description with their links', async () => {
  OAuth2APIClient.get.mockResolvedValue({
    data: [
      { websiteId: 1, websiteName: 'The Register', websiteUrl: 'https://www.theregister.com/', websiteDesc: 'Technology news' },
      { websiteId: 2, websiteName: 'Another resource', websiteUrl: 'https://example.com/', websiteDesc: 'A register of resources' },
    ],
  });
  renderSearch();

  fireEvent.change(screen.getByLabelText('Search query'), { target: { value: 'register' } });
  fireEvent.click(screen.getByRole('button', { name: 'Search' }));

  const firstResource = await screen.findByRole('link', { name: /the register/i });
  const secondResource = screen.getByRole('link', { name: 'Another resource' });
  expect(firstResource).toHaveAttribute('href', 'https://www.theregister.com/');
  expect(firstResource).toHaveAttribute('target', '_blank');
  expect(firstResource.parentElement).toHaveTextContent('Technology news');
  expect(secondResource).toHaveAttribute('href', 'https://example.com/');
  expect(secondResource.parentElement).toHaveTextContent('A register of resources');
  expect(screen.queryByText(/No record exists/)).not.toBeInTheDocument();
});

test('links matching step records to their respective Howtos and highlights the phrase', async () => {
  OAuth2APIClient.get.mockResolvedValue({
    data: [
      { steprecord_id: 11, steprecord_parent: 101, step_number: 1, steprecord_number: 2, steprecord: '- Select Bearer Token.', howto_id: 21 },
      { steprecord_id: 12, steprecord_parent: 102, step_number: 4, steprecord_number: 5, steprecord: 'Select Bearer Token. again', howto_id: 22 },
    ],
  });
  renderSearch();

  fireEvent.change(screen.getByLabelText('Search query'), { target: { value: 'Select Bearer Token.' } });
  fireEvent.click(screen.getByRole('button', { name: 'Search' }));

  const first = await screen.findByRole('link', { name: '- Select Bearer Token.' });
  const second = screen.getByRole('link', { name: 'Select Bearer Token. again' });
  expect(first).toHaveAttribute('href', '/howtoedit/21');
  expect(second).toHaveAttribute('href', '/howtoedit/22');
  expect(first.querySelector('mark')).toHaveTextContent('Select Bearer Token.');
  expect(first.parentElement.querySelector('.dbsearch-step-number')).toHaveTextContent('Step Record-1.2');
  expect(second.parentElement.querySelector('.dbsearch-step-number')).toHaveTextContent('Step Record-4.5');
  expect(first.parentElement.querySelector('.dbsearch-step-number').previousElementSibling).toHaveClass('dbsearch-result-icon');
});

test('links each matching Howto step to its parent document', async () => {
  OAuth2APIClient.get.mockResolvedValue({
    data: [
      { step_id: 1, step_number: 4, step_name: 'Configure connection', step_obj: 'Connect', howto_id: 21 },
      { step_id: 2, step_number: 0, step_name: 'Configure account', step_obj: 'Sign in', howto_id: 22 },
      { step_id: 3, step_name: 'Configure orphan', step_obj: 'Review', howto_id: null },
    ],
  });
  renderSearch();
  fireEvent.change(screen.getByLabelText('Search query'), { target: { value: 'Configure' } });
  fireEvent.click(screen.getByRole('button', { name: 'Search' }));

  const first = await screen.findByRole('link', { name: 'Configure connection' });
  expect(first).toHaveAttribute('href', '/howtoedit/21');
  expect(first.querySelector('mark')).toHaveTextContent('Configure');
  const number = first.parentElement.querySelector('.dbsearch-step-number');
  expect(number).toHaveTextContent('Step-4');
  expect(number.previousElementSibling).toHaveClass('dbsearch-result-icon');
  expect(screen.getByRole('link', { name: 'Configure account' })).toHaveAttribute('href', '/howtoedit/22');
  expect(screen.getByRole('link', { name: 'Configure account' }).parentElement.querySelector('.dbsearch-step-number')).toHaveTextContent('Step-0');
  expect(screen.getByText('Howto link unavailable', { exact: false }).closest('.dbsearchhoverbanner'))
    .toHaveTextContent('Configure orphan');
  expect(screen.getByText('Howto link unavailable', { exact: false }).querySelector('.dbsearch-step-number')).not.toBeInTheDocument();
  expect(screen.queryByRole('link', { name: 'Configure orphan' })).not.toBeInTheDocument();
});

test('shows step records without an available Howto link', async () => {
  OAuth2APIClient.get.mockResolvedValue({
    data: [
      { steprecord_id: 11, steprecord_parent: 101, step_number: 4, steprecord_number: 5, steprecord: 'Missing parent', howto_id: null },
      { steprecord_id: 12, steprecord_parent: 102, steprecord: 'Missing legacy field' },
      { steprecord_id: 13, steprecord_parent: 103, steprecord: 'Missing invalid parent', howto_id: 0 },
    ],
  });
  renderSearch();

  fireEvent.change(screen.getByLabelText('Search query'), { target: { value: 'Missing' } });
  fireEvent.click(screen.getByRole('button', { name: 'Search' }));

  const unavailable = await screen.findAllByText('Howto link unavailable', { exact: false });
  expect(unavailable).toHaveLength(3);
  expect(unavailable[0]).toHaveTextContent('Missing parent');
  expect(unavailable[1]).toHaveTextContent('Missing legacy field');
  expect(unavailable[2]).toHaveTextContent('Missing invalid parent');
  expect(screen.queryByRole('link')).not.toBeInTheDocument();
  expect(unavailable[0].querySelector('.dbsearch-step-number')).toHaveTextContent('Step Record-4.5');
  expect(unavailable[1].querySelector('.dbsearch-step-number')).not.toBeInTheDocument();
  expect(unavailable[2].querySelector('.dbsearch-step-number')).not.toBeInTheDocument();
});

test('marks icons in BesterDev search results for theme-accent styling', async () => {
  OAuth2APIClient.get.mockResolvedValue({
    data: [{ id: 1, cyclopediaId: 1, cyclopediaName: 'Orange entry', cyclopediaDesc: 'Description' }],
  });
  const { container } = renderSearch();

  fireEvent.change(screen.getByLabelText('Search query'), { target: { value: 'Orange' } });
  fireEvent.click(screen.getByRole('button', { name: 'Search' }));

  await screen.findByText('Orange');
  expect(container.querySelector('.dbsearch-result-icon')).toBeInTheDocument();
});

test('ignores a pending response after clearing', async () => {
  let resolveSearch;
  OAuth2APIClient.get.mockReturnValue(new Promise((resolve) => { resolveSearch = resolve; }));
  OAuth2APIClient.post.mockResolvedValue({ data: { answer: 'late' } });
  renderSearch({ includeAI: true });
  fireEvent.change(screen.getByLabelText('Search query'), { target: { value: 'test' } });
  fireEvent.click(screen.getByRole('button', { name: 'Search' }));
  fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
  await act(async () => { resolveSearch({ data: [] }); });
  expect(screen.getByRole('button', { name: 'Search' })).toBeEnabled();
  expect(screen.queryByText(/No record exists/)).not.toBeInTheDocument();
  expect(screen.queryByText('late')).not.toBeInTheDocument();
});
test('retains the standalone BesterDev search without ChatGPT', () => {
  renderSearch();
  expect(screen.queryByLabelText('ChatGPT')).not.toBeInTheDocument();
  expect(screen.getByPlaceholderText('Search BesterDev')).toBeInTheDocument();
});

test('shows search and clear icons when enabled', () => {
  renderSearch({ showButtonIcons: true });

  expect(screen.getByRole('button', { name: 'Search' }).querySelector('svg')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Clear' }).querySelector('svg')).toBeInTheDocument();
});

test('places supplied quick actions after the clear button', () => {
  renderSearch({ includeAI: true, actions: <div>Quick actions</div> });
  expect(screen.getByRole('button', { name: 'Clear' }).nextElementSibling)
    .toHaveTextContent('Quick actions');
});
