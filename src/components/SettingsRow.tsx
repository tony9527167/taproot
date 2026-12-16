import type { ComponentChildren, ComponentType, Ref } from 'preact';
import { Check, ChevronRight } from 'lucide-preact';

interface SettingsRowProps {
  icon?: ComponentType<{ size: number; 'aria-hidden': 'true' }>;
  leadingContent?: ComponentChildren;
  label: ComponentChildren;
  description?: ComponentChildren;
  'data-rate-code'?: string;
  'aria-haspopup'?: 'dialog';
  value?: ComponentChildren;
  disabled?: boolean;
  selected?: boolean;
  onClick: () => void;
  ref?: Ref<HTMLButtonElement>;
}

export function SettingsRow({ icon: Icon, leadingContent, label, description, value, disabled, selected, onClick, ref, ...attributes }: SettingsRowProps) {
  return (
    <button
      {...attributes}
      ref={ref}
      class="flex w-full items-center gap-3 p-4 text-left hover:bg-base-300 focus-visible:outline focus-visible:outline-primary disabled:opacity-50"
      type="button"
      disabled={disabled}
      aria-pressed={selected}
      onClick={onClick}
    >
      {(Icon || leadingContent != null) && (
        <span class="flex h-5 w-5 shrink-0 items-center justify-center" aria-hidden="true">
          {Icon ? <Icon size={20} aria-hidden="true" /> : leadingContent}
        </span>
      )}
      <span class="min-w-0 flex-1 wrap-anywhere">
        <span class="block">{label}</span>
        {description && <span class="block text-sm text-base-content/65">{description}</span>}
      </span>
      {value != null && <span class="min-w-0 text-right text-sm text-base-content/65 wrap-anywhere">{value}</span>}
      {selected === undefined ? (
        <ChevronRight size={18} class="shrink-0" aria-hidden="true" />
      ) : (
        <span class="w-4 shrink-0">{selected && <Check size={16} aria-hidden="true" />}</span>
      )}
    </button>
  );
}
