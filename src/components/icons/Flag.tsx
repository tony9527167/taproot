const FLAG_DIRECTORY = '/flags/';
const FALLBACK_FLAG = 'globe';
const TWO_LETTER_CODE = /^[a-z]{2}$/;

/** Local asset path for a two-letter region code, or the globe fallback. */
export function flagSource(code: string): string {
  const normalized = code.toLowerCase();
  return TWO_LETTER_CODE.test(normalized) ? `${FLAG_DIRECTORY}${normalized}.svg` : `${FLAG_DIRECTORY}${FALLBACK_FLAG}.svg`;
}

/** Circular country flag from the circle-flags asset set. */
export function Flag({ code, class: className }: { code: string; class?: string }) {
  return (
    <img
      src={flagSource(code)}
      alt=""
      aria-hidden="true"
      class={className}
      onError={(event) => {
        const image = event.currentTarget;
        const fallback = flagSource(FALLBACK_FLAG);
        if (image.getAttribute('src') !== fallback) {
          image.src = fallback;
        }
      }}
    />
  );
}
