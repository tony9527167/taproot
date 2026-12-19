/** Truncate a nonnegative catalog rate for display without changing its stored precision. */
export function formatBuiltinRate(rate: string, maximumFractionDigits: number): string {
  const [whole, fraction = ''] = rate.split('.');
  if (fraction.length <= maximumFractionDigits) {
    return rate;
  }

  const displayedFraction = fraction.slice(0, maximumFractionDigits).replace(/0+$/, '');

  return whole + (displayedFraction ? '.' + displayedFraction : '');
}
