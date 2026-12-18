import type { ComponentChildren } from 'preact';

export function MetadataSection({ title, children, count }: { title: string; children: ComponentChildren; count: number }) {
  if (!count) {
    return null;
  }
  return (
    <section class="mb-6">
      <div class="mb-2 flex items-center justify-between gap-3 text-sm text-base-content/65">
        <h3 class="font-semibold">{title}</h3>
        <span>{count}</span>
      </div>
      <ul class="divide-y divide-base-300 overflow-hidden rounded-box border border-base-300 bg-base-200">{children}</ul>
    </section>
  );
}
