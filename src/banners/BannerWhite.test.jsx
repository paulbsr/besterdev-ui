import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { MemoryRouter } from 'react-router-dom';
import { useAuth0 } from '@auth0/auth0-react';
import BannerWhite from './BannerWhite';
import BannerWhiteDutchLanguage from './BannerWhiteDutchLanguage';
import useRecordEditPermission from '../iam/useRecordEditPermission';

jest.mock('@auth0/auth0-react', () => ({ useAuth0: jest.fn() }));
jest.mock('../iam/useRecordEditPermission', () => jest.fn());

beforeEach(() => {
  useAuth0.mockReturnValue({ isAuthenticated: false, isLoading: false });
  useRecordEditPermission.mockReturnValue(false);
});

test.each([
  ['white', BannerWhite],
  ['Dutch', BannerWhiteDutchLanguage],
])('places the authorised console control in the %s banner', async (name, Banner) => {
  useRecordEditPermission.mockReturnValue(true);
  const { container } = render(<MemoryRouter><Banner /></MemoryRouter>);
  const button = screen.getByRole('button', { name: 'Show console output' });
  expect(container.querySelector('.banner-white-diagnostics')).toContainElement(button);
  fireEvent.click(button);
  expect(screen.getByRole('region', { name: 'Console Output' })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Close console output' }));
  expect(screen.getByRole('button', { name: 'Show console output' })).toBeInTheDocument();
  await act(async () => {});
});

test('does not display an avatar and keeps the home link', () => {
  render(<MemoryRouter><BannerWhite /></MemoryRouter>);

  expect(screen.queryByRole('img')).not.toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Home' })).toHaveAttribute('href', '/home');
});

test.each([
  ['white', BannerWhite],
  ['Dutch', BannerWhiteDutchLanguage],
])('shows logout in the %s banner when authenticated', (name, Banner) => {
  const logout = jest.fn();
  useAuth0.mockReturnValue({ isAuthenticated: true, isLoading: false, user: { name: 'User' }, logout });
  render(<MemoryRouter><Banner /></MemoryRouter>);

  const logoutButton = screen.getByRole('button', { name: 'logout' });
  expect(logoutButton).toHaveStyle({ fontWeight: name === 'white' ? 400 : 600 });
  fireEvent.click(logoutButton);
  expect(logout).toHaveBeenCalledWith({ logoutParams: { returnTo: window.location.origin } });
});

test('does not show logout while signed out', () => {
  render(<MemoryRouter><BannerWhite /></MemoryRouter>);

  expect(screen.queryByRole('button', { name: 'logout' })).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Sign In' })).toHaveStyle({
    color: '#fff',
    fontWeight: 400
  });
});

test('shows loading and authenticated status text in white', () => {
  useAuth0.mockReturnValue({ isAuthenticated: false, isLoading: true });
  const { rerender } = render(<MemoryRouter><BannerWhite /></MemoryRouter>);

  const checkingLoginText = screen.getByText('Checking login...');
  expect(checkingLoginText).toHaveStyle({ color: '#fff' });
  expect(checkingLoginText.parentElement).toHaveStyle({ fontWeight: 400 });

  useAuth0.mockReturnValue({ isAuthenticated: true, isLoading: false, user: { name: 'User' } });
  rerender(<MemoryRouter><BannerWhite /></MemoryRouter>);

  const loggedInText = screen.getByText('Logged in: User');
  expect(loggedInText).toHaveStyle({ color: '#fff' });
  expect(loggedInText.parentElement).toHaveStyle({ fontWeight: 400 });
  expect(screen.getByRole('button', { name: 'logout' })).toHaveStyle({
    color: '#fff',
    fontWeight: 400
  });
});
