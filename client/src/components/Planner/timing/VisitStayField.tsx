import { visitStay, type Assignment } from '@trek/shared';
import { formatDurationShort } from '@trek/shared/roadtrip';
import { useId, type CSSProperties } from 'react';
import { useTranslation } from '../../../i18n';
import { STAY_MAX, STAY_PRESETS, STAY_STEP } from '../../Roadtrip/useStayDraft';
import { INPUT } from '../../shared/dialogParts';
import { VisitStayInput } from '../VisitStayInput';

/** Draft-only field: the parent edit form owns Save and Cancel. */
export function VisitStayField({
  value,
  onChange,
  fixedEnd,
  assignment,
}: {
  value: string | undefined;
  assignment: Assignment;
  onChange: (value: string) => void;
  fixedEnd: boolean;
}) {
  const { t } = useTranslation();
  const id = useId();
  const minutes =
    value === undefined || value === '' ? visitStay({ ...assignment, stay_minutes: null }) : Number(value);
  const stayLabel = `${t('roadtrip.stop.stayShort')} (${t('roadtrip.limit.minutes')})`;
  return (
    <div className="my-3 flex flex-col gap-2 text-content-secondary">
      <label htmlFor={id} className="flex items-center justify-between gap-2 text-body">
        <span>{t('roadtrip.stop.stay')}</span>
        <span className="tabular-nums">{formatDurationShort(minutes * 60)}</span>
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
        aria-describedby={fixedEnd ? `${id}-hint` : undefined}
        aria-valuetext={formatDurationShort(minutes * 60)}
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
        {STAY_PRESETS.map((minutes) => (
          <button
            key={minutes}
            type="button"
            disabled={fixedEnd}
            aria-pressed={value !== '' && value !== undefined && Number(value) === minutes}
            onClick={() => onChange(String(minutes))}
            className="min-h-11 cursor-pointer rounded-lg border border-edge px-3 text-caption hover:bg-surface-hover disabled:cursor-default disabled:opacity-50 aria-pressed:bg-surface-secondary"
          >
            {formatDurationShort(minutes * 60)}
          </button>
        ))}
      </div>
      <fieldset disabled={fixedEnd} className="min-w-0">
        <legend className="mb-1 text-caption">{stayLabel}</legend>
        <VisitStayInput assignment={assignment} value={value} onChange={onChange} label={stayLabel} className={INPUT} />
      </fieldset>
      {fixedEnd && (
        <p id={`${id}-hint`} className="text-caption text-content-muted">
          {t('timing.fixedEndHint')}
        </p>
      )}
    </div>
  );
}
