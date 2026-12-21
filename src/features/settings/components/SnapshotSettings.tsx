import { ArrowLeft, CalendarDays, Clock, Trash2 } from 'lucide-preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { intervals, type SnapshotCycleDay, type SnapshotInterval } from '../../../preferences/automaticSnapshots';
import { useLanguage } from '../../../i18n/language';
import { SettingsRow } from '../../../components/settings/SettingsRow';
import { SearchableSelect } from '../../../components/inputs/SearchableSelect';

interface Props {
  interval: SnapshotInterval;
  cycleStartDay: SnapshotCycleDay;
  count: number;
  saving: boolean;
  onIntervalChange: (interval: SnapshotInterval) => void;
  onDayChange: (day: SnapshotCycleDay) => void;
  onClear: () => Promise<boolean>;
  onBack: () => void;
}

export function SnapshotSettings({ interval, cycleStartDay, count, saving, onIntervalChange, onDayChange, onClear, onBack }: Props) {
  const { t } = useLanguage();
  const [action, setAction] = useState<'frequency' | 'day' | 'clear' | null>(null);
  const [frequency, setFrequency] = useState(interval);
  const [day, setDay] = useState(cycleStartDay);
  const [notice, setNotice] = useState<'saved' | 'failed' | null>(null);
  const working = useRef(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const clearButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    heading.current?.focus();
  }, []);

  useEffect(() => {
    if (!action) {
      return;
    }
    const previous = document.activeElement;
    const modal = dialog.current;
    modal?.showModal();
    if (action === 'clear') {
      modal?.querySelector<HTMLButtonElement>('button')?.focus();
    }
    return () => {
      modal?.close();
      if (previous instanceof HTMLElement && previous.isConnected && previous !== clearButton.current) {
        previous.focus();
      } else {
        heading.current?.focus();
      }
    };
  }, [action]);

  useEffect(() => {
    if (!notice) {
      return;
    }
    const timer = window.setTimeout(() => setNotice(null), 5000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  async function submit() {
    if (saving || working.current) {
      return;
    }
    if (action === 'frequency') {
      onIntervalChange(frequency);
      setAction(null);
      return;
    }
    if (action === 'day') {
      onDayChange(day);
      setAction(null);
      return;
    }
    working.current = true;
    try {
      setNotice((await onClear()) ? 'saved' : 'failed');
    } catch {
      setNotice('failed');
    } finally {
      working.current = false;
      setAction(null);
    }
  }

  return (
    <>
      <header class="page-header">
        <div class="flex items-center gap-3">
          <button type="button" class="btn btn-ghost btn-square" aria-label={t.back} disabled={saving} onClick={onBack}>
            <ArrowLeft size={20} />
          </button>
          <h2 ref={heading} tabIndex={-1}>
            {t.autoSnapshots}
          </h2>
        </div>
      </header>
      <div class="mb-4 divide-y divide-base-300 rounded-box border border-base-300 bg-base-200">
        <SettingsRow
          icon={Clock}
          label={t.snapshotFrequency}
          value={t[interval]}
          disabled={saving}
          onClick={() => {
            setFrequency(interval);
            setAction('frequency');
          }}
        />
        <SettingsRow
          icon={CalendarDays}
          label={t.snapshotCycleDay}
          value={cycleStartDay === 'last' ? t.lastDay : String(cycleStartDay)}
          disabled={saving}
          onClick={() => {
            setDay(cycleStartDay);
            setAction('day');
          }}
        />
        <SettingsRow ref={clearButton} icon={Trash2} label={t.clearHistory} value={count} disabled={saving || !count} onClick={() => setAction('clear')} />
      </div>
      <p class="text-sm text-base-content/65">{t.autoSnapshotHint}</p>
      {notice && (
        <p role={notice === 'failed' ? 'alert' : 'status'} class="mt-4">
          {notice === 'failed' ? t.metadataSaveFailed : t.metadataSaved}
        </p>
      )}
      {action && (
        <dialog
          ref={dialog}
          class="modal modal-middle"
          aria-labelledby="snapshot-settings-title"
          onCancel={(event) => {
            event.preventDefault();
            if (!saving && !working.current) {
              setAction(null);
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
            <h3 id="snapshot-settings-title" class="mb-4 text-lg font-semibold">
              {action === 'clear' ? t.clearHistory : action === 'day' ? t.snapshotCycleDay : t.snapshotFrequency}
            </h3>
            <fieldset disabled={saving}>
              {action === 'frequency' ? (
                <label class="fieldset">
                  <span class="fieldset-label">{t.snapshotFrequency}</span>
                  <select class="select w-full" value={frequency} onChange={(event) => setFrequency(event.currentTarget.value as SnapshotInterval)}>
                    {intervals.map((value) => (
                      <option value={value}>{t[value]}</option>
                    ))}
                  </select>
                </label>
              ) : action === 'day' ? (
                <SearchableSelect
                  label={t.snapshotCycleDay}
                  value={String(day)}
                  displayValue={day === 'last' ? t.lastDay : String(day)}
                  options={[...[...Array(31).keys()].map((i) => ({ value: String(i + 1), label: String(i + 1) })), { value: 'last', label: t.lastDay }]}
                  onChange={(value) => setDay(value === 'last' ? 'last' : Number(value))}
                  emptyMessage={t.noDates}
                />
              ) : (
                <p>{t.clearHistoryConfirmation}</p>
              )}
              <div class="modal-action">
                <button type="button" class="btn" onClick={() => setAction(null)}>
                  {t.cancel}
                </button>
                <button type="submit" class={action === 'clear' ? 'btn btn-error' : 'btn btn-primary'}>
                  {action === 'clear' ? t.confirm : t.save}
                </button>
              </div>
            </fieldset>
          </form>
        </dialog>
      )}
    </>
  );
}
