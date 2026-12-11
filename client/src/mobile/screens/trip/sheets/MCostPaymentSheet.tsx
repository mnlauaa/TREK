import { ArrowLeftRight } from 'lucide-react';
import type { CostsSettlement } from '../../../../components/Budget/costsModel';
import { NOTE_MAX } from '../../../../components/Budget/CostsPanel.helpers';
import ItemExchangeRateFields from '../../../../components/Budget/ItemExchangeRateFields';
import { useSettlementForm } from '../../../../components/Budget/useSettlementForm';
import CurrencySelect from '../../../../components/shared/CurrencySelect';
import CustomSelect from '../../../../components/shared/CustomSelect';
import { useTranslation } from '../../../../i18n';
import type { TripMember } from '../../../../types';
import { localizeAmountInput, zeroAmountInput } from '../../../../utils/formatters';
import MCostMemberAvatar from '../../../components/MCostMemberAvatar';
import MSheet from '../../../components/MSheet';
import {
  AMOUNT_FIELD_CLS,
  FIELD_AREA_CLS,
  FORM_LABEL_CLS,
  FormSheetBody,
  FormSheetFooter,
  FormSheetHeader,
  FormSheetSection,
  SheetDateField,
} from './PlSheetChrome';

type TFn = (key: string, params?: Record<string, string | number>) => string;

/**
 * "Add/edit payment": records or updates a manual settle-up transfer through
 * the same `useSettlementForm` as the desktop dialog. No pixel spec exists for
 * this form (the demo only toasts "Demo: add payment", 03-trip-tabs.md §3.8)
 * and no mobile/exported-desktop sheet covers it, so this is a small local
 * sheet built from the trip form-sheet chrome, kept to the fields the
 * settle-up card itself needs: from, to, amount plus its currency (a new
 * payment starts in the display currency, a reopened one keeps the currency
 * it was recorded in, like the desktop modal), and the day it happened
 * (editable like an expense's, unlike the legacy created_at-only date, see
 * `settlementDate` in CostsPanel.helpers.ts).
 */
export default function MCostPaymentSheet({
  open,
  editing,
  onClose,
  tripId,
  base,
  tripCurrency,
  people,
  me,
  nameOf,
  toast,
  t,
  onSaved,
}: {
  open: boolean;
  editing: CostsSettlement | null;
  onClose: () => void;
  tripId: number;
  base: string;
  tripCurrency: string;
  people: TripMember[];
  me: number;
  nameOf: (id: number) => string;
  toast: { error: (message: string) => void; info: (message: string) => void };
  t: TFn;
  onSaved: () => void;
}) {
  const { locale } = useTranslation();
  const {
    fromId,
    setFromId,
    toId,
    setToId,
    amount,
    setAmount,
    currency,
    setCurrency,
    day,
    setDay,
    note,
    setNote,
    saving,
    rate,
    valid,
    save,
  } = useSettlementForm({
    tripId,
    tripCurrency,
    base,
    people,
    me,
    editing,
    open,
    t,
    toast,
    onSaved,
    oneSaveAtATime: true,
  });

  const title = editing ? t('costs.editPayment') : t('costs.addPayment');
  const members = people.map((person) => ({
    value: person.id,
    label: person.id === me ? t('costs.you') : person.username,
    icon: <MCostMemberAvatar name={person.username} avatarUrl={person.avatar_url} variant="neutral" size={22} />,
  }));
  const participants = [
    { label: t('costs.from'), value: fromId, onChange: setFromId },
    { label: t('costs.to'), value: toId, onChange: setToId },
  ];

  return (
    <MSheet open={open} onClose={onClose} ariaLabel={title} form>
      <FormSheetHeader icon={ArrowLeftRight} title={title} onClose={onClose} closeLabel={t('common.close')} />
      <FormSheetBody className="space-y-4">
        <FormSheetSection>
          <div className="space-y-2">
            {participants.map(({ label, value, onChange }) => (
              <div key={label} className="grid grid-cols-[minmax(4rem,1fr)_minmax(0,2fr)] items-center gap-2">
                <span className={FORM_LABEL_CLS}>{label}</span>
                <CustomSelect
                  ariaLabel={`${label}: ${nameOf(value)}`}
                  value={value}
                  options={members}
                  placeholder={nameOf(value)}
                  disabled={saving}
                  onChange={(id) => onChange(Number(id))}
                />
              </div>
            ))}
          </div>
        </FormSheetSection>

        <FormSheetSection>
          <label className="block space-y-1.5">
            <span className={FORM_LABEL_CLS}>{t('costs.amount')}</span>
            <span className={AMOUNT_FIELD_CLS}>
              <input
                type="text"
                inputMode="decimal"
                value={localizeAmountInput(amount, currency)}
                onChange={(event) => setAmount(event.target.value)}
                placeholder={zeroAmountInput(currency)}
                className="min-w-0 flex-1 border-0 bg-transparent p-0 text-body font-semibold tabular-nums text-m-ink outline-none placeholder:font-normal placeholder:text-m-faint"
              />
              <span className="flex-none text-caption font-medium text-m-muted" aria-hidden>
                {currency}
              </span>
            </span>
          </label>
          <div className="mt-3 grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-2">
            <div className="min-w-0 space-y-1.5">
              <div className={FORM_LABEL_CLS}>{t('costs.currency')}</div>
              <CurrencySelect
                ariaLabel={`${t('costs.currency')}: ${currency}`}
                value={currency}
                onChange={setCurrency}
                disabled={saving}
              />
            </div>
            <div className="min-w-0 space-y-1.5">
              <div className={FORM_LABEL_CLS}>{t('costs.day')}</div>
              <SheetDateField value={day} onChange={setDay} />
            </div>
          </div>
          <ItemExchangeRateFields
            rate={rate}
            currency={currency}
            tripCurrency={tripCurrency}
            amount={Number(amount) || 0}
            t={t}
            locale={locale}
            mobile
          />
        </FormSheetSection>

        <FormSheetSection>
          <label className="block space-y-1.5">
            <span className={FORM_LABEL_CLS}>{t('costs.note')}</span>
            <textarea
              value={note}
              onChange={(event) => setNote(event.target.value)}
              rows={2}
              maxLength={NOTE_MAX}
              placeholder={t('costs.paymentNotePlaceholder')}
              className={`${FIELD_AREA_CLS} block`}
            />
          </label>
        </FormSheetSection>
      </FormSheetBody>
      <FormSheetFooter
        onCancel={onClose}
        cancelLabel={t('common.cancel')}
        onSubmit={save}
        submitLabel={editing ? t('common.save') : t('common.add')}
        submitDisabled={!valid || saving}
      />
    </MSheet>
  );
}
