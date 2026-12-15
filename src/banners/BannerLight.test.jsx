import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import BannerLight from './BannerLight';
import OAuth2APIClient from '../oauth2/OAuth2APIClient';

jest.mock('../oauth2/OAuth2APIClient', () => ({
  __esModule: true,
  default: { get: jest.fn() },
}));
jest.mock('../breakingnews/BreakingNewsApiContext', () => ({
  useBreakingNewsApi: () => ({ refreshBreakingNews: jest.fn() }),
}));
jest.mock('react-tooltip', () => ({ Tooltip: () => null }));

beforeEach(() => {
  OAuth2APIClient.get.mockResolvedValue({ data: [] });
});

test.each(['click', 'Enter', ' '])('opens Audio Intelligence using %s', (action) => {
  render(
    <MemoryRouter initialEntries={['/home']} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <Routes>
        <Route path="/home" element={<BannerLight showBreakingNewsTopic={false} showExternalLinks={false} />} />
        <Route path="/transcription" element={<h1>Audio Intelligence page</h1>} />
      </Routes>
    </MemoryRouter>
  );

  const icon = screen.getByRole('button', { name: 'Audio Intelligence' });
  if (action === 'click') {
    fireEvent.click(icon);
  } else {
    fireEvent.keyDown(icon, { key: action });
  }
  expect(screen.getByRole('heading', { name: 'Audio Intelligence page' })).toBeInTheDocument();
});

test('does not show the logout icon', () => {
  render(
    <MemoryRouter>
      <BannerLight showBreakingNewsTopic={false} showExternalLinks={false} />
    </MemoryRouter>
  );

  expect(screen.queryByRole('button', { name: /logout/i })).not.toBeInTheDocument();
});
