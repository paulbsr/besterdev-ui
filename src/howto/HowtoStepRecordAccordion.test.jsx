import React from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import HowtoStepRecordAccordion from './HowtoStepRecordAccordion';
import useRecordEditPermission from '../iam/useRecordEditPermission';

jest.mock('../iam/useRecordEditPermission', () => jest.fn());
jest.mock('../ImageUpload', () => ({ ImageUpload: () => <button>Upload image</button> }));
jest.mock('./HowtoStepRecordCreate', () => () => null);

test.each([
  [false, null, true],
  [false, { image_data: 'existing' }, false],
  [true, { image_data: 'existing' }, true],
])('controls image replacement and keeps record addition available', (allowed, image, canUpload) => {
  useRecordEditPermission.mockReturnValue(allowed);
  render(
    <HowtoStepRecordAccordion
      howtodata={{ howto_steps: [{ step_id: 1, step_image: image, step_records: [] }] }}
      step_idd={1}
      step_number={1}
    />
  );
  expect(screen.getByRole('button', { name: 'Add a step record' })).toBeInTheDocument();
  expect(Boolean(screen.queryByRole('button', { name: 'Upload image' }))).toBe(canUpload);
});
