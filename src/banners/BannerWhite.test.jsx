import React from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { MemoryRouter } from 'react-router-dom';
import BannerWhite from './BannerWhite';

test('does not display an avatar and keeps the home link', () => {
  render(<MemoryRouter><BannerWhite /></MemoryRouter>);

  expect(screen.queryByRole('img')).not.toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Home' })).toHaveAttribute('href', '/home');
});
