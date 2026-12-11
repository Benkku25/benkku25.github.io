import { reconcile } from './invoice.mjs';
import { nok } from './money.mjs';

const keys = ['schema', 'bookingId', 'room', 'start', 'approvedOre', 'recordedOre', 'invoiceOre', 'invoiceId'];
const prefix = '#handoff=';

function validate(raw) {
  if (raw?.schema !== 'timbre.handoff.v1' || Object.keys(raw).length !== keys.length ||
      !keys.every(key => Object.hasOwn(raw, key)) ||
      typeof raw.bookingId !== 'string' || !/^B-[0-9A-F]{8}$/.test(raw.bookingId) ||
      raw.invoiceId !== 'I-' + raw.bookingId.slice(2) ||
      !['10:00', '13:00'].includes(raw.start) || !['Birch', 'Cedar'].includes(raw.room) ||
      raw.approvedOre !== (raw.room === 'Birch' ? 33000 : 54000) ||
      ![raw.recordedOre, raw.invoiceOre].every(v => Number.isSafeInteger(v) && v >= 0 && v <= 99999999)) {
    throw Error('Invalid synthetic handoff.');
  }
  return raw;
}

// Hash values never enter server requests. Links, downloaded files and fields
// are unsigned, so even a matching comparison grants no authority to invoice.
function toBase64url(bytes) {
  return btoa(bytes).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}

export function encodeHandoff(record) {
  // The schema permits only ASCII and integer amounts.
  return prefix + toBase64url(JSON.stringify(validate(record)));
}

export function readHandoff(hash, expected = false) {
  if (!expected && ['', '#workspace', '#invoice-panel'].includes(hash)) {
    return { record: null, error: false };
  }
  try {
    if (!hash.startsWith(prefix) || hash.length > 1024) throw Error();
    const token = hash.slice(prefix.length);
    if (!/^[a-zA-Z0-9_-]+$/.test(token)) throw Error();
    const bytes = atob(token.replaceAll('-', '+').replaceAll('_', '/'));
    const text = new TextDecoder('utf-8', {fatal:true}).decode(Uint8Array.from(bytes, c => c.charCodeAt(0)));
    const record = validate(JSON.parse(text));
    // Allow formatted JSON while rejecting duplicate keys and noncanonical
    // base64url. No valid string in this schema contains whitespace.
    if (text.replace(/[ \r\n\t]/g, '') !== JSON.stringify(record) ||
        toBase64url(bytes) !== token) throw Error();
    return { record, error:false };
  } catch {
    return { record:null, error:true };
  }
}

export function compareHandoff(input) {
  const item = validate(input);
  // Adapt one register row and one invoice to the same pairwise checker as
  // the original export. There is no customer identity in this projection.
  const common = {booking_id:item.bookingId, currency:'NOK', customer_id:'SYNTHETIC'};
  const pair = reconcile({
    schema:'timbre.pilot.v1', events:[],
    bookings:[{...common, request_id:item.bookingId, room:item.room, slot:item.start,
      amount_minor:item.recordedOre}],
    invoices:[{...common, invoice_id:item.invoiceId, amount_minor:item.invoiceOre}]
  });
  const rowsAgree = pair.status === 'matched';
  const matched = rowsAgree && item.invoiceOre === item.approvedOre;
  const delta = item.invoiceOre - item.approvedOre;
  const reason = matched ? 'The register and invoice both match the approved quote.'
    : rowsAgree ? 'Both rows agree, but they differ from the approved quote.'
    : 'The register and invoice disagree. Check both against the approved quote.';
  return {
    matched, rowsAgree, reason,
    difference: delta === 0 ? 'Invoice equals quote' : nok(Math.abs(delta)) + (delta < 0 ? ' below quote' : ' above quote'),
    matchedOre: matched ? pair.matched_minor : 0,
  };
}
