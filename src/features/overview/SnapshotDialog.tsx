import { useEffect, useRef, useState } from 'preact/hooks';
import { displayFiatAmount } from '../../preferences/fiatDecimals';
import { useLanguage } from '../../i18n/language';
import { snapshotDate, type Snapshot } from '../../models/snapshot';

interface Props {
  initialDate?: string;
  onDateChange: (date: string) => void;
  snapshots: readonly Snapshot[];
  currency: Snapshot['currency'];
  total: string;
  saving: boolean;
  onSave: (at: number) => Promise<void>;
  onClose: () => void;
}

function useSnapshotDialog({ snapshots, currency, saving, onSave, initialDate, onDateChange }: Props) {
  const [date, setDate] = useState(() => initialDate ?? snapshotDate(Date.now()));
  const [confirmed, setConfirmed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const working = useRef(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const today = snapshotDate(Date.now());
  const selected = new Date(`${date}T00:00:00`).getTime();
  const valid = Number.isFinite(selected) && selected >= 0 && snapshotDate(selected) === date && date <= today;
  const duplicate = snapshots.some((item) => item.currency === currency && snapshotDate(item.at) === date);
  const busy = saving || submitting;

  useEffect(() => {
    const previous = document.activeElement;
    const modal = dialog.current;
    modal?.showModal();
    return () => {
      modal?.close();
      if (previous instanceof HTMLElement && previous.isConnected) {
        previous.focus();
      }
    };
  }, []);

  async function submit() {
    if (!valid || busy || working.current) {
      return;
    }
    if (duplicate && !confirmed) {
      setConfirmed(true);
      return;
    }
    working.current = true;
    setSubmitting(true);
    try {
      await onSave(date === snapshotDate(Date.now()) ? Date.now() : selected);
    } finally {
      working.current = false;
      setSubmitting(false);
    }
  }

  function changeDate(value: string) {
    setDate(value);
    onDateChange(value);
    setConfirmed(false);
  }

  return { dialog, busy, valid, today, confirmed, date, changeDate, submit };
}

export function SnapshotDialog(props: Props) {
  const { t, showFiatDecimals = true } = useLanguage();
  const { currency, total, onClose } = props;
  const { dialog, busy, valid, today, confirmed, date, changeDate, submit } = useSnapshotDialog(props);

  return (
    <dialog
      ref={dialog}
      class="modal modal-middle"
      aria-labelledby="take-snapshot-title"
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) {
          onClose();
        }
      }}
    >
      <form
        class="modal-box bg-base-200"
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        <h3 id="take-snapshot-title" class="mb-4 text-lg font-semibold">
          {t.takeSnapshot}
        </h3>
        <p class="font-semibold tabular-nums">
          {displayFiatAmount(total, currency, showFiatDecimals)} {currency}
        </p>
        <p class="text-sm opacity-70">{t.snapshotBalanceHint}</p>
        <fieldset disabled={busy}>
          <label class="fieldset">
            <span class="fieldset-label">{t.snapshotDate}</span>
            <input
              type="date"
              class="input w-full"
              required
              min="1970-01-01"
              max={today}
              value={date}
              onInput={(event) => {
                changeDate(event.currentTarget.value);
              }}
            />
          </label>
          {confirmed && <p role="alert">{t.snapshotReplaceHint}</p>}
          <div class="modal-action">
            <button type="button" class="btn" onClick={onClose}>
              {t.cancel}
            </button>
            <button type="submit" class="btn btn-primary" disabled={!valid}>
              {confirmed ? t.confirm : t.save}
            </button>
          </div>
        </fieldset>
      </form>
    </dialog>
  );
}
