import React from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import PageCalendar from './PageCalendar';

jest.mock('../banners/BannerWhite', () => () => null);
jest.mock('../banners/BannerLight', () => () => null);
jest.mock('../gradientlines/GradientLine', () => () => null);
jest.mock('../gradientlines/GradientLineThin', () => () => null);
jest.mock('../breakingnews/BreakingNews', () => () => <div data-testid="breaking-news" />);
jest.mock('../cyclopedia/CyclopediaTicker', () => () => <div data-testid="cyclopedia-ticker" />);
jest.mock('../quicks/CombinedCreateFP', () => ({ className }) => (
  <div className={className} data-testid="quick-create" />
));
jest.mock('../calendar/Calendar', () => () => <div data-testid="calendar" />);

test('shows themed quick-create controls above the calendar', () => {
  render(<PageCalendar />);

  const quickCreate = screen.getByTestId('quick-create');
  expect(quickCreate).toHaveClass('home-quick-adds');
  expect(quickCreate.compareDocumentPosition(screen.getByTestId('calendar')) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
});

test('shows both tickers above the quick-create controls', () => {
  render(<PageCalendar />);

  const news = screen.getByTestId('breaking-news');
  const cyclopedia = screen.getByTestId('cyclopedia-ticker');
  expect(news.compareDocumentPosition(cyclopedia) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  expect(cyclopedia.compareDocumentPosition(screen.getByTestId('quick-create')) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
});
