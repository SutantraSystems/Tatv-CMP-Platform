/** Formatting used across the portal and the console: Indian digit grouping and dates in en-IN. */

export const initials = (name = '') =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join('');

const inrFormat = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
const inrFormat2 = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 2, maximumFractionDigits: 2 });
/** ₹ with Indian digit grouping (₹1,20,000). */
export const inr = (n: number, paise = false) => (paise ? inrFormat2 : inrFormat).format(n);

/** ₹ in lakh or crore for large figures, as Indian finance teams read them. */
export function inrShort(n: number): string {
  if (n >= 1e7) return `₹${(n / 1e7).toFixed(2)} Cr`;
  if (n >= 1e5) return `₹${(n / 1e5).toFixed(2)} L`;
  return inr(n);
}

/** Number with Indian digit grouping (1,20,000). */
export const num = (n: number) => n.toLocaleString('en-IN');

/** "12 Nov 2026". */
export const fmtDate = (iso: string) => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

/** "12 Nov 2026, 4:05 pm". */
export const fmtTime = (iso: string) => new Date(iso).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
