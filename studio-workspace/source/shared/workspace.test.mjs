import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { invoiceView } from './invoice-view.mjs';
import { destinationIssue, readSnapshot } from './scheduling.mjs';
import { bookingId } from './protocol.mjs';

const report = JSON.parse(readFileSync(new URL('pilot-report.json', import.meta.url), 'utf8'));
const id = report.bookings[0].booking_id;

test('the two panels select the same recorded booking without rewriting the export', () => {
  const snapshot = readSnapshot(report);
  const booking = snapshot.bookings[0];
  assert.equal(booking.booking_id, id);
  assert.ok(bookingId(id));
  assert.equal(booking.amount_minor, 54000);
  assert.match(destinationIssue(snapshot, booking, 'Birch', '10:00'), /occupied/);
  const original = JSON.stringify(report);
  assert.equal(invoiceView(report, id).matched, true);
  const copy = invoiceView(report, id, true);
  assert.equal(copy.invoice.amount_minor, 54001);
  assert.deepEqual(copy.issues, ['amount_mismatch']);
  assert.equal(copy.matched, false);
  assert.equal(invoiceView(report, id).invoice.amount_minor, 54000);
  assert.equal(JSON.stringify(report), original);
});

test('invalid selections and a wrong customer cannot yield a match', () => {
  assert.equal(invoiceView(report, 'unrecognised'), null);
  const copy = structuredClone(report);
  copy.invoices[0].customer_id = 'WRONG';
  assert.deepEqual(invoiceView(copy, id).issues, ['wrong_customer']);
});

test('checking a selection still detects duplicate identifiers anywhere in the batch', () => {
  const copy = structuredClone(report);
  const other = '1'.repeat(32);
  copy.bookings.push({ ...copy.bookings[0], booking_id: other });
  copy.invoices.push({ ...copy.invoices[0], booking_id: other });
  const selected = invoiceView(copy, id);
  assert.ok(selected.issues.includes('repeated_request'));
  assert.ok(selected.issues.includes('reused_invoice_id'));
  assert.equal(selected.matched, false);
});
