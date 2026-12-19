import React from 'react';
import { act, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import DutchLanguageTicker from './DutchLanguage_Ticker';
import OAuth2APIClient from '../oauth2/OAuth2APIClient';
import { setTickerPaused } from '../banners/tickerPlayback';

jest.mock('../oauth2/OAuth2APIClient', () => ({
  __esModule: true,
  default: { post: jest.fn() },
}));

afterEach(() => {
  setTickerPaused(false);
});

test('cleans sentence lists and follows the shared ticker playback state', async () => {
  setTickerPaused(true);
  OAuth2APIClient.post.mockResolvedValue({
    data: { answer: '[1. Eerste zin.\n2) Tweede zin.\n3- Derde zin.]' },
  });
  render(<DutchLanguageTicker />);

  expect(await screen.findByText('Eerste zin')).toBeInTheDocument();
  expect(screen.getByText('Tweede zin')).toBeInTheDocument();
  expect(screen.getByText('Derde zin')).toBeInTheDocument();
  const track = screen.getByRole('region', { name: 'Dutch sentences' });
  expect(track).toHaveStyle({ animationPlayState: 'paused' });

  act(() => setTickerPaused(false));
  expect(track).toHaveStyle({ animationPlayState: 'running' });
  act(() => setTickerPaused(true));
  expect(track).toHaveStyle({ animationPlayState: 'paused' });
});
