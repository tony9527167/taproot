const CRYPTO_DIRECTORY = '/crypto-icons/';
const FALLBACK_ICON = 'generic';
const TICKER_CODE = /^[a-z0-9]{1,14}$/;

/** Local asset path for a cryptocurrency ticker, or the generic fallback. */
export function cryptoIconSource(code: string): string {
  const normalized = code.toLowerCase();
  return TICKER_CODE.test(normalized) ? `${CRYPTO_DIRECTORY}${normalized}.svg` : `${CRYPTO_DIRECTORY}${FALLBACK_ICON}.svg`;
}

/** Circular token icon from the crypto-icons asset set. */
export function CryptoIcon({ code, class: className }: { code: string; class?: string }) {
  return (
    <img
      src={cryptoIconSource(code)}
      alt=""
      aria-hidden="true"
      class={className}
      onError={(event) => {
        const image = event.currentTarget;
        const fallback = cryptoIconSource(FALLBACK_ICON);
        if (image.getAttribute('src') !== fallback) {
          image.src = fallback;
        }
      }}
    />
  );
}
