import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import HowtoStepRecordAccordion from './HowtoStepRecordAccordion';
import useRecordEditPermission from '../iam/useRecordEditPermission';

jest.mock('../iam/useRecordEditPermission', () => jest.fn());
jest.mock('../ImageUpload', () => ({ ImageUpload: () => <button>Upload image</button> }));
jest.mock('./HowtoStepRecordCreate', () => () => null);

test.each([
  [false, null],
  [false, { image_data: 'existing' }],
  [true, null],
  [true, { image_data: 'existing' }],
])('controls record and image creation independently of image presence', (allowed, image) => {
  useRecordEditPermission.mockReturnValue(false);
  render(
    <HowtoStepRecordAccordion
      howtodata={{ howto_steps: [{ step_id: 1, step_image: image, step_records: [] }] }}
      step_idd={1}
      step_number={1}
      canAddEdit={allowed}
    />
  );
  const addRecord = screen.queryByRole('button', { name: 'Add a step record' });
  expect(Boolean(addRecord)).toBe(allowed);
  if (allowed) {
    expect(addRecord).toHaveAttribute('data-tooltip-id');
    expect(addRecord).toHaveAttribute('data-tooltip-content', 'Add a step record');
  }
  expect(Boolean(screen.queryByRole('button', { name: 'Upload image' }))).toBe(allowed);
});

test('highlights the selected step record and moves selection between records', () => {
  useRecordEditPermission.mockReturnValue(false);
  render(
    <HowtoStepRecordAccordion
      howtodata={{ howto_steps: [{
        step_id: 1,
        step_records: [
          { steprecord_id: 1, steprecord_number: 1, steprecord: 'First detail' },
          { steprecord_id: 2, steprecord_number: 2, steprecord: 'Second detail' },
        ],
      }] }}
      step_idd={1}
      step_number={1}
    />
  );
  const first = screen.getByRole('button', { name: /First detail/ });
  const second = screen.getByRole('button', { name: /Second detail/ });

  fireEvent.click(first);
  expect(first).toHaveAttribute('aria-pressed', 'true');
  expect(first.closest('li')).toHaveClass('is-selected');
  fireEvent.click(second);
  expect(first.closest('li')).not.toHaveClass('is-selected');
  expect(second).toHaveAttribute('aria-pressed', 'true');
  expect(second.closest('li')).toHaveClass('is-selected');
});
