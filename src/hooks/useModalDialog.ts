import type { RefObject } from 'preact';
import { useEffect } from 'preact/hooks';

export function useModalDialog(open: boolean, dialogRef: RefObject<HTMLDialogElement | null>, fallbackFocusRef: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    if (!open) {
      return;
    }

    const previous = document.activeElement;
    const modal = dialogRef.current;
    modal?.showModal();

    return () => {
      modal?.close();

      if (previous instanceof HTMLElement && previous.isConnected) {
        previous.focus();
      } else {
        fallbackFocusRef.current?.focus();
      }
    };
  }, [open, dialogRef, fallbackFocusRef]);
}
