const resetNoticeKey = 'taproot.settingsResetNotice';

/**
 * Clear all local storage so a reload restores first-launch defaults.
 * The vault lives in IndexedDB and is intentionally left untouched.
 * Throws so callers can report the specific reason when clearing fails.
 */
export function resetAllSettings(storage: Storage = localStorage): void {
  storage.clear();
}

/** Remember that a reset just happened so the reloaded view can confirm it. */
export function markSettingsReset(): void {
  try {
    sessionStorage.setItem(resetNoticeKey, '1');
  } catch {
    // The notice is optional and must never block the reset.
  }
}

/** Read and clear the one-shot reset notice left for the reloaded view. */
export function consumeSettingsResetNotice(): boolean {
  try {
    if (sessionStorage.getItem(resetNoticeKey) !== '1') {
      return false;
    }
    sessionStorage.removeItem(resetNoticeKey);
    return true;
  } catch {
    return false;
  }
}
