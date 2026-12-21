import { useEffect, useRef } from 'preact/hooks';

/** Restore the entry button when returning from its page, including browser history. */
export function useRouteFocus(active: boolean) {
  const button = useRef<HTMLButtonElement>(null);
  const wasActive = useRef(active);

  useEffect(() => {
    if (wasActive.current && !active) {
      button.current?.focus();
    }

    wasActive.current = active;
  }, [active]);

  return button;
}
