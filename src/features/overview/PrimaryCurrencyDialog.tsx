import { useEffect, useRef } from 'preact/hooks';

import { PrimaryCurrencyPicker } from '@/features/settings/components/PrimaryCurrencyPicker';
import { useLanguage } from '@/i18n/language';
import type { BuiltinFiatCurrency } from '@/models/assetCurrency';

interface PrimaryCurrencyDialogProps {
  value: BuiltinFiatCurrency;
  onChange: (currency: BuiltinFiatCurrency) => void;
  onClose: () => void;
}

export function PrimaryCurrencyDialog({ value, onChange, onClose }: PrimaryCurrencyDialogProps) {
  const { t } = useLanguage();
  const dialog = useRef<HTMLDialogElement>(null);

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

  return (
    <dialog
      ref={dialog}
      class="modal modal-middle"
      aria-labelledby="primary-currency-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <div class="modal-box bg-base-200">
        <h3 id="primary-currency-title" class="mb-4 text-lg font-semibold">
          {t.primaryCurrency}
        </h3>
        <p class="mb-4 text-sm text-base-content/65">{t.primaryCurrencyHint}</p>
        <PrimaryCurrencyPicker
          value={value}
          onChange={(currency) => {
            onChange(currency);
            onClose();
          }}
        />
        <div class="modal-action">
          <button class="btn" type="button" onClick={onClose}>
            {t.cancel}
          </button>
        </div>
      </div>
    </dialog>
  );
}
