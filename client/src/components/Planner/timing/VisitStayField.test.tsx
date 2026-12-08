import { fireEvent } from '@testing-library/react';
import { assignmentSchema } from '@trek/shared';
import { useState } from 'react';
import { expect, it } from 'vitest';
import { render, screen } from '../../../../tests/helpers/render';
import { buildItineraryTiming } from './itineraryTimingModel';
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
  return <VisitStayField assignment={assignment} value={value} onChange={setValue} end={fixedEnd ? '10:15' : ''} />;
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

it('clears an explicit hour to Auto and previews departure for the next fixed visit', () => {
  const cafe = { ...assignment, place: { ...assignment.place, name: 'Café', duration_minutes: 60 } };
  const lunch = {
    ...cafe,
    id: 2,
    assignment_time: '12:00',
    times_explicit: true,
    place: { ...cafe.place, id: 2, name: 'Lunch' },
  };
  const plan = buildItineraryTiming({
    items: [cafe, lunch].map((data, sortKey) => ({ type: 'place', data, sortKey })),
    dayId: 1,
    timing: {
      enabled: true,
      start: '10:15',
      travel: [{ from: 'assignment:1', to: 'assignment:2', mode: 'walking', minutes: 15 }],
    },
    segments: [],
    profile: 'walking',
  });
  function CafeField() {
    const [value, setValue] = useState('60');
    return <VisitStayField assignment={cafe} value={value} onChange={setValue} end="" plan={plan} />;
  }
  render(<CafeField />);
  const auto = screen.getByRole('button', { name: 'Auto', pressed: false });
  fireEvent.click(auto);
  expect(auto).toHaveAttribute('aria-pressed', 'true');
  expect(screen.getByRole('textbox')).toHaveValue('');
  expect(screen.getByRole('slider')).toHaveValue('90');
  expect(screen.getByRole('slider')).toHaveAccessibleDescription(/11:45.*15 min.*Lunch/);
  fireEvent.click(screen.getByRole('button', { name: '1 h' }));
  expect(screen.getByRole('slider')).toHaveValue('60');
  expect(auto).toHaveAttribute('aria-pressed', 'false');
});

it('shows the scheduled duration when a draft end time overrides a saved stay', () => {
  const plan = buildItineraryTiming({
    items: [{ type: 'place', data: assignment, sortKey: 0 }],
    dayId: 1,
    timing: { enabled: true, start: '09:00', travel: [] },
    profile: 'walking',
    segments: [],
  });
  render(<VisitStayField assignment={assignment} value="60" onChange={() => {}} start="" end="09:15" plan={plan} />);
  expect(screen.getByRole('textbox')).toHaveValue('15');
  expect(screen.getByRole('slider')).toHaveValue('15');
  expect(screen.getByRole('slider')).toBeDisabled();
});
