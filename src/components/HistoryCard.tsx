import { displayFiatAmount } from '../fiatDecimals';
import { localDateTime } from '../dateFormat';
import { Camera } from 'lucide-preact';
import { useState } from 'preact/hooks';
import { useLanguage } from '../language';
import type { Snapshot } from '../models/snapshot';

function cutoff(months: number) {
  if (!months) return 0;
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
      <svg aria-hidden="true" class="w-full text-primary" viewBox="0 0 600 180">
        {[10, 50, 90, 130, 170].map((y) => (
          <line key={y} x1="0" x2="600" y1={y} y2={y} stroke="currentColor" opacity=".18" />
        ))}
        <polyline points={points.map(({ x, y }) => x + ',' + y).join(' ')} stroke="currentColor" strokeWidth="3" fill="none" />
        <circle cx={points.at(-1)!.x} cy={points.at(-1)!.y} r="6" fill="currentColor" />
      </svg>
      <div class="flex justify-between text-xs opacity-70">
        <span>{date(first.at)}</span>
        {date(first.at) !== date(last.at) && <span>{date(last.at)}</span>}
      </div>
      <details>
        <summary class="cursor-pointer">
          {t.viewSnapshots} ({items.length})
        </summary>
        <ul class="max-h-48 overflow-auto">
          {items
            .slice()
            .reverse()
            .map((item) => (
              <li class="flex justify-between gap-2 py-1 tabular-nums">
                <span>{localDateTime(item.at, dateFormat)}</span>
                <span>
                  {displayFiatAmount(item.total, item.currency, showFiatDecimals)} {item.currency}
                </span>
              </li>
            ))}
        </ul>
      </details>
    </>
  );
}

export function HistoryCard({
  snapshots,
  currency,
  total,
  saving,
  onCapture,
}: {
  snapshots: readonly Snapshot[];
  currency: Snapshot['currency'];
  total: string | null;
  saving: boolean;
  onCapture: (snapshot: Snapshot) => Promise<boolean>;
}) {
  const { t } = useLanguage();
  const [months, setMonths] = useState(6);
  const [result, setResult] = useState<boolean>();
  const start = cutoff(months);
  const items = snapshots.filter((item) => item.currency === currency && item.at >= start).sort((a, b) => a.at - b.at);
  async function capture() {
    if (total === null || saving) return;
    setResult(undefined);
    setResult(await onCapture({ currency, total, at: Date.now() }));
  }
  return (
    <section class="mt-6 card border border-base-300 bg-base-200" aria-labelledby="history-title">
      <div class="card-body">
        <h3 class="text-lg font-semibold" id="history-title">
          {t.historyTitle} · {currency}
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
        <div class="flex flex-wrap items-center gap-3">
          <button type="button" disabled={saving || total === null} onClick={capture} class="btn btn-outline btn-primary">
            <Camera size={18} />
            {t.capture}
          </button>
          <span role="status">{result === undefined ? '' : result ? t.captured : t.captureFailed}</span>
        </div>
      </div>
    </section>
  );
}
