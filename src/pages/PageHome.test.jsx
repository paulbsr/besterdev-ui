import React from 'react';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import '@testing-library/jest-dom';
import { StrictMode } from 'react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import OAuth2APIClient from '../oauth2/OAuth2APIClient';
import { useIam } from '../iam/IamContext';
import PageHome from './PageHome';

jest.mock('../oauth2/OAuth2APIClient', () => ({ get: jest.fn(), post: jest.fn() }));
jest.mock('../iam/useRecordEditPermission', () => () => true);
jest.mock('../iam/IamContext', () => ({ useIam: jest.fn() }));
jest.mock('../websites/WebSiteAPIProvider', () => ({
  useWebsiteApi: () => ({ websiterootdata: [], loading: false, error: null }),
}));
jest.mock('../howto/HowtoAPIProvider', () => ({ useHowtoApi: () => ({ howtorootdata: [] }) }));
jest.mock('../tasks/TaskSummaryHomepage', () => () => null);
jest.mock('../banners/BannerWhite', () => () => null);
jest.mock('react-github-calendar', () => ({
  GitHubCalendar: ({ blockSize }) => <div data-testid="github-calendar" data-block-size={blockSize} />,
}));
jest.mock('../banners/BannerLight', () => ({ __esModule: true, default: () => null, TechStackIcons: () => null }));
jest.mock('../gradientlines/GradientLine', () => () => null);
jest.mock('../gradientlines/GradientLineThin', () => () => null);
jest.mock('../Footer', () => () => null);
jest.mock('../ToastComponent', () => () => null);
jest.mock('../breakingnews/BreakingNews', () => () => null);
jest.mock('../cyclopedia/CyclopediaTicker', () => () => null);
jest.mock('../quicks/CombinedCreateFP', () => () => null);
jest.mock('../dutchlanguage/DutchLanguage_Ticker', () => () => null);

const mockHomeRequests = (randomRecords = [], feedbackRecords = []) => {
  OAuth2APIClient.get.mockImplementation((url) => Promise.resolve({
    data: url.endsWith('/cyclopedia/alphabet/random') ? randomRecords
      : url.endsWith('/cyclopedia/leadership-feedback') ? feedbackRecords : []
  }));
};

beforeEach(() => {
  OAuth2APIClient.get.mockReset();
  mockHomeRequests();
  OAuth2APIClient.post.mockReset().mockResolvedValue({});
  useIam.mockReturnValue({
    iamUser: {
      approvalStatus: 'APPROVED',
      enabled: true,
      permissions: ['CALENDAR_ACCESS', 'TASKS_ACCESS']
    },
    loading: false,
    error: null
  });
});

test('keeps the homepage in dark mode without a theme switch', async () => {
  const { container } = render(<MemoryRouter><PageHome /></MemoryRouter>);

  expect(await screen.findByRole('heading', { name: 'Welcome to my workspace' })).toBeInTheDocument();
  expect(container.querySelector('.home-route')).toHaveAttribute('data-theme', 'dark');
  expect(screen.queryByRole('button', { name: /switch to .* mode/i })).not.toBeInTheDocument();
});

test('exposes the banner wording as text and treats the illustration as decorative', () => {
  const { container } = render(<MemoryRouter><PageHome /></MemoryRouter>);
  const banner = container.querySelector('.home-hero');

  expect(banner).toHaveTextContent('Curious Creative Autodidactic');
  expect(banner.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
});

test('shows the Calendar card to an approved user with CALENDAR_ACCESS', async () => {
  render(<MemoryRouter><PageHome /></MemoryRouter>);

  expect(await screen.findByRole('heading', { name: 'Calendar' })).toBeInTheDocument();
});

test('shows the Tasks card to an approved user with TASKS_ACCESS', async () => {
  render(<MemoryRouter><PageHome /></MemoryRouter>);

  expect(await screen.findByRole('heading', { name: 'Tasks' })).toBeInTheDocument();
});

test.each([
  ['signed-out', null, false],
  ['unapproved', { approvalStatus: 'PENDING', enabled: false, permissions: ['CALENDAR_ACCESS'] }, false],
  ['without permission', { approvalStatus: 'APPROVED', enabled: true, permissions: [] }, false]
])('omits the Calendar card for a %s user without showing an access message', async (scenario, iamUser, loading) => {
  useIam.mockReturnValue({ iamUser, loading, error: null });
  render(<MemoryRouter><PageHome /></MemoryRouter>);

  expect(await screen.findByRole('heading', { name: 'Welcome to my workspace' })).toBeInTheDocument();
  expect(screen.queryByRole('heading', { name: 'Calendar' })).not.toBeInTheDocument();
  expect(screen.queryByRole('heading', { name: 'Tasks' })).not.toBeInTheDocument();
  expect(screen.queryByText(/permission|access denied|not approved/i)).not.toBeInTheDocument();
});

test('does not send a homepage visit notification while temporarily disabled', async () => {
  render(<StrictMode><MemoryRouter><PageHome /></MemoryRouter></StrictMode>);

  expect(await screen.findByRole('heading', { name: 'Welcome to my workspace' })).toBeInTheDocument();
  expect(OAuth2APIClient.post.mock.calls.some(([url]) => url === '/api/v1/homepage/visit')).toBe(false);
});

test('shows leadership feedback above random-letter records without duplicates', async () => {
  mockHomeRequests([
    { cyclopediaId: 10, cyclopediaName: 'Leadership Feedback', cyclopediaDesc: 'First feedback' },
    { cyclopediaId: 12, cyclopediaName: 'Learning', cyclopediaDesc: 'Random result' }
  ], [
    { cyclopediaId: 10, cyclopediaName: 'Leadership Feedback', cyclopediaDesc: 'First feedback' },
    { cyclopediaId: 11, cyclopediaName: 'Leadership Feedback', cyclopediaDesc: 'Second feedback' }
  ]);
  const Location = () => <div data-testid="location">{useLocation().pathname}</div>;
  render(<MemoryRouter><PageHome /><Location /></MemoryRouter>);

  expect(await screen.findByText('Second feedback')).toBeInTheDocument();
  const card = screen.getByRole('region', { name: 'Cyclopedia' });
  const rows = within(card).getAllByRole('row').map((row) => row.textContent);
  expect(rows).toEqual([
    expect.stringContaining('First feedback'),
    expect.stringContaining('Second feedback'),
    expect.stringContaining('Random result')
  ]);
  expect(screen.getByText('Randomly selected letter "L"')).toBeInTheDocument();
  fireEvent.click(screen.getByText('Second feedback'));
  expect(screen.getByTestId('location')).toHaveTextContent('/cyclopediaedit/11');
  const urls = OAuth2APIClient.get.mock.calls.map(([url]) => url);
  expect(urls).toContain('/api/v1/cyclopedia/leadership-feedback');
  expect(urls).not.toContain('/api/v1/cyclopedia');
  expect(urls).not.toContain('/api/v1/cyclopedia/2402');
  expect(urls).not.toContain('/api/v1/cyclopedia/2403');
  expect(urls).not.toContain('/api/v1/cyclopedia/38052');
});

test('shows random results while feedback loads, then puts feedback first', async () => {
  let resolveFeedback;
  mockHomeRequests([{ cyclopediaId: 12, cyclopediaName: 'Learning', cyclopediaDesc: 'Random result' }]);
  const get = OAuth2APIClient.get.getMockImplementation();
  OAuth2APIClient.get.mockImplementation((url, options) => (
    url.endsWith('/cyclopedia/leadership-feedback')
      ? new Promise((resolve) => { resolveFeedback = resolve; })
      : get(url, options)
  ));

  render(<MemoryRouter><PageHome /></MemoryRouter>);
  expect(await screen.findByText('Random result')).toBeInTheDocument();
  expect(screen.getByText('Loading Leadership Feedback entries...')).toBeInTheDocument();

  await act(async () => resolveFeedback({
    data: [{ cyclopediaId: 10, cyclopediaName: 'Leadership Feedback', cyclopediaDesc: 'Feedback result' }]
  }));
  const rows = within(screen.getByRole('region', { name: 'Cyclopedia' }))
    .getAllByRole('row').map((row) => row.textContent);
  expect(rows).toEqual([
    expect.stringContaining('Feedback result'),
    expect.stringContaining('Random result')
  ]);
});

test('keeps random records visible and reports a leadership feedback error', async () => {
  mockHomeRequests([{ cyclopediaId: 12, cyclopediaName: 'Learning', cyclopediaDesc: 'Random result' }]);
  const get = OAuth2APIClient.get.getMockImplementation();
  OAuth2APIClient.get.mockImplementation((url, options) => (
    url.endsWith('/cyclopedia/leadership-feedback')
      ? Promise.reject(new Error('Request failed'))
      : get(url, options)
  ));
  const log = jest.spyOn(console, 'error').mockImplementation(() => {});

  try {
    render(<MemoryRouter><PageHome /></MemoryRouter>);
    expect(await screen.findByRole('alert')).toHaveTextContent('Unable to load Leadership Feedback entries.');
    expect(await screen.findByText('Random result')).toBeInTheDocument();
  } finally {
    log.mockRestore();
  }
});

test('reports an error when the random-letter request fails', async () => {
  mockHomeRequests([], [
    { cyclopediaId: 10, cyclopediaName: 'Leadership Feedback', cyclopediaDesc: 'Feedback result' }
  ]);
  const get = OAuth2APIClient.get.getMockImplementation();
  OAuth2APIClient.get.mockImplementation((url, options) => (
    url.endsWith('/cyclopedia/alphabet/random')
      ? Promise.reject(new Error('Request failed'))
      : get(url, options)
  ));
  const log = jest.spyOn(console, 'error').mockImplementation(() => {});

  try {
    render(<MemoryRouter><PageHome /></MemoryRouter>);
    expect(await screen.findByRole('alert')).toHaveTextContent('Unable to load Cyclopedia records.');
    expect(await screen.findByText('Feedback result')).toBeInTheDocument();
  } finally {
    log.mockRestore();
  }
});

test('defers contribution calendar width updates and ignores height-only changes', () => {
  OAuth2APIClient.get.mockReturnValue(new Promise(() => {}));
  const originalResizeObserver = window.ResizeObserver;
  let notifyResize;
  let runFrame;
  const disconnect = jest.fn();
  window.ResizeObserver = jest.fn((callback) => {
    notifyResize = callback;
    return { observe: jest.fn(), disconnect };
  });

  const requestFrame = jest.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
    runFrame = callback;
    return 42;
  });
  const cancelFrame = jest.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {});

  try {
    const { container, unmount } = render(<MemoryRouter><PageHome /></MemoryRouter>);
    const section = container.querySelector('.home-github-contributions');
    Object.defineProperty(section, 'clientWidth', { configurable: true, value: 800 });

    act(() => notifyResize());
    expect(requestFrame).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('github-calendar')).toHaveAttribute('data-block-size', '4');
    act(() => runFrame());
    expect(screen.getByTestId('github-calendar')).toHaveAttribute('data-block-size', '12');

    act(() => notifyResize());
    expect(requestFrame).toHaveBeenCalledTimes(1);

    Object.defineProperty(section, 'clientWidth', { configurable: true, value: 400 });
    act(() => notifyResize());
    unmount();
    expect(disconnect).toHaveBeenCalled();
    expect(cancelFrame).toHaveBeenCalledWith(42);
  } finally {
    window.ResizeObserver = originalResizeObserver;
    requestFrame.mockRestore();
    cancelFrame.mockRestore();
  }
});

test('preserves a calendar edit when the contribution year changes', async () => {
  OAuth2APIClient.get.mockImplementation((url) => (
    url === '/api/v1/calendar/events'
      ? Promise.resolve({ data: [{ id: 1, date: '2024-02-16', title: 'Dentist' }] })
      : new Promise(() => {})
  ));
  render(<MemoryRouter><PageHome /></MemoryRouter>);

  fireEvent.click(await screen.findByRole('button', { name: 'Dentist' }));
  fireEvent.change(screen.getByRole('textbox', { name: 'Custom event name' }), { target: { value: 'Updated appointment' } });
  fireEvent.change(screen.getByRole('combobox', { name: 'Contribution year' }), { target: { value: '2025' } });

  expect(screen.getByRole('textbox', { name: 'Custom event name' })).toHaveValue('Updated appointment');
});
