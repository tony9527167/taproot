import { useEffect, useRef, useState } from 'preact/hooks';
import { useLanguage } from '../../../i18n/language';
import { useOnlineMetadata } from '../../../onlineMetadata/context';
import { metadataUrl, type MetadataKind } from '../../../onlineMetadata/model';

export function MetadataSourceDialog({ kind, onClose }: { kind: MetadataKind | 'all'; onClose: () => void }) {
  const { t } = useLanguage();
  const { config, configure } = useOnlineMetadata();
  const [url, setUrl] = useState(kind === 'all' ? config.url : config.sources[kind].url);
  const [enabled, setEnabled] = useState(kind === 'all' || config.sources[kind].enabled);
  const [error, setError] = useState('');
  const dialog = useRef<HTMLDialogElement>(null);
  const label = kind === 'all' ? t.allMetadata : t[kind];

  useEffect(() => {
    const previous = document.activeElement;
    const modal = dialog.current;
    modal?.showModal();
    return () => {
      modal?.close();
      if (previous instanceof HTMLElement && previous.isConnected) {
        previous.focus();
      }
    };
  }, []);

  function save() {
    let normalized: string;
    try {
      normalized = metadataUrl(url);
    } catch {
      setError(t.metadataInvalidUrl);
      return;
    }
    const next = kind === 'all' ? { ...config, url: normalized } : { ...config, sources: { ...config.sources, [kind]: { url: normalized, enabled } } };
    if (configure(next)) {
      onClose();
    } else {
      setError(t.metadataStorageFailed);
    }
  }

  return (
    <dialog
      ref={dialog}
      class="modal modal-middle"
      aria-labelledby="source-dialog-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <form
        class="modal-box bg-base-200"
        onSubmit={(event) => {
          event.preventDefault();
          save();
        }}
      >
        <h3 id="source-dialog-title" class="mb-4 text-lg font-semibold">
          {label}
        </h3>
        {kind !== 'all' && (
          <label class="mb-4 flex items-center justify-between gap-3">
            <span>{t.metadataEnabled}</span>
            <input class="toggle toggle-primary" type="checkbox" checked={enabled} onChange={(event) => setEnabled(event.currentTarget.checked)} />
          </label>
        )}
        <label class="fieldset">
          <span class="fieldset-label">{t.metadataUrl}</span>
          <input
            autoFocus
            class="input w-full"
            type="url"
            value={url}
            placeholder="https://example.com/metadata.json"
            aria-describedby="source-hint"
            onInput={(event) => {
              setUrl(event.currentTarget.value);
              setError('');
            }}
          />
        </label>
        <p id="source-hint" class="mt-3 text-sm text-base-content/65">
          {t.metadataUrlHint}
        </p>
        {error && (
          <p class="mt-3" role="alert">
            {error}
          </p>
        )}
        <div class="modal-action">
          <button class="btn" type="button" onClick={onClose}>
            {t.cancel}
          </button>
          <button class="btn btn-primary" type="submit">
            {t.save}
          </button>
        </div>
      </form>
    </dialog>
  );
}
