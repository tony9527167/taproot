import type { ComponentChildren, ComponentType, Ref } from 'preact';
import { ChevronRight } from 'lucide-preact';

interface SettingsRowProps {
  icon: ComponentType<{ size: number; 'aria-hidden': 'true' }>;
  label: string;
  value?: ComponentChildren;
  disabled: boolean;
  onClick: () => void;
  ref?: Ref<HTMLButtonElement>;
}

export function SettingsRow({ icon: Icon, label, value, disabled, onClick, ref }: SettingsRowProps) {
  return (
    <button
      ref={ref}
      class="flex w-full items-center gap-3 p-4 text-left hover:bg-base-300 disabled:opacity-50"
      type="button"
      disabled={disabled}
      onClick={onClick}
    >
      <Icon size={20} aria-hidden="true" />
      <span class="flex-1">{label}</span>
      {value != null && <span class="text-sm text-base-content/65">{value}</span>}
      <ChevronRight size={18} aria-hidden="true" />
    </button>
  );
}
