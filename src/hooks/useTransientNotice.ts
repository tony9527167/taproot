import { useEffect } from 'preact/hooks';

export const noticeDurationMs = 5000;

export function useTransientNotice(notice: string, setNotice: (notice: string) => void): void {
  useEffect(() => {
    if (!notice) {
      return;
    }

    const timer = window.setTimeout(() => setNotice(''), noticeDurationMs);

    return () => window.clearTimeout(timer);
  }, [notice, setNotice]);
}
