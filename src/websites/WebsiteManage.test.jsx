import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import OAuth2APIClient from '../oauth2/OAuth2APIClient';
import { useWebsiteApi } from './WebSiteAPIProvider';
import WebsiteManage from './WebsiteManage';

jest.mock('../oauth2/OAuth2APIClient', () => ({ put: jest.fn(), post: jest.fn() }));
jest.mock('./WebSiteAPIProvider', () => ({ useWebsiteApi: jest.fn() }));
jest.mock('react-toastify', () => ({ toast: { success: jest.fn(), error: jest.fn() } }));

beforeEach(() => {
  jest.clearAllMocks();
  useWebsiteApi.mockReturnValue({
    websiterootdata: [
      { websiteId: 1, websiteName: 'Example', websiteDesc: 'Existing description', websiteUrl: 'https://example.com', websiteCat: 'Tools' },
    ],
    loading: false,
    error: null,
    setRefreshWebsiterootdata: jest.fn(),
  });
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

test('search excludes descriptions and the empty state spans the visible columns', () => {
  render(<WebsiteManage />);

  fireEvent.change(screen.getByRole('searchbox', { name: 'Search resources' }), { target: { value: 'Existing description' } });
  expect(screen.getByText('No resources match your search.')).toHaveAttribute('colspan', '4');
});
