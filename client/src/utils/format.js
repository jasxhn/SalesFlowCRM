// ₹ with Indian grouping, e.g. ₹4,16,100
export function formatINR(value) {
  return Number(value || 0).toLocaleString('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  });
}

// plain number with Indian grouping, e.g. 1,25,000
export function formatNumber(value) {
  return Number(value || 0).toLocaleString('en-IN');
}

// SQLite gives "2026-06-11 10:21:57" (UTC). Show it as "11 Jun 2026"
export function formatDate(value) {
  if (!value) return '';
  const d = new Date(String(value).replace(' ', 'T') + 'Z');
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}