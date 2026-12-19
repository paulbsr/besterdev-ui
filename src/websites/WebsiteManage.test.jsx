import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import OAuth2APIClient from '../oauth2/OAuth2APIClient';
import { useWebsiteApi } from './WebSiteAPIProvider';
import WebsiteManage from './WebsiteManage';
import useRecordEditPermission from '../iam/useRecordEditPermission';

jest.mock('../iam/useRecordEditPermission', () => jest.fn(() => true));
jest.mock('../oauth2/OAuth2APIClient', () => ({ put: jest.fn(), post: jest.fn() }));
jest.mock('./WebSiteAPIProvider', () => ({ useWebsiteApi: jest.fn() }));
jest.mock('react-toastify', () => ({ toast: { success: jest.fn(), error: jest.fn() } }));

beforeEach(() => {
  jest.clearAllMocks();
  useRecordEditPermission.mockReturnValue(true);
  useWebsiteApi.mockReturnValue({
    websiterootdata: [
      { websiteId: 1, websiteName: 'Example', websiteDesc: 'Existing description', websiteUrl: 'https://example.com', websiteCat: 'Tools' },
    ],
    loading: false,
    error: null,
    setRefreshWebsiterootdata: jest.fn(),
  });
});

test('hides editing without permission while keeping resource creation available', () => {
  useRecordEditPermission.mockReturnValue(false);
  render(<WebsiteManage />);
  expect(screen.queryByRole('button', { name: 'Edit Example' })).not.toBeInTheDocument();
  expect(screen.getByText('Example')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /Add a web resource/i })).toBeInTheDocument();
});

test('shows decorative icons on the resource creation controls', () => {
  render(<WebsiteManage />);
  const toggle = screen.getByRole('button', { name: /New resource/ });
  fireEvent.click(toggle);

  expect(screen.getByRole('button', { name: 'Add resource' }).querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  expect(screen.getByRole('button', { name: 'Cancel' }).querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  expect(toggle).toHaveAttribute('aria-expanded', 'true');
  fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
  expect(toggle).toHaveAttribute('aria-expanded', 'false');
});

test('hides descriptions in the table and edit mode while preserving them on save', async () => {
  OAuth2APIClient.put.mockResolvedValue({});
  render(<WebsiteManage />);

  expect(screen.queryByRole('columnheader', { name: 'Description' })).not.toBeInTheDocument();
  expect(screen.queryByText('Existing description')).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Edit Example' }));
  expect(screen.queryByLabelText('Edit description for Example')).not.toBeInTheDocument();
  fireEvent.change(screen.getByLabelText('Edit name for Example'), { target: { value: 'Updated' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));

  await waitFor(() => expect(OAuth2APIClient.put).toHaveBeenCalledWith(
    expect.stringContaining('/update/1'),
    { websiteName: 'Updated', websiteDesc: 'Existing description', websiteUrl: 'https://example.com', websiteCat: 'Tools' }
  ));
});

test('does not require a description when creating a resource', async () => {
  OAuth2APIClient.post.mockResolvedValue({});
  render(<WebsiteManage />);

  fireEvent.click(screen.getByRole('button', { name: /Add a web resource/i }));
  expect(screen.queryByText(/Description/)).not.toBeInTheDocument();
  fireEvent.change(screen.getByPlaceholderText('What is it?'), { target: { value: 'New resource' } });
  fireEvent.change(screen.getByPlaceholderText('https://'), { target: { value: 'https://example.com' } });
  fireEvent.click(screen.getByRole('button', { name: 'Add resource' }));

  await waitFor(() => expect(OAuth2APIClient.post).toHaveBeenCalledWith(
    expect.stringContaining('/websites/create'),
    { websiteName: 'New resource', websiteDesc: '', websiteUrl: 'https://example.com', websiteCat: '' }
  ));
});

test('offers all distinct resource categories even when the table is filtered', async () => {
  const refresh = jest.fn();
  useWebsiteApi.mockReturnValue({
    websiterootdata: [
      { websiteId: 1, websiteName: 'First', websiteUrl: 'https://first.example', websiteCat: 'Tools' },
      { websiteId: 2, websiteName: 'Second', websiteUrl: 'https://second.example', websiteCat: 'Books' },
      { websiteId: 3, websiteName: 'Third', websiteUrl: 'https://third.example', websiteCat: 'Tools' },
      { websiteId: 4, websiteName: 'Fourth', websiteUrl: 'https://fourth.example', websiteCat: null },
    ],
    loading: false,
    error: null,
    setRefreshWebsiterootdata: refresh,
  });
  OAuth2APIClient.post.mockResolvedValue({});
  render(<WebsiteManage />);

  fireEvent.change(screen.getByRole('searchbox', { name: 'Search resources' }), { target: { value: 'First' } });
  fireEvent.click(screen.getByRole('button', { name: /Add a web resource/i }));
  const category = screen.getByRole('combobox', { name: 'Category' });
  expect(Array.from(category.options, (option) => option.textContent)).toEqual([
    'No category', 'Books', 'Tools', 'Add a new category...',
  ]);
  fireEvent.change(category, { target: { value: 'existing:Books' } });
  fireEvent.change(screen.getByPlaceholderText('What is it?'), { target: { value: 'New resource' } });
  fireEvent.change(screen.getByPlaceholderText('https://'), { target: { value: 'https://example.com' } });
  fireEvent.click(screen.getByRole('button', { name: 'Add resource' }));

  await waitFor(() => expect(OAuth2APIClient.post).toHaveBeenCalledWith(
    expect.stringContaining('/websites/create'),
    expect.objectContaining({ websiteCat: 'Books' })
  ));
  await waitFor(() => expect(refresh).toHaveBeenCalled());
});

test('creates a resource with a nonblank new category', async () => {
  OAuth2APIClient.post.mockResolvedValue({});
  render(<WebsiteManage />);

  fireEvent.click(screen.getByRole('button', { name: /Add a web resource/i }));
  fireEvent.change(screen.getByRole('combobox', { name: 'Category' }), { target: { value: 'new' } });
  const newCategory = screen.getByRole('textbox', { name: 'New category' });
  fireEvent.change(screen.getByPlaceholderText('What is it?'), { target: { value: 'New resource' } });
  fireEvent.change(screen.getByPlaceholderText('https://'), { target: { value: 'https://example.com' } });
  fireEvent.change(newCategory, { target: { value: '   ' } });
  fireEvent.click(screen.getByRole('button', { name: 'Add resource' }));
  expect(OAuth2APIClient.post).not.toHaveBeenCalled();

  fireEvent.change(newCategory, { target: { value: '  Learning  ' } });
  fireEvent.click(screen.getByRole('button', { name: 'Add resource' }));
  await waitFor(() => expect(OAuth2APIClient.post).toHaveBeenCalledWith(
    expect.stringContaining('/websites/create'),
    expect.objectContaining({ websiteCat: 'Learning' })
  ));
});

test('search excludes descriptions and the empty state spans the visible columns', () => {
  render(<WebsiteManage />);

  fireEvent.change(screen.getByRole('searchbox', { name: 'Search resources' }), { target: { value: 'Existing description' } });
  expect(screen.getByText('No resources match your search.')).toHaveAttribute('colspan', '4');
});
