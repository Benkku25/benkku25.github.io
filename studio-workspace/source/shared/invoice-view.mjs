import { reconcile } from './invoice.mjs';

export function invoiceView(report, id, simulated = false) {
  const booking = report.bookings.find(row => row.booking_id === id);
  if (!booking) return null;
  const invoices = report.invoices.filter(row => row.booking_id === id);
  const original = invoices.length === 1 ? invoices[0] : null;
  const eligible = original !== null && Number.isSafeInteger(original.amount_minor + 1);
  const invoice = simulated && eligible ? { ...original, amount_minor: original.amount_minor + 1 } : original;
  const batch = invoice !== original ? {
    ...report, invoices: report.invoices.map(row => row === original ? invoice : row),
  } : report;
  // Check the whole batch so duplicate request and invoice IDs stay visible.
  const result = reconcile(batch);
  const issues = result.exceptions.find(row => row.booking_id === id)?.issues ?? [];
  return { booking, invoice, issues, eligible, matched: issues.length === 0 };
}
