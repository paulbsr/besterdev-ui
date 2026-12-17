import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { MemoryRouter, Route, Routes, useParams } from 'react-router-dom';
import { useCyclopediaApi } from './CyclopediaAPIProvider';
import CyclopediaManage from './CyclopediaManage';
import useRecordEditPermission from '../iam/useRecordEditPermission';

jest.mock('../iam/useRecordEditPermission', () => jest.fn(() => true));
jest.mock('./CyclopediaAPIProvider', () => ({ useCyclopediaApi: jest.fn() }));
jest.mock('./CyclopediaCreate', () => () => null);

beforeEach(() => {
  useRecordEditPermission.mockReturnValue(true);
});

test('announces when entries are loading', () => {
  useCyclopediaApi.mockReturnValue({ loading: true, error: null, reload: jest.fn() });
  render(<MemoryRouter><CyclopediaManage /></MemoryRouter>);
  expect(screen.getByRole('status')).toHaveTextContent('Loading entries...');
});

test('hides editing without permission but keeps entry links available', () => {
  useRecordEditPermission.mockReturnValue(false);
  useCyclopediaApi.mockReturnValue({
    cyclopediaData: [{ cyclopediaId: 123, cyclopediaName: 'First entry', cyclopediaDesc: 'Description' }],
    loading: false, error: null, reload: jest.fn(),
  });
  render(<MemoryRouter><CyclopediaManage /></MemoryRouter>);
  expect(screen.queryByRole('button', { name: 'Edit First entry' })).not.toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'First entry' })).toBeInTheDocument();
  expect(screen.getByRole('table')).toHaveClass('cyclopedia-table-read-only');
});

test('highlights literal case-insensitive matches in names, descriptions and matching references', () => {
  useRecordEditPermission.mockReturnValue(false);
  useCyclopediaApi.mockReturnValue({
    cyclopediaData: [
      { cyclopediaId: 1, cyclopediaName: 'C++ guide', cyclopediaDesc: 'Learn c++ and C++.', cyclopediaRef: '' },
      { cyclopediaId: 2, cyclopediaName: 'Reference only', cyclopediaDesc: 'More information', cyclopediaRef: 'https://example.com/C++' },
      { cyclopediaId: 3, cyclopediaName: 'Other', cyclopediaDesc: 'C plus plus' },
    ],
    loading: false, error: null, reload: jest.fn(),
  });
  const { container } = render(<MemoryRouter><CyclopediaManage /></MemoryRouter>);
  const search = screen.getByRole('searchbox', { name: 'Search entries' });
  fireEvent.change(search, { target: { value: 'c++' } });

  expect(Array.from(container.querySelectorAll('mark'), (mark) => mark.textContent))
    .toEqual(['C++', 'c++', 'C++', 'C++']);
  expect(screen.queryByRole('link', { name: 'Other' })).not.toBeInTheDocument();
  expect(screen.getByText(/Reference:/)).toHaveTextContent('https://example.com/C++');

  fireEvent.change(search, { target: { value: '' } });
  expect(container.querySelectorAll('mark')).toHaveLength(0);
  expect(screen.queryByText(/Reference:/)).not.toBeInTheDocument();
});

test('links each entry name to its edit page while preserving inline editing', () => {
  useCyclopediaApi.mockReturnValue({
    cyclopediaData: [
      { cyclopediaId: 123, cyclopediaName: 'First entry', cyclopediaDesc: 'First description' },
      { cyclopediaId: 456, cyclopediaName: 'Second entry', cyclopediaDesc: 'Second description' },
    ],
    loading: false,
    error: null,
    reload: jest.fn(),
  });

  function EditPage() {
    const { cyclopediaId } = useParams();
    return <div>Edit page for {cyclopediaId}</div>;
  }

  render(
    <MemoryRouter initialEntries={['/cyclopediamanage']}>
      <Routes>
        <Route path="/cyclopediamanage" element={<CyclopediaManage />} />
        <Route path="/cyclopediaedit/:cyclopediaId" element={<EditPage />} />
      </Routes>
    </MemoryRouter>
  );

  expect(screen.getByRole('table')).not.toHaveClass('cyclopedia-table-read-only');
  expect(screen.getByRole('link', { name: 'First entry' })).toHaveAttribute('href', '/cyclopediaedit/123');
  expect(screen.getByRole('link', { name: 'Second entry' })).toHaveAttribute('href', '/cyclopediaedit/456');
  fireEvent.click(screen.getByRole('button', { name: 'Edit First entry' }));
  expect(screen.getByLabelText('Edit name for First entry')).toHaveValue('First entry');
  fireEvent.click(screen.getByRole('link', { name: 'Second entry' }));
  expect(screen.getByText('Edit page for 456')).toBeInTheDocument();
});
