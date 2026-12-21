import { CircleAlert } from 'lucide-preact';

export function UnavailableCurrencyHint({ reason }: { reason: string }) {
  return (
    <span class="tooltip tooltip-left shrink-0 text-warning" data-tip={reason} title={reason} aria-label={reason}>
      <CircleAlert size={18} aria-hidden="true" />
    </span>
  );
}
