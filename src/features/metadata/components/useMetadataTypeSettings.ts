import { useEffect, useRef, useState } from 'preact/hooks';

import { useModalDialog } from '@/hooks/useModalDialog';
import { useTransientNotice } from '@/hooks/useTransientNotice';
import type { Messages } from '@/i18n/i18n';
import { useLanguage } from '@/i18n/language';
import type { AssetTypeGroup } from '@/models/customAssetType';

export type MetadataSource = 'custom' | 'online' | 'builtin';

interface MetadataEntry {
  id: string;
  displayName: string;
}

export interface MetadataDialogMode {
  source?: MetadataSource;
  existing: boolean;
  deleting: boolean;
}

export function metadataDialogTitle(t: Messages, singularName: string, { source, existing, deleting }: MetadataDialogMode): string {
  if (deleting) {
    return t.delete;
  }
  if (source !== 'custom') {
    return singularName;
  }
  return existing ? t.edit : t.add;
}

interface Options<T extends MetadataEntry> {
  entries: readonly T[];
  saving: boolean;
  onSave: (entries: readonly T[]) => Promise<boolean>;
  isInUse: (entry: T) => boolean;
  nameRequired: string;
  saveFailed: string;
  saved: string;
}

function useMetadataTypeDialog<T extends MetadataEntry>(saving: boolean) {
  const [selection, setSelection] = useState<{ draft: T; source: MetadataSource } | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const working = useRef(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const busy = saving || pending;

  useEffect(() => {
    heading.current?.focus();
  }, []);
  useModalDialog(selection !== null, dialog, heading);

  function close() {
    if (saving || working.current) {
      return;
    }
    setSelection(null);
    setDeleting(false);
    setError('');
  }

  function open(draft: T, source: MetadataSource = 'custom') {
    if (saving || working.current) {
      return;
    }
    setSelection({ draft: { ...draft }, source });
    setDeleting(false);
    setError('');
  }

  function change(draft: T) {
    setSelection((current) => current && { ...current, draft });
    setError('');
  }

  function cancel() {
    if (saving || working.current) {
      return;
    }
    if (deleting) {
      setDeleting(false);
    } else {
      close();
    }
  }

  return { selection, setSelection, deleting, setDeleting, error, setError, setPending, working, dialog, heading, busy, close, open, change, cancel };
}

export function useMetadataTypeSettings<T extends MetadataEntry>({ entries, saving, onSave, isInUse, nameRequired, saveFailed, saved }: Options<T>) {
  const state = useMetadataTypeDialog<T>(saving);
  const [query, setQuery] = useState('');
  const [notice, setNotice] = useState('');
  const draft = state.selection?.draft ?? null;
  const source = state.selection?.source;
  const inUse = draft !== null && isInUse(draft);
  const existing = draft !== null && entries.some((entry) => entry.id === draft.id);

  useTransientNotice(notice, setNotice);

  async function persist(remove = false) {
    if (!draft || source !== 'custom' || state.busy || state.working.current || (remove && inUse)) {
      return;
    }
    if (!remove && !draft.displayName.trim()) {
      state.setError(nameRequired);
      return;
    }

    const next = entries.filter((entry) => entry.id !== draft.id);
    if (!remove) {
      next.push({ ...draft, displayName: draft.displayName.trim() });
    }
    state.working.current = true;
    state.setPending(true);
    state.setError('');

    try {
      if (await onSave(next)) {
        state.setSelection(null);
        state.setDeleting(false);
        setNotice(saved);
      } else {
        state.setDeleting(false);
        state.setError(saveFailed);
      }
    } catch {
      state.setDeleting(false);
      state.setError(saveFailed);
    } finally {
      state.working.current = false;
      state.setPending(false);
    }
  }

  return { ...state, draft, source, inUse, existing, query, setQuery, notice, persist };
}

export type MetadataTypeSettingsState<T extends MetadataEntry> = ReturnType<typeof useMetadataTypeSettings<T>>;

export function useMetadataTypeGroupNames(): Record<AssetTypeGroup, string> {
  const { t } = useLanguage();
  return { liquid: t.groupLiquid, market: t.groupMarket, tangible: t.groupTangible, other: t.other };
}
