import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import HowtoStepCreate from './HowtoStepCreate';
import HowtoUrlCreate from './HowtoUrlCreate';
import HowtoCreate from './HowtoCreate';
import HowtoStepRecordCreate from './HowtoStepRecordCreate';
import { ImageUpload } from '../ImageUpload';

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

test.each([
  [HowtoStepCreate, /add a step/i, 'Add step to Guide'],
  [HowtoUrlCreate, /add a resource/i, 'Add resource to Guide'],
])('uses themed icons on create and cancel actions', (Component, toggleName, submitName) => {
  render(<Component howto_name="Guide" />);
  const toggle = screen.getByRole('button', { name: toggleName });
  fireEvent.click(toggle);

  const submit = screen.getByRole('button', { name: submitName });
  const cancel = screen.getByRole('button', { name: 'Cancel' });
  expect(submit).toHaveClass('howto-button-secondary');
  expect(submit.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  expect(cancel.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  fireEvent.click(cancel);
  expect(toggle).toHaveAttribute('aria-expanded', 'false');
});

test('uses the themed button for adding a step record', () => {
  render(<HowtoStepRecordCreate />);
  const button = screen.getByRole('button', { name: 'Add record' });
  expect(button).toHaveClass('howto-button-secondary');
  expect(button.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
});

test('labels the themed step image upload button', () => {
  render(<ImageUpload />);
  const button = screen.getByRole('button', { name: 'Add or replace step image' });
  expect(button).toHaveClass('howto-icon-button');
  expect(button.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
});
