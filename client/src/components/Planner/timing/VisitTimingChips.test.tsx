import { assignmentSchema } from '@trek/shared';
import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen } from '../../../../tests/helpers/render';
import { resetAllStores } from '../../../../tests/helpers/store';
import { useSettingsStore } from '../../../store/settingsStore';
import { buildItineraryTiming } from './itineraryTimingModel';
import { VisitTimingChips } from './VisitTimingChips';

const timing = { enabled: true, start: '09:00', travel: [] };
const visit = assignmentSchema.parse({
  id: 2,
  day_id: 1,
  place_id: 3,
  order_index: 0,
  stay_minutes: 60,
  place: { id: 3, name: 'PMQ' },
});
beforeEach(() => {
  resetAllStores();
  useSettingsStore.setState({ settings: { time_format: '24h' } as never });
});
function open(assignment = visit) {
  const plan = buildItineraryTiming({
    items: [{ type: 'place', data: assignment, sortKey: 0 }],
    dayId: 1,
    timing,
    segments: [],
    profile: 'walking',
  });
  return render(<VisitTimingChips assignment={assignment} plan={plan} />);
}
describe('visit time range', () => {
  it('shows only calculated start and end times without row controls', () => {
    open();
    expect(screen.getByText('09:00–10:00')).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.queryByText(/Stay/)).not.toBeInTheDocument();
  });
  it('uses fixed End in the range without extra labels', () => {
    open({ ...visit, times_explicit: true, assignment_end_time: '09:30' });
    expect(screen.getByText('09:00–09:30')).toBeInTheDocument();
    expect(screen.queryByText(/Fixed end/)).not.toBeInTheDocument();
  });
  it('does not add warning rows for timing conflicts', () => {
    open({ ...visit, times_explicit: true, assignment_time: '08:15' });
    expect(screen.getByText('09:00–10:00')).toBeInTheDocument();
    expect(screen.getByText('45 min late')).toBeVisible();
    expect(screen.getByTitle('Arrives 45 min after the time you set')).toBeInTheDocument();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });
  it('uses the selected 12-hour display', () => {
    useSettingsStore.setState({ settings: { time_format: '12h' } as never });
    open();
    expect(screen.getByText(/9:00\s*AM–10:00\s*AM/)).toBeInTheDocument();
  });
});
