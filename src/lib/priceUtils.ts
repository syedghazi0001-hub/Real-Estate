/**
 * Parses Pakistani real estate price strings into numeric PKR value.
 * Examples:
 * - "PKR 11.5 Cr" -> 115000000
 * - "4.85 Crore" -> 48500000
 * - "PKR 4.5 Lac / mo" -> 450000
 * - "85 Lakh" -> 8500000
 * - "25000000" -> 25000000
 */
export function parsePkrAmount(input: string): number {
  const s = (input || '').toLowerCase().replace(/,/g, '').trim();
  if (!s) return 0;

  const numMatch = s.match(/(\d+(?:\.\d+)?)/);
  if (!numMatch) return 0;
  const val = Number(numMatch[1]);
  if (!Number.isFinite(val)) return 0;

  if (/\b(arab|billion|bn)\b/.test(s)) return Math.round(val * 1_000_000_000);
  if (/\b(cr|crore|crores)\b/.test(s)) return Math.round(val * 10_000_000);
  if (/\b(lac|lakh|lakhs|lacs)\b/.test(s)) return Math.round(val * 100_000);
  if (/\b(k|thousand|hazar)\b/.test(s)) return Math.round(val * 1_000);

  return Math.round(val);
}

/**
 * Parses a numeric budget entered in Crores (for Sale) or Lacs (for Rent),
 * or parses raw text like "3 Cr", "50 Lac", "25000000".
 */
export function parseBudgetInput(input: string, defaultUnit: 'cr' | 'lac' = 'cr'): number {
  const s = (input || '').toLowerCase().replace(/,/g, '').trim();
  if (!s) return 0;

  // If user explicitly wrote unit (e.g. "50 lac", "3 cr"), use exact parser
  if (/\b(cr|crore|lac|lakh|k|thousand|arab|bn)\b/.test(s)) {
    return parsePkrAmount(s);
  }

  const num = Number(s);
  if (!Number.isFinite(num) || num <= 0) return 0;

  // Big raw number already in PKR
  if (num >= 100_000) return Math.round(num);

  // Small plain number: interpret using context unit (Crores for Sale, Lacs for Rent)
  return defaultUnit === 'lac' ? Math.round(num * 100_000) : Math.round(num * 10_000_000);
}

export function formatShortPkr(amount: number): string {
  if (!Number.isFinite(amount) || amount <= 0) return '';
  if (amount >= 10_000_000) {
    const cr = amount / 10_000_000;
    return `PKR ${Number.isInteger(cr) ? cr : cr.toFixed(2).replace(/\.?0+$/, '')} Cr`;
  }
  if (amount >= 100_000) {
    const lac = amount / 100_000;
    return `PKR ${Number.isInteger(lac) ? lac : lac.toFixed(1).replace(/\.0$/, '')} Lac`;
  }
  return `PKR ${amount.toLocaleString()}`;
}
