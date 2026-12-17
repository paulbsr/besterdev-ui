import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import CyclopediaEdit from './CyclopediaEdit';
import OAuth2APIClient from '../oauth2/OAuth2APIClient';
import useRecordEditPermission from '../iam/useRecordEditPermission';

jest.mock('../iam/useRecordEditPermission', () => jest.fn(() => true));
jest.mock('../oauth2/OAuth2APIClient', () => ({
  __esModule: true,
  default: { get: jest.fn(), put: jest.fn() },
}));

jest.mock('./CyclopediaImageUpload', () => ({
  CyclopediaImageUpload: () => null,
}));

beforeEach(() => {
  jest.clearAllMocks();
  useRecordEditPermission.mockReturnValue(true);
});

test('shows an entry without an edit control when permission is absent', async () => {
  useRecordEditPermission.mockReturnValue(false);
  OAuth2APIClient.get.mockResolvedValue({ data: { cyclopediaId: 1, cyclopediaName: 'Read only' } });
  render(<CyclopediaEdit cyclopediaId="1" />);
  expect(await screen.findByRole('heading', { name: 'Read only' })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Edit entry' })).not.toBeInTheDocument();
  expect(screen.getByRole('region', { name: 'Add image' })).toBeInTheDocument();
});

test('does not allow image replacement without permission', async () => {
  useRecordEditPermission.mockReturnValue(false);
  OAuth2APIClient.get.mockResolvedValue({
    data: { cyclopediaId: 1, cyclopediaName: 'Has image', cyclopediaImageEntity: { cyclopediaImage: 'aW1hZ2U=' } },
  });
  render(<CyclopediaEdit cyclopediaId="1" />);
  await screen.findByRole('heading', { name: 'Has image' });
  expect(screen.queryByRole('region', { name: 'Add image' })).not.toBeInTheDocument();
});

test('opens the entry image at full size and closes with Escape or the close button', async () => {
  OAuth2APIClient.get.mockResolvedValue({
    data: {
      cyclopediaId: 37352,
      cyclopediaName: 'Example entry',
      cyclopediaImageEntity: { cyclopediaImage: 'aW1hZ2U=' },
    },
  });

  render(<CyclopediaEdit cyclopediaId="37352" />);
  const imageButton = await screen.findByRole('button', { name: 'View image full size' });
  fireEvent.click(imageButton);

  const dialog = screen.getByRole('dialog', { name: 'Full size Cyclopedia image' });
  expect(dialog.querySelector('img')).toHaveAttribute('src', 'data:image/jpeg;base64,aW1hZ2U=');
  fireEvent.keyDown(document.activeElement, { key: 'Escape' });
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

  fireEvent.click(imageButton);
  fireEvent.click(screen.getByRole('button', { name: 'Close full size image' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
});

test('does not show an image viewer for an entry without an image', async () => {
  OAuth2APIClient.get.mockResolvedValue({
    data: { cyclopediaId: 1, cyclopediaName: 'No image' },
  });

  render(<CyclopediaEdit cyclopediaId="1" />);
  await screen.findByRole('heading', { name: 'No image' });
  expect(screen.queryByRole('button', { name: 'View image full size' })).not.toBeInTheDocument();
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});
