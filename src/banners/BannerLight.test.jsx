import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import BannerLight, { TechStackIcons } from './BannerLight';
import OAuth2APIClient from '../oauth2/OAuth2APIClient';
import { useIam } from '../iam/IamContext';
import useRecordEditPermission from '../iam/useRecordEditPermission';
import { setTickerPaused } from './tickerPlayback';

jest.mock('../iam/useRecordEditPermission', () => jest.fn());
jest.mock('../oauth2/OAuth2APIClient', () => ({
  __esModule: true,
  default: { get: jest.fn() },
}));
jest.mock('../breakingnews/BreakingNewsApiContext', () => ({
  useBreakingNewsApi: () => ({ refreshBreakingNews: jest.fn() }),
}));
jest.mock('../iam/IamContext', () => ({ useIam: jest.fn() }));
jest.mock('react-tooltip', () => ({ Tooltip: () => null }));

beforeEach(() => {
  setTickerPaused(false);
  useRecordEditPermission.mockReturnValue(true);
  OAuth2APIClient.get.mockResolvedValue({ data: [] });
  useIam.mockReturnValue({
    iamUser: {
      approvalStatus: 'APPROVED',
      enabled: true,
      permissions: ['CALENDAR_ACCESS', 'TASKS_ACCESS', 'AUDIO_ACCESS']
    },
    loading: false,
    error: null
  });
});

test('pauses and plays tickers from the top-left arrow with a tooltip', () => {
  render(
    <MemoryRouter>
      <BannerLight showBreakingNewsTopic showInternalLinks={false} showExternalLinks={false} />
    </MemoryRouter>
  );

  const pauseButton = screen.getByRole('button', { name: 'Pause tickers' });
  expect(pauseButton).toHaveAttribute('data-tooltip-content', 'Pause tickers');

  fireEvent.click(pauseButton);

  const playButton = screen.getByRole('button', { name: 'Play tickers' });
  expect(playButton).toHaveAttribute('data-tooltip-content', 'Play tickers');
});

test.each(['click', 'Enter', ' '])('opens an internal icon using %s without edit permission', (action) => {
  useRecordEditPermission.mockReturnValue(false);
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

test('disables external icons in the banner without edit permission', () => {
  useRecordEditPermission.mockReturnValue(false);
  const renderIcons = () => <MemoryRouter><BannerLight showBreakingNewsTopic={false} showInternalLinks={false} /></MemoryRouter>;
  const { rerender } = render(renderIcons());
  const icon = screen.getByRole('link', { name: 'ReactJS' });
  expect(icon).toHaveAttribute('aria-disabled', 'true');
  expect(icon).not.toHaveAttribute('href');
  expect(icon).toHaveAttribute('tabindex', '-1');

  useRecordEditPermission.mockReturnValue(true);
  rerender(renderIcons());
  expect(screen.getByRole('link', { name: 'ReactJS' })).toHaveAttribute('href', 'https://react.dev');
  expect(screen.getByRole('link', { name: 'ReactJS' })).toHaveAttribute('aria-disabled', 'false');
});

test('restricts homepage tech-stack links without edit permission', () => {
  useRecordEditPermission.mockReturnValue(false);
  const { rerender } = render(<TechStackIcons />);
  const icon = screen.getByRole('link', { name: 'ReactJS' });
  expect(icon).toHaveAttribute('aria-disabled', 'true');
  expect(icon).not.toHaveAttribute('href');
  expect(icon).toHaveAttribute('tabindex', '-1');

  useRecordEditPermission.mockReturnValue(true);
  rerender(<TechStackIcons />);
  expect(screen.getByRole('link', { name: 'ReactJS' })).toHaveAttribute('href', 'https://react.dev');
  expect(screen.getByRole('link', { name: 'ReactJS' })).toHaveAttribute('aria-disabled', 'false');
});

test('omits the Firebase link from the tech stack', () => {
  const { container } = render(<TechStackIcons />);
  expect(container.querySelector('a[href*="firebase"]')).not.toBeInTheDocument();
  expect(container.querySelector('a[href="https://manage.auth0.com"]')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Swagger' })).toHaveAttribute('href', '/swagger');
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

test.each([
  ['signed-out', { iamUser: null, loading: false, error: null }],
  ['without AUDIO_ACCESS', {
    iamUser: { approvalStatus: 'APPROVED', enabled: true, permissions: [] },
    loading: false,
    error: null
  }],
  ['unapproved', {
    iamUser: { approvalStatus: 'PENDING', enabled: false, permissions: ['AUDIO_ACCESS'] },
    loading: false,
    error: null
  }],
  ['loading', {
    iamUser: { approvalStatus: 'APPROVED', enabled: true, permissions: ['AUDIO_ACCESS'] },
    loading: true,
    error: null
  }],
  ['IAM error', {
    iamUser: { approvalStatus: 'APPROVED', enabled: true, permissions: ['AUDIO_ACCESS'] },
    loading: false,
    error: new Error('IAM unavailable')
  }]
])('hides Audio Intelligence for %s', (scenario, iamState) => {
  useIam.mockReturnValue(iamState);
  render(
    <MemoryRouter>
      <BannerLight showBreakingNewsTopic={false} showExternalLinks={false} />
    </MemoryRouter>
  );

  expect(screen.queryByRole('button', { name: 'Audio Intelligence' })).not.toBeInTheDocument();
});

test('shows Wireshark navigation only with PCAP_ACCESS', () => {
  const { rerender } = render(<MemoryRouter><BannerLight showBreakingNewsTopic={false} showExternalLinks={false} /></MemoryRouter>);
  expect(screen.queryByRole('button', { name: 'Wireshark' })).not.toBeInTheDocument();
  useIam.mockReturnValue({
    iamUser: { approvalStatus: 'APPROVED', enabled: true, permissions: ['PCAP_ACCESS'] },
    loading: false, error: null,
  });
  rerender(<MemoryRouter><BannerLight showBreakingNewsTopic={false} showExternalLinks={false} /></MemoryRouter>);
  expect(screen.getByRole('button', { name: 'Wireshark' })).toBeInTheDocument();
});

test('opens the networking page from Wireshark navigation', () => {
  useIam.mockReturnValue({
    iamUser: { approvalStatus: 'APPROVED', enabled: true, permissions: ['PCAP_ACCESS'] },
    loading: false, error: null,
  });
  render(
    <MemoryRouter initialEntries={['/home']}>
      <Routes>
        <Route path="/home" element={<BannerLight showBreakingNewsTopic={false} showExternalLinks={false} />} />
        <Route path="/networking" element={<h1>Networking page</h1>} />
      </Routes>
    </MemoryRouter>
  );
  fireEvent.click(screen.getByRole('button', { name: 'Wireshark' }));
  expect(screen.getByRole('heading', { name: 'Networking page' })).toBeInTheDocument();
});

test('does not show the logout icon', () => {
  render(
    <MemoryRouter>
      <BannerLight showBreakingNewsTopic={false} showExternalLinks={false} />
    </MemoryRouter>
  );

  expect(screen.queryByRole('button', { name: /logout/i })).not.toBeInTheDocument();
});

test('shows the Calendar icon to an approved user with CALENDAR_ACCESS', () => {
  render(
    <MemoryRouter>
      <BannerLight showBreakingNewsTopic={false} showExternalLinks={false} />
    </MemoryRouter>
  );

  expect(screen.getByRole('button', { name: 'Calendar' })).toBeInTheDocument();
});

test('shows the Tasks icon to an approved user with TASKS_ACCESS', () => {
  render(
    <MemoryRouter>
      <BannerLight showBreakingNewsTopic={false} showExternalLinks={false} />
    </MemoryRouter>
  );

  expect(screen.getByRole('button', { name: 'Tasks' })).toBeInTheDocument();
});

test('shows IAM Management to an approved user with USER_MANAGEMENT', () => {
  useIam.mockReturnValue({
    iamUser: {
      approvalStatus: 'APPROVED',
      enabled: true,
      permissions: ['USER_MANAGEMENT']
    },
    loading: false,
    error: null
  });

  render(
    <MemoryRouter>
      <BannerLight showBreakingNewsTopic={false} showExternalLinks={false} />
    </MemoryRouter>
  );

  expect(screen.getByRole('button', { name: 'IAM Management' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Actuator' })).toBeInTheDocument();
});

test('omits IAM Management when the user lacks USER_MANAGEMENT', () => {
  render(
    <MemoryRouter>
      <BannerLight showBreakingNewsTopic={false} showExternalLinks={false} />
    </MemoryRouter>
  );

  expect(screen.queryByRole('button', { name: 'IAM Management' })).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Actuator' })).not.toBeInTheDocument();
});

test('navigates to Actuator for a user with USER_MANAGEMENT', () => {
  useIam.mockReturnValue({
    iamUser: { approvalStatus: 'APPROVED', enabled: true, permissions: ['USER_MANAGEMENT'] },
    loading: false,
    error: null,
  });
  render(
    <MemoryRouter initialEntries={['/home']}>
      <Routes>
        <Route path="/home" element={<BannerLight showBreakingNewsTopic={false} showExternalLinks={false} />} />
        <Route path="/actuator" element={<h1>Actuator page</h1>} />
      </Routes>
    </MemoryRouter>
  );
  fireEvent.click(screen.getByRole('button', { name: 'Actuator' }));
  expect(screen.getByRole('heading', { name: 'Actuator page' })).toBeInTheDocument();
});

test.each([
  ['signed-out', null],
  ['without permission', {
    approvalStatus: 'APPROVED',
    enabled: true,
    permissions: []
  }],
  ['pending', {
    approvalStatus: 'PENDING',
    enabled: false,
    permissions: ['CALENDAR_ACCESS']
  }]
])('omits the Calendar icon for a %s user', (scenario, iamUser) => {
  useIam.mockReturnValue({ iamUser, loading: false, error: null });

  render(
    <MemoryRouter>
      <BannerLight showBreakingNewsTopic={false} showExternalLinks={false} />
    </MemoryRouter>
  );

  expect(screen.queryByRole('button', { name: 'Calendar' })).not.toBeInTheDocument();
});

test.each([
  ['signed-out', null],
  ['without permission', {
    approvalStatus: 'APPROVED',
    enabled: true,
    permissions: ['CALENDAR_ACCESS']
  }],
  ['pending', {
    approvalStatus: 'PENDING',
    enabled: false,
    permissions: ['TASKS_ACCESS']
  }]
])('omits the Tasks icon for a %s user', (scenario, iamUser) => {
  useIam.mockReturnValue({ iamUser, loading: false, error: null });

  render(
    <MemoryRouter>
      <BannerLight showBreakingNewsTopic={false} showExternalLinks={false} />
    </MemoryRouter>
  );

  expect(screen.queryByRole('button', { name: 'Tasks' })).not.toBeInTheDocument();
});
