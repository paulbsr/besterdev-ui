import React from 'react';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import '@testing-library/jest-dom';
import { StrictMode } from 'react';
import { MemoryRouter } from 'react-router-dom';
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

const featuredRecords = [
  { cyclopediaId: 2402, cyclopediaName: 'Featured One', cyclopediaDesc: 'First description' },
  { cyclopediaId: 2403, cyclopediaName: 'Featured Two', cyclopediaDesc: 'Second description' },
  { cyclopediaId: 38052, cyclopediaName: 'Featured Three', cyclopediaDesc: 'Third description' }
];

const mockHomeRequests = (randomRecords = [], cyclopediaRecords = []) => {
  OAuth2APIClient.get.mockImplementation((url) => {
    const record = featuredRecords.find((item) => url === `/api/v1/cyclopedia/${item.cyclopediaId}`);
    const data = record ||
      (url.endsWith('/cyclopedia/alphabet/random')
        ? randomRecords
        : url === '/api/v1/cyclopedia'
          ? cyclopediaRecords
          : []);
    return Promise.resolve({ data });
  });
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

test('shows featured records first without duplicates and changes their order on the next load', async () => {
  sessionStorage.removeItem('homepage-featured-cyclopedia-order');
  mockHomeRequests([
    { cyclopediaId: 10, cyclopediaName: 'Apple', cyclopediaDesc: 'Random result' },
    featuredRecords[0]
  ]);
  const random = jest.spyOn(Math, 'random').mockReturnValue(0);

  try {
    const { unmount } = render(<StrictMode><MemoryRouter><PageHome /></MemoryRouter></StrictMode>);
    expect(await screen.findByText('Apple:')).toBeInTheDocument();
    const card = screen.getByRole('region', { name: 'Cyclopedia' });
    const firstOrder = within(card).getAllByRole('row').map((row) => row.textContent);
    expect(firstOrder).toHaveLength(4);
    expect(firstOrder.slice(0, 3).every((text) => text.includes('Featured'))).toBe(true);
    expect(firstOrder[3]).toContain('Apple');
    expect(screen.getByText('Featured records followed by randomly selected letter "A"')).toBeInTheDocument();

    unmount();
    render(<StrictMode><MemoryRouter><PageHome /></MemoryRouter></StrictMode>);
    expect(await screen.findByText('Apple:')).toBeInTheDocument();
    const reloadedCard = screen.getByRole('region', { name: 'Cyclopedia' });
    const secondOrder = within(reloadedCard).getAllByRole('row').map((row) => row.textContent);
    expect(secondOrder).toHaveLength(4);
    expect(secondOrder.slice(0, 3)).not.toEqual(firstOrder.slice(0, 3));
    expect(secondOrder.slice(0, 3).sort()).toEqual(firstOrder.slice(0, 3).sort());
    expect(secondOrder[3]).toContain('Apple');
  } finally {
    random.mockRestore();
    sessionStorage.removeItem('homepage-featured-cyclopedia-order');
  }
});

test('shows every Leadership Feedback Cyclopedia entry at the top of the card', async () => {
  mockHomeRequests([], [
    { cyclopediaId: 101, cyclopediaName: 'Leadership Feedback', cyclopediaDesc: 'Feedback one' },
    { cyclopediaId: 102, cyclopediaName: 'Leadership Feedback', cyclopediaDesc: 'Feedback two' },
    { cyclopediaId: 103, cyclopediaName: 'Another entry', cyclopediaDesc: 'Not feedback' }
  ]);
  render(<MemoryRouter><PageHome /></MemoryRouter>);

  expect(await screen.findByText('Feedback one', { exact: false })).toBeInTheDocument();
  const card = await screen.findByRole('region', { name: 'Cyclopedia' });
  const rows = within(card).getAllByRole('row').map((row) => row.textContent);

  expect(rows.slice(0, 2)).toEqual([
    expect.stringContaining('Leadership Feedback:'),
    expect.stringContaining('Leadership Feedback:')
  ]);
  expect(rows[0]).toContain('Feedback one');
  expect(rows[1]).toContain('Feedback two');
  expect(rows.some((text) => text.includes('Another entry'))).toBe(false);
  expect(rows.slice(2).every((text) => text.includes('Featured'))).toBe(true);
});

test('reports a featured-record loading error while retaining random results', async () => {
  mockHomeRequests([{ cyclopediaId: 10, cyclopediaName: 'Apple', cyclopediaDesc: 'Random result' }]);
  const get = OAuth2APIClient.get.getMockImplementation();
  OAuth2APIClient.get.mockImplementation((url, options) => (
    url === '/api/v1/cyclopedia/2402'
      ? Promise.reject(new Error('Request failed'))
      : get(url, options)
  ));
  const log = jest.spyOn(console, 'error').mockImplementation(() => {});

  try {
    render(<MemoryRouter><PageHome /></MemoryRouter>);
    expect(await screen.findByRole('alert')).toHaveTextContent('Unable to load featured Cyclopedia records.');
    expect(screen.getByText('Apple:')).toBeInTheDocument();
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
