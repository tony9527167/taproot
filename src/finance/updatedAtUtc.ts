const updatedAtUtcPattern = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/;

/** Validates the shared `YYYY-MM-DD HH:MM:SS` UTC timestamp used by bundled and online rate catalogs. */
export function validateUpdatedAtUtc(value: unknown): string {
  if (typeof value !== 'string' || !updatedAtUtcPattern.test(value)) {
    throw new Error('Invalid exchange rate update timestamp.');
  }

  const timestamp = new Date(`${value.slice(0, 10)}T${value.slice(11)}Z`);
  if (Number.isNaN(timestamp.getTime()) || timestamp.toISOString().slice(0, 19).replace('T', ' ') !== value) {
    throw new Error('Invalid exchange rate update timestamp.');
  }

  return value;
}

export function formatUpdatedAtUtc(date: Date): string {
  return date.toISOString().slice(0, 19).replace('T', ' ');
}
