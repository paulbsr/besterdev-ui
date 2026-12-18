import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import PageSwagger from './PageSwagger';

jest.mock('../banners/BannerWhite', () => () => <div data-testid="banner-white" />);
jest.mock('../banners/BannerLight', () => () => <div data-testid="banner-light" />);
jest.mock('../gradientlines/GradientLine', () => () => null);
jest.mock('../gradientlines/GradientLineThin', () => () => null);
jest.mock('../breakingnews/BreakingNews', () => () => <div data-testid="breaking-news" />);
jest.mock('../cyclopedia/CyclopediaTicker', () => () => <div data-testid="cyclopedia-ticker" />);
jest.mock('../quicks/CombinedCreateFP', () => ({ className }) => (
  <div className={className} data-testid="quick-create" />
));
jest.mock('../Footer', () => () => null);
jest.mock('../oauth2/OAuth2APIClient', () => ({
  defaults: { baseURL: 'https://api.example.test' },
}));

test('shows shared page controls and embeds the configured API documentation', () => {
  render(<PageSwagger />);

  expect(screen.getByTestId('banner-white')).toBeInTheDocument();
  expect(screen.getByTestId('banner-light')).toBeInTheDocument();
  const news = screen.getByTestId('breaking-news');
  const ticker = screen.getByTestId('cyclopedia-ticker');
  const quickCreate = screen.getByTestId('quick-create');
  expect(news.compareDocumentPosition(ticker) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  expect(ticker.compareDocumentPosition(quickCreate) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  expect(quickCreate).toHaveClass('home-quick-adds');
  expect(screen.getByRole('heading', { name: 'API documentation' })).toBeInTheDocument();
  expect(screen.getByTitle('Swagger UI')).toHaveAttribute('src', 'https://api.example.test/swagger-ui/index.html');
  expect(screen.getByRole('link', { name: 'Open Swagger in a new tab' }))
    .toHaveAttribute('href', 'https://api.example.test/swagger-ui/index.html');
});

test('resizes only for valid messages from the embedded API and can shrink again', () => {
  render(<PageSwagger />);
  const frame = screen.getByTitle('Swagger UI');
  const postMessage = jest.spyOn(frame.contentWindow, 'postMessage').mockImplementation(() => {});
  fireEvent.load(frame);
  expect(postMessage).toHaveBeenCalledWith(
    { type: 'bester-swagger-resize-request' }, 'https://api.example.test'
  );

  const send = (origin, source, height) => fireEvent(window, new MessageEvent('message', {
    origin, source, data: { type: 'bester-swagger-height', height },
  }));
  send('https://untrusted.example', frame.contentWindow, 3000);
  send('https://api.example.test', window, 3000);
  send('https://api.example.test', frame.contentWindow, Infinity);
  send('https://api.example.test', frame.contentWindow, 0);
  send('https://api.example.test', frame.contentWindow, -1);
  fireEvent(window, new MessageEvent('message', {
    origin: 'https://api.example.test',
    source: frame.contentWindow,
    data: { type: 'other-message', height: 3000 },
  }));
  expect(frame.style.height).toBe('');

  send('https://api.example.test', frame.contentWindow, 2300.5);
  expect(frame).toHaveStyle({ height: '2301px' });
  send('https://api.example.test', frame.contentWindow, 720);
  expect(frame).toHaveStyle({ height: '720px' });
  postMessage.mockRestore();
});
