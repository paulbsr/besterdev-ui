import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import HowtoStepCreate from './HowtoStepCreate';
import HowtoUrlCreate from './HowtoUrlCreate';
import HowtoCreate from './HowtoCreate';

jest.mock('../oauth2/OAuth2APIClient', () => ({ post: jest.fn() }));

test('shows decorative icons on the Howto creation controls', () => {
  render(<HowtoCreate />);
  const toggle = screen.getByRole('button', { name: /New Howto/ });
  fireEvent.click(toggle);

  expect(screen.getByRole('button', { name: 'Add Howto' }).querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  expect(screen.getByRole('button', { name: 'Cancel' }).querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  expect(toggle).toHaveAttribute('aria-expanded', 'true');
  fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
  expect(toggle).toHaveAttribute('aria-expanded', 'false');
});

test('marks each create panel as expanded only while it is open', () => {
  render(
    <>
      <HowtoStepCreate />
      <HowtoUrlCreate />
    </>
  );
  const step = screen.getByRole('button', { name: /add a step/i });
  const resource = screen.getByRole('button', { name: /add a resource/i });

  expect(step.closest('section')).not.toHaveClass('is-expanded');
  expect(resource.closest('section')).not.toHaveClass('is-expanded');
  fireEvent.click(step);
  expect(step.closest('section')).toHaveClass('is-expanded');
  expect(resource.closest('section')).not.toHaveClass('is-expanded');
  fireEvent.click(resource);
  expect(resource.closest('section')).toHaveClass('is-expanded');
  fireEvent.click(step);
  expect(step.closest('section')).not.toHaveClass('is-expanded');
  expect(resource.closest('section')).toHaveClass('is-expanded');
  fireEvent.click(resource);
  expect(resource.closest('section')).not.toHaveClass('is-expanded');
});
