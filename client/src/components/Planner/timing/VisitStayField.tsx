import { itineraryVisitStop, visitStay, visitStayMode, type Assignment } from '@trek/shared';
import { computeSchedule, formatDurationShort, parseClock } from '@trek/shared/roadtrip';
import { useId, type CSSProperties } from 'react';
import { useTranslation } from '../../../i18n';
import { useSettingsStore } from '../../../store/settingsStore';
import { useTripStore } from '../../../store/tripStore';
import { formatClockTime } from '../../../utils/formatters';
import { STAY_MAX, STAY_PRESETS, STAY_STEP } from '../../Roadtrip/useStayDraft';
import { INPUT } from '../../shared/dialogParts';
import { VisitStayInput } from '../VisitStayInput';
import type { TimingPlan } from './ItineraryTiming';

const presetButton =
  'min-h-11 cursor-pointer rounded-lg border border-edge px-3 text-caption hover:bg-surface-hover disabled:cursor-default disabled:opacity-50 aria-pressed:bg-surface-secondary';

function previewStay(plan: TimingPlan | undefined, assignment: Assignment, start: string, end: string) {
  if (!plan) return;
  const index = plan.nodes.findIndex((node) => node.assignment?.id === assignment.id);
  if (index < 0) return;
  const visit = itineraryVisitStop({
    ...assignment,
    times_explicit: true,
    assignment_time: start || null,
    assignment_end_time: end || null,
    stay_minutes: null,
  });
  const legs = new Map(plan.legs.map((leg) => [leg.from, leg.seconds]));
  const schedule = computeSchedule(
    plan.nodes.map((node, i) => (i === index ? visit : node.stop)),
    plan.nodes.map((node) => legs.get(node.key)),
    { reachable: true, backfill: false, notBefore: plan.notBefore }
  );
  const entry = schedule.entries[index];
  const arrival = parseClock(entry.arrival);
  const departure = parseClock(entry.departure);
  const days = (entry.departureDayOffset ?? entry.dayOffset) - entry.dayOffset;
  return {
    minutes: arrival !== null && departure !== null ? departure - arrival + days * 1440 : undefined,
    departure: entry.departure,
    departureDay: entry.departureDayOffset ?? entry.dayOffset,
    travel: entry.autoStayMinutes === undefined ? undefined : legs.get(plan.nodes[index].key),
    nextPlace: plan.nodes[index + 1]?.assignment?.place?.name,
  };
}

interface StayFieldProps {
  value: string | undefined;
  assignment: Assignment;
  plan?: TimingPlan;
  start?: string;
  roadtrip?: boolean;
  onChange: (value: string) => void;
  end: string;
}

type Translate = ReturnType<typeof useTranslation>['t'];

function autoStayHint(preview: ReturnType<typeof previewStay>, is12h: boolean, t: Translate) {
  if (!preview?.departure || preview.travel === undefined || !preview.nextPlace) return t('timing.autoStayHint');
  const offset = preview.departureDay ? ` ${t('timing.dayOffset', { count: preview.departureDay })}` : '';
  return t('timing.autoStayTravel', {
    departure: formatClockTime(preview.departure, is12h) + offset,
    travel: formatDurationShort(Math.round(preview.travel / 60) * 60),
    place: preview.nextPlace,
  });
}

function stayDisplay(props: StayFieldProps, itineraryTiming: boolean, is12h: boolean, t: Translate) {
  const { assignment, value, plan, start = '', end } = props;
  const cleared = { ...assignment, stay_minutes: null };
  const autoAvailable = itineraryTiming && visitStayMode(cleared) === 'auto';
  const entered = value ? Number(value) : undefined;
  const fallback = entered ?? visitStay(cleared);
  const mode = itineraryTiming && end ? 'fixedEnd' : autoAvailable && entered === undefined ? 'automatic' : 'duration';
  if (mode === 'duration') {
    return {
      mode,
      autoAvailable,
      minutes: fallback,
      duration: formatDurationShort(fallback * 60),
      input: value,
      preset: entered,
      placeholder: undefined,
      hint: end ? t('timing.fixedEndHint') : undefined,
    };
  }

  const preview = previewStay(plan, assignment, start, end);
  const estimate = preview?.minutes;
  const placeholder = t(mode === 'fixedEnd' ? 'timing.unknown' : 'settings.auto');
  return {
    mode,
    autoAvailable,
    minutes: estimate ?? fallback,
    duration: estimate === undefined ? placeholder : formatDurationShort(estimate * 60),
    input: mode === 'fixedEnd' ? String(estimate ?? '') : '',
    preset: undefined,
    placeholder,
    hint: mode === 'fixedEnd' ? t('timing.fixedEndHint') : autoStayHint(preview, is12h, t),
  };
}

/** Draft-only field: the parent edit form owns Save and Cancel. */
export function VisitStayField(props: StayFieldProps) {
  const { assignment, end, onChange, plan, roadtrip } = props;
  const { t } = useTranslation();
  const id = useId();
  const dayTimingEnabled = useTripStore((s) => s.days.find((day) => day.id === assignment.day_id)?.timing?.enabled);
  const is12h = useSettingsStore((s) => s.settings.time_format) === '12h';
  const itineraryTiming = !roadtrip && !assignment.route_excluded && !!(plan || dayTimingEnabled);
  const display = stayDisplay(props, itineraryTiming, is12h, t);
  const { minutes, duration, hint, autoAvailable } = display;
  const fixedEnd = !!end;
  const stayLabel = `${t('roadtrip.stop.stayShort')} (${t('roadtrip.limit.minutes')})`;
  return (
    <div className="my-3 flex flex-col gap-2 text-content-secondary">
      <label htmlFor={id} className="flex items-center justify-between gap-2 text-body">
        <span>{t('roadtrip.stop.stay')}</span>
        <span className="tabular-nums">{duration}</span>
      </label>
      <input
        id={id}
        type="range"
        min={0}
        max={STAY_MAX}
        step={STAY_STEP}
        value={minutes}
        disabled={fixedEnd}
        onChange={(e) => onChange(e.target.value)}
        aria-describedby={hint ? `${id}-hint` : undefined}
        aria-valuetext={duration}
        style={
          {
            '--fill': `${(minutes / STAY_MAX) * 100}%`,
            backgroundSize: '100% 5px',
            backgroundRepeat: 'no-repeat',
            backgroundPosition: 'center',
          } as CSSProperties
        }
        className="trek-range min-h-11 w-full cursor-pointer focus-visible:ring-2 focus-visible:ring-current disabled:cursor-default disabled:opacity-50"
      />
      <div className="flex flex-wrap gap-1.5">
        {autoAvailable && (
          <button
            type="button"
            disabled={fixedEnd}
            aria-pressed={display.mode === 'automatic'}
            onClick={() => onChange('')}
            className={presetButton}
          >
            {t('settings.auto')}
          </button>
        )}
        {STAY_PRESETS.map((minutes) => (
          <button
            key={minutes}
            type="button"
            disabled={fixedEnd}
            aria-pressed={display.preset === minutes}
            onClick={() => onChange(String(minutes))}
            className={presetButton}
          >
            {formatDurationShort(minutes * 60)}
          </button>
        ))}
      </div>
      <fieldset disabled={fixedEnd} className="min-w-0">
        <legend className="mb-1 text-caption">{stayLabel}</legend>
        <VisitStayInput
          assignment={assignment}
          value={display.input}
          onChange={onChange}
          label={stayLabel}
          placeholder={display.placeholder}
          className={INPUT}
        />
      </fieldset>
      {hint && (
        <p id={`${id}-hint`} className="text-caption text-content-muted">
          {hint}
        </p>
      )}
    </div>
  );
}
