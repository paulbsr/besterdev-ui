import React from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import '@testing-library/jest-dom';
import DHKeyExchange from './DHKeyExchange';
import OAuth2APIClient from '../oauth2/OAuth2APIClient';
import { useWebsiteApi } from '../websites/WebSiteAPIProvider';

jest.mock('../oauth2/OAuth2APIClient', () => ({ get: jest.fn() }));
jest.mock('../websites/WebSiteAPIProvider', () => ({ useWebsiteApi: jest.fn() }));

const apiRoot = 'https://besterdev-api-13a0246c9cf2.herokuapp.com/api/v1';

beforeEach(() => {
  useWebsiteApi.mockReturnValue({
    loading: false,
    error: null,
    websiterootdata: [
      { howtoIdFk: 2852, websiteCat: 'Guides', websiteName: 'Related guide', websiteUrl: 'https://example.com' },
      { howtoIdFk: 1, websiteCat: 'Other', websiteName: 'Unrelated guide', websiteUrl: 'https://example.org' },
    ],
  });
  OAuth2APIClient.get.mockImplementation((url) => {
    if (url === `${apiRoot}/howto/2852`) {
      return Promise.resolve({ data: { howto_steps: [{ step_number: 1 }] } });
    }
    return Promise.resolve({ data: { primeModulus: 'generated-prime' } });
  });
});

afterEach(() => jest.clearAllMocks());

test('preserves filtered resource links and key exchange actions', async () => {
  render(<DHKeyExchange howto_id={2852} />);

  const resources = await screen.findByRole('complementary', { name: 'Related resources' });
  expect(within(resources).getByRole('link', { name: 'Related guide' })).toHaveAttribute('href', 'https://example.com');
  expect(screen.queryByText('Unrelated guide')).not.toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Diffie-Hellman Key Exchange in Practice' })).toBeInTheDocument();
  expect(await screen.findAllByRole('button')).toHaveLength(8);

  fireEvent.click(screen.getByRole('button', { name: 'Produce the parameters P, G and L' }));
  expect(OAuth2APIClient.get).toHaveBeenCalledWith(`${apiRoot}/dh/parameters/generate`);
  expect(await screen.findByText(/generated-prime/)).toBeInTheDocument();
});

test('does not show the resources panel when no links match', async () => {
  render(<DHKeyExchange howto_id={9999} />);

  await screen.findByRole('button', { name: 'Produce the parameters P, G and L' });
  expect(screen.queryByRole('complementary', { name: 'Related resources' })).not.toBeInTheDocument();
});
