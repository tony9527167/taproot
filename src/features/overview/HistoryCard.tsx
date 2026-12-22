import { Camera } from 'lucide-preact';
import { useEffect, useRef, useState } from 'preact/hooks';

import { exchangeRates } from '@/finance/exchange-rates';
import { convertSnapshotTotal, snapshotChange } from '@/finance/snapshotHistory';
import { useLanguage } from '@/i18n/language';
import type { Snapshot } from '@/models/snapshot';
import { localDateTime } from '@/preferences/dateFormat';
import { displayFiatAmount, LIST_RATE_MAX_FRACTION_DIGITS } from '@/preferences/fiatDecimals';
import { SnapshotDialog } from './SnapshotDialog';

function cutoff(months: number) {
  if (!months) {
    return 0;
  }
  const date = new Date();
  const day = date.getDate();
  date.setMonth(date.getMonth() - months, 1);
  const end = new Date(date.getFullYear(), date.getMonth() + 1, 0);
  date.setDate(Math.min(day, end.getDate()));
  return date.setHours(0, 0, 0, 0);
}

function Chart({ items }: { items: Snapshot[] }) {
  const first = items[0];
  const last = items[items.length - 1];
  const { dateFormat, t, showFiatDecimals = true } = useLanguage();
  const changeText = (previous: Snapshot, current: Snapshot, maximumFractionDigits?: number) => {
    const change = snapshotChange(previous, current);
    const amount = displayFiatAmount(change.amount, current.currency, showFiatDecimals, maximumFractionDigits);
    return `${change.negative ? '-' : '+'}${amount} ${current.currency}${change.percent === null ? '' : ` (${change.percent})`}`;
  };
  const reason = (item: Snapshot) =>
    ({
      appLaunch: t.snapshotAppLaunch,
      appForeground: t.snapshotForeground,
      assetsChanged: t.snapshotAssetsChanged,
      netWorthViewAppeared: t.snapshotOverview,
      primaryCurrencyChanged: t.snapshotCurrencyChanged,
      manual: t.snapshotManual,
    })[item.trigger ?? 'manual'];
  const date = (at: number) => localDateTime(at, dateFormat).split(' ')[0];
  // Normalize in fixed point before converting to screen coordinates.
  const values = items.map(({ total }) => {
    const [whole, fraction = ''] = total.split('.');
    return BigInt(whole + fraction.padEnd(9, '0'));
  });
  const low = values.reduce((a, b) => (a < b ? a : b));
  const high = values.reduce((a, b) => (a > b ? a : b));
  const points = items.map(({ at }, index) => {
    const x = last.at === first.at ? 300 : 8 + (584 * (at - first.at)) / (last.at - first.at);
    const y = high === low ? 90 : 170 - Number(((values[index] - low) * 16000n) / (high - low)) / 100;
    return { x, y };
  });
  return (
    <>
      <p class="text-right font-semibold tabular-nums">
        {displayFiatAmount(last.total, last.currency, showFiatDecimals)} {last.currency}
      </p>
      {items.length > 1 && (
        <p class="text-sm tabular-nums">
          {t.snapshotChange}: {changeText(first, last)}
        </p>
      )}
      <svg aria-hidden="true" class="w-full text-primary" viewBox="0 0 600 180">
        {[10, 50, 90, 130, 170].map((y) => (
          <line key={y} x1="0" x2="600" y1={y} y2={y} stroke="currentColor" opacity=".18" />
        ))}
        <polyline points={points.map(({ x, y }) => x + ',' + y).join(' ')} stroke="currentColor" strokeWidth="3" fill="none" />
        {points.map(({ x, y }, index) => (
          <g key={index}>
            <circle cx={x} cy={y} r="6" fill="currentColor" />
            <rect
              x={index ? (points[index - 1].x + x) / 2 : 0}
              y="0"
              width={(index === points.length - 1 ? 600 : (x + points[index + 1].x) / 2) - (index ? (points[index - 1].x + x) / 2 : 0)}
              height="180"
              fill="transparent"
            >
              <title>{`${localDateTime(items[index].at, dateFormat)}: ${displayFiatAmount(items[index].total, items[index].currency, showFiatDecimals, LIST_RATE_MAX_FRACTION_DIGITS)} ${items[index].currency}`}</title>
            </rect>
          </g>
        ))}
      </svg>
      <div class="flex justify-between text-xs opacity-70">
        <span>{date(first.at)}</span>
        {date(first.at) !== date(last.at) && <span>{date(last.at)}</span>}
      </div>
      <details>
        <summary class="cursor-pointer">
          {t.viewSnapshots} ({items.length})
        </summary>
        <div class="max-h-64 overflow-auto">
          <table class="table table-sm">
            <thead>
              <tr>
                <th>{t.snapshotDate}</th>
                <th>{t.totalNetWorth}</th>
                <th>{t.snapshotChange}</th>
                <th>{t.snapshotReason}</th>
              </tr>
            </thead>
            <tbody>
              {items
                .slice()
                .reverse()
                .map((item, reverseIndex) => {
                  const index = items.length - 1 - reverseIndex;
                  return (
                    <tr key={`${item.at}:${reverseIndex}`}>
                      <td class="whitespace-nowrap">{localDateTime(item.at, dateFormat)}</td>
                      <td class="tabular-nums whitespace-nowrap">
                        {displayFiatAmount(item.total, item.currency, showFiatDecimals, LIST_RATE_MAX_FRACTION_DIGITS)} {item.currency}
                      </td>
                      <td class="tabular-nums whitespace-nowrap">{index ? changeText(items[index - 1], item, LIST_RATE_MAX_FRACTION_DIGITS) : '—'}</td>
                      <td>{item.trigger ? reason(item) : t.snapshotUnknown}</td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      </details>
    </>
  );
}

function useSnapshotCapture(
  total: string | null,
  currency: Snapshot['currency'],
  rates: Readonly<Record<string, string>>,
  saving: boolean,
  onCapture: (snapshot: Snapshot) => Promise<boolean>
) {
  const [result, setResult] = useState<boolean>();
  const working = useRef(false);
  const [editing, setEditing] = useState(false);
  const [draftDate, setDraftDate] = useState<string>();

  useEffect(() => {
    if (result === undefined) {
      return;
    }
    const timer = window.setTimeout(() => setResult(undefined), 5000);
    return () => window.clearTimeout(timer);
  }, [result]);
  async function capture(at: number) {
    if (total === null || saving || working.current) {
      return;
    }
    working.current = true;
    setResult(undefined);
    try {
      const rate = rates[currency];
      const saved = await onCapture({ currency, total, at, trigger: 'manual', ...(rate === undefined ? {} : { rate }) });
      setResult(saved);
      if (saved) {
        setDraftDate(undefined);
      }
    } catch {
      setResult(false);
    } finally {
      working.current = false;
      setEditing(false);
    }
  }
  return { result, editing, setEditing, draftDate, setDraftDate, capture };
}

export function HistoryCard({
  snapshots,
  currency,
  total,
  rates = exchangeRates,
  saving,
  onCapture,
}: {
  snapshots: readonly Snapshot[];
  currency: Snapshot['currency'];
  total: string | null;
  rates?: Readonly<Record<string, string>>;
  saving: boolean;
  onCapture: (snapshot: Snapshot) => Promise<boolean>;
}) {
  const { t } = useLanguage();
  const [months, setMonths] = useState(6);
  const { result, editing, setEditing, draftDate, setDraftDate, capture } = useSnapshotCapture(total, currency, rates, saving, onCapture);

  const start = cutoff(months);
  const periodSnapshots = snapshots.filter((item) => item.at >= start).sort((a, b) => a.at - b.at);
  const converted = periodSnapshots.some((item) => item.currency !== currency);
  const items: Snapshot[] = converted
    ? periodSnapshots.flatMap((item) => {
        const total = convertSnapshotTotal(item.total, item.currency, currency, rates);
        return total === null ? [] : [{ ...item, currency, total }];
      })
    : periodSnapshots;
  return (
    <section class="mt-6 card border border-base-300 bg-base-200" aria-labelledby="history-title">
      <div class="card-body">
        <h3 class="text-lg font-semibold" id="history-title">
          {t.historyTitle}
        </h3>
        <div class="join">
          {[6, 12, 0].map((period) => (
            <button
              key={period}
              type="button"
              class={'btn btn-sm join-item ' + (period === months ? 'btn-primary' : '')}
              aria-pressed={period === months}
              onClick={() => setMonths(period)}
            >
              {period === 0 ? t.allHistory : period === 6 ? t.sixMonths : t.oneYear}
            </button>
          ))}
        </div>
        {items.length ? <Chart items={items} /> : <p class="py-6 opacity-70">{t.emptyHistory}</p>}
        {converted && items.length > 0 && <p class="mt-2 text-xs text-base-content/65">{t.snapshotConvertedHint}</p>}
        <div class="flex flex-wrap items-center justify-center gap-3">
          <button type="button" disabled={saving || total === null} onClick={() => setEditing(true)} class="btn btn-outline btn-primary">
            <Camera size={18} />
            {t.capture}
          </button>
          <span role="status">{result === undefined ? '' : result ? t.captured : t.captureFailed}</span>
        </div>
      </div>
      {editing && total !== null && (
        <SnapshotDialog
          initialDate={draftDate}
          onDateChange={setDraftDate}
          snapshots={snapshots}
          currency={currency}
          total={total}
          saving={saving}
          onSave={capture}
          onClose={() => setEditing(false)}
        />
      )}
    </section>
  );
}
