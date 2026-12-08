import { formatDurationShort } from '@trek/shared/roadtrip';
import { Clock } from 'lucide-react';
import { useTranslation } from '../../../i18n';
import { useSettingsStore } from '../../../store/settingsStore';
import type { Assignment } from '../../../types';
import { formatClockTime } from '../../../utils/formatters';
import { fs } from '../../shared/DialogShell';
import type { TimingPlan } from './ItineraryTiming';

/** Calculated times fit in the upstream row's existing metadata line. */
export function VisitTimingChips({ assignment, plan }: { assignment: Assignment; plan: TimingPlan }) {
  const { t } = useTranslation();
  const is12h = useSettingsStore((s) => s.settings.time_format) === '12h';
  const index = plan.nodes.findIndex((node) => node.assignment?.id === assignment.id);
  const entry = plan.schedule.entries[index];
  if (!entry) return null;
  const clock = (value: string | null, offset = 0) =>
    value
      ? `${formatClockTime(value, is12h)}${offset ? ` ${t('timing.dayOffset', { count: offset })}` : ''}`
      : t('timing.unknown');
  const arrival = clock(entry.arrival, entry.dayOffset);
  const departure = clock(entry.departure, entry.departureDayOffset ?? entry.dayOffset);
  const late = plan.schedule.warnings.find((warning) => warning.index === index && warning.code === 'late');
  const warning = late?.minutes ? t('roadtrip.warn.late', { count: late.minutes }) : undefined;
  return (
    <span
      className="inline-flex flex-none items-center gap-1 whitespace-nowrap font-geist tabular-nums text-content-secondary"
      style={fs(11.5)}
      aria-label={[`${t('timing.arrival')} ${arrival}, ${t('timing.departure')} ${departure}`, warning]
        .filter(Boolean)
        .join('. ')}
      title={warning}
      data-testid={`visit-timing-${assignment.id}`}
    >
      <Clock size={12} aria-hidden="true" className="shrink-0" />
      {entry.arrival === null && entry.departure === null ? t('timing.unknown') : `${arrival}–${departure}`}
      {late?.minutes ? (
        <span className="text-warning">
          {t('roadtrip.ride.lateBy', { time: formatDurationShort(late.minutes * 60) })}
        </span>
      ) : null}
    </span>
  );
}
