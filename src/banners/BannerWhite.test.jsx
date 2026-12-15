import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { MemoryRouter } from 'react-router-dom';
import { useAuth0 } from '@auth0/auth0-react';
import BannerWhite from './BannerWhite';
import BannerWhiteDutchLanguage from './BannerWhiteDutchLanguage';

jest.mock('@auth0/auth0-react', () => ({ useAuth0: jest.fn() }));

beforeEach(() => {
  useAuth0.mockReturnValue({ isAuthenticated: false, isLoading: false });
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

  fireEvent.click(screen.getByRole('button', { name: 'logout' }));
  expect(logout).toHaveBeenCalledWith({ logoutParams: { returnTo: window.location.origin } });
});

test('does not show logout while signed out', () => {
  render(<MemoryRouter><BannerWhite /></MemoryRouter>);

  expect(screen.queryByRole('button', { name: 'logout' })).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Sign In' })).toHaveStyle({ color: '#fff' });
});

test('shows loading and authenticated status text in white', () => {
  useAuth0.mockReturnValue({ isAuthenticated: false, isLoading: true });
  const { rerender } = render(<MemoryRouter><BannerWhite /></MemoryRouter>);

  expect(screen.getByText('Checking login...')).toHaveStyle({ color: '#fff' });

  useAuth0.mockReturnValue({ isAuthenticated: true, isLoading: false, user: { name: 'User' } });
  rerender(<MemoryRouter><BannerWhite /></MemoryRouter>);

  expect(screen.getByText('Logged in: User')).toHaveStyle({ color: '#fff' });
  expect(screen.getByRole('button', { name: 'logout' })).toHaveStyle({ color: '#fff' });
});
