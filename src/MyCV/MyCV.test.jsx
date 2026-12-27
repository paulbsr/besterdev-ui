import React from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import '@testing-library/jest-dom';
import OAuth2APIClient from '../oauth2/OAuth2APIClient';
import MyCV from './MyCV';
import GM from './GM.png';

jest.mock('../oauth2/OAuth2APIClient', () => ({ get: jest.fn() }));
jest.mock('@auth0/auth0-react', () => ({ useAuth0: () => ({}) }));
jest.mock('../iam/useRecordEditPermission', () => () => false);
jest.mock('./MyCVEmployerRoles', () => () => null);

const feedbackEntries = [
  { cyclopediaId: 2402, cyclopediaName: 'Leadership feedback one', cyclopediaDesc: 'First feedback entry' },
  { cyclopediaId: 2403, cyclopediaName: 'Leadership feedback two', cyclopediaDesc: 'Second feedback entry' },
  { cyclopediaId: 38052, cyclopediaName: 'Leadership feedback three', cyclopediaDesc: 'Third feedback entry' },
  { cyclopediaId: 38053, cyclopediaName: 'Leadership feedback four', cyclopediaDesc: 'Fourth feedback entry' },
  { cyclopediaId: 40000, cyclopediaName: 'Other topic', cyclopediaDesc: 'Not leadership feedback' },
];

const mockMyCVRequests = (expertiseEntries) => {
  OAuth2APIClient.get.mockImplementation((url) => {
    return Promise.resolve({
      data: url.endsWith('/expertise')
        ? expertiseEntries || [
          { id: 1, expertise_desc: 'Software Engineering' },
          { id: 2, expertise_desc: 'Example expertise' },
          { id: 3, expertise_desc: 'Third expertise' },
          { id: 4, expertise_desc: 'Fourth expertise' },
          { id: 5, expertise_desc: 'Fifth expertise' },
          { id: 6, expertise_desc: 'Sixth expertise' },
        ]
        : url === '/api/v1/cyclopedia'
          ? feedbackEntries
          : [],
    });
  });
};

test('links to all three academic transcripts in the left education card', async () => {
  mockMyCVRequests();
  render(<MyCV />);

  const education = screen.getByRole('region', { name: 'Life long learning' });
  const links = within(education).getAllByRole('link');
  expect(links.map((link) => link.getAttribute('href'))).toEqual([
    '/conferment-docs/tus-transcript-2025-cyber.pdf',
    '/conferment-docs/tus-transcript-2022-cloud.pdf',
    '/conferment-docs/dcu-transcript-2009.pdf',
  ]);
  expect(links.every((link) => link.getAttribute('target') === '_blank')).toBe(true);
  await screen.findByText('Example expertise');
});

test('opens areas of expertise by default and allows it to be toggled', async () => {
  mockMyCVRequests();
  render(<MyCV />);

  const toggle = screen.getByRole('button', { name: /areas of expertise/i });
  expect(toggle).toHaveAttribute('aria-expanded', 'true');
  expect(await screen.findByText('Example expertise')).toBeInTheDocument();

  fireEvent.click(toggle);
  expect(toggle).toHaveAttribute('aria-expanded', 'false');
  expect(screen.queryByText('Example expertise')).not.toBeInTheDocument();

  fireEvent.click(toggle);
  expect(toggle).toHaveAttribute('aria-expanded', 'true');
  expect(await screen.findByText('Software Engineering')).toBeInTheDocument();
  expect(screen.getByText('Example expertise')).toBeInTheDocument();

  const softwareEngineering = screen.getByRole('button', { name: 'Software Engineering' });
  fireEvent.click(softwareEngineering);
  expect(screen.getByText(
    'Applying engineering practices to design, build, test, and maintain reliable software.'
  )).toBeInTheDocument();
  expect(softwareEngineering).toHaveAttribute('aria-expanded', 'true');

  fireEvent.keyDown(document.activeElement, { key: 'Escape' });
  fireEvent.click(screen.getByRole('button', { name: 'Example expertise' }));
  expect(await screen.findByText('Example expertise', { selector: '.cv-expertise-popover' })).toBeInTheDocument();
  expect(softwareEngineering).toHaveAttribute('aria-expanded', 'false');
});

test.each([
  ['Software Engineering', 'Applying engineering practices to design, build, test, and maintain reliable software.'],
  ['Example expertise', 'Example expertise'],
  ['Third expertise', 'Third expertise'],
  ['Fourth expertise', 'Fourth expertise'],
  ['Fifth expertise', 'Fifth expertise'],
  ['Sixth expertise', 'Sixth expertise'],
])('opens an anchored popover for %s', async (name, detail) => {
  mockMyCVRequests();
  render(<MyCV />);

  const popoverButton = await screen.findByRole('button', { name });
  fireEvent.click(popoverButton);
  expect(popoverButton).toHaveAttribute('aria-expanded', 'true');
  const content = await screen.findByText(detail, { selector: '.cv-expertise-popover' });
  expect(content).toHaveClass('cv-expertise-popover');
  expect(document.getElementById(popoverButton.getAttribute('aria-describedby'))).toContainElement(content);
  fireEvent.keyDown(document.activeElement, { key: 'Escape' });
  expect(popoverButton).toHaveAttribute('aria-expanded', 'false');
});

test('shows Cyclopedia and testimonial feedback entries', async () => {
  mockMyCVRequests();
  render(<MyCV />);

  const toggle = screen.getByRole('button', { name: 'Feedback' });
  expect(toggle).toHaveAttribute('aria-expanded', 'false');
  fireEvent.click(toggle);

  expect(await screen.findByText('First feedback entry')).toBeInTheDocument();
  expect(screen.getByText('Second feedback entry')).toBeInTheDocument();
  expect(screen.getByText('Third feedback entry')).toBeInTheDocument();
  expect(screen.getByText('Fourth feedback entry')).toBeInTheDocument();
  expect(screen.queryByText('Not leadership feedback')).not.toBeInTheDocument();
  expect(screen.getByText(/in appreciation for all you do/i)).toBeInTheDocument();
  expect(screen.getByText(/welcoming environment for all skill levels/i)).toBeInTheDocument();
  const feedbackList = screen.getByRole('list', { name: 'Feedback entries' });
  const feedbackHeadings = within(feedbackList).getAllByRole('heading', { level: 3 })
    .map((heading) => heading.textContent);
  expect(feedbackHeadings).toHaveLength(6);
  expect(feedbackHeadings.slice(0, 2)).toEqual(['Feedback, VP', 'Feedback, VP']);
});

test.each([
  'General Motors (IT Services, Ireland)',
  'General Motors IT Services Ireland (GMISI)',
])('shows the GM logo for %s', async (employerName) => {
  mockMyCVRequests();
  const defaultRequest = OAuth2APIClient.get.getMockImplementation();
  OAuth2APIClient.get.mockImplementation((url) => (
    url.endsWith('/mycv')
      ? Promise.resolve({ data: [
        { employer_id: 1, employer_name: employerName },
        { employer_id: 2, employer_name: 'Other employer' },
      ] })
      : defaultRequest(url)
  ));
  render(<MyCV />);

  const employer = (await screen.findByRole('heading', { name: employerName })).closest('article');
  expect(employer.querySelector('img.cv-employer-logo')).toHaveAttribute('src', GM);
  const otherEmployer = screen.getByRole('heading', { name: 'Other employer' }).closest('article');
  expect(otherEmployer.querySelector('img.cv-employer-logo')).not.toBeInTheDocument();
});
