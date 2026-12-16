import type { ComponentChildren } from 'preact';
import { ChevronRight } from 'lucide-preact';

interface MetadataRowProps {
  title: ComponentChildren;
  description?: ComponentChildren;
  onClick: () => void;
  rightContent?: ComponentChildren;
  'data-rate-code'?: string;
  'aria-haspopup'?: 'dialog';
}

export function MetadataRow({ title, description, onClick, rightContent = <ChevronRight size={18} aria-hidden="true" />, ...attributes }: MetadataRowProps) {
  return (
    <li>
      <button
        {...attributes}
        type="button"
        class="flex w-full items-center gap-3 p-4 text-left hover:bg-base-300 focus-visible:outline focus-visible:outline-primary"
        onClick={onClick}
      >
        <span class="min-w-0 flex-1 wrap-anywhere">
          <span class="block font-semibold">{title}</span>
          {description && <span class="block text-sm text-base-content/65">{description}</span>}
        </span>
        <span class="flex max-w-[45%] shrink-0 items-center justify-end gap-3 text-right">{rightContent}</span>
      </button>
    </li>
  );
}
