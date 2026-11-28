import { fireEvent } from '@testing-library/react';
import { assignmentSchema } from '@trek/shared';
import { useState } from 'react';
import { expect, it } from 'vitest';
import { render, screen } from '../../../../tests/helpers/render';
import { VisitStayField } from './VisitStayField';

const assignment = assignmentSchema.parse({
  id: 1,
  day_id: 1,
  place_id: 1,
  order_index: 0,
  stay_minutes: 60,
  place: { id: 1, name: 'Museum', duration_minutes: 90 },
});

function Field({ fixedEnd = false }: { fixedEnd?: boolean }) {
  const [value, setValue] = useState('60');
  return <VisitStayField assignment={assignment} value={value} onChange={setValue} fixedEnd={fixedEnd} />;
}

it('keeps presets and exact entry in sync, including zero, inheritance and seven days', () => {
  render(<Field />);
  const exact = screen.getByRole('textbox');
  const slider = screen.getByRole('slider');
  fireEvent.change(exact, { target: { value: '10080' } });
  expect(slider).toHaveValue('10080');
  fireEvent.change(exact, { target: { value: '0' } });
  expect(slider).toHaveValue('0');
  fireEvent.change(exact, { target: { value: '' } });
  expect(slider).toHaveValue('90');
  expect(exact).toHaveValue('');
  fireEvent.change(slider, { target: { value: '120' } });
  expect(exact).toHaveValue('120');
});

it('disables all stay controls when a fixed End determines the stay', () => {
  render(<Field fixedEnd />);
  expect(screen.getByRole('slider')).toBeDisabled();
  expect(screen.getByRole('textbox')).toBeDisabled();
  for (const button of screen.getAllByRole('button')) expect(button).toBeDisabled();
});
