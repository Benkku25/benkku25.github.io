export const rooms = ['Birch', 'Cedar'];
export const slots = ['10:00', '13:00', '16:00'];
export const MAX_REPORT_BYTES = 128 * 1024;
export const MAX_RECEIPT_BYTES = 1024;

const uuid = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/u;
const bookingId = /^[a-f0-9]{32}$/u;
const requestId = /^[A-Z0-9-]{1,48}$/u;
const booked = (row) => row && typeof row.booking_id === 'string' && row.booking_id.length === 32 &&
  bookingId.test(row.booking_id) && typeof row.request_id === 'string' &&
  requestId.test(row.request_id) && !/\s/u.test(row.request_id) &&
  ['Juniper', ...rooms].includes(row.room) && slots.includes(row.slot) &&
  row.currency === 'NOK' && Number.isSafeInteger(row.amount_minor) && row.amount_minor > 0;

export function readSnapshot(report) {
  if (report?.schema !== 'timbre.pilot.v1' || !Array.isArray(report.bookings) ||
      !Array.isArray(report.events) || !report.bookings.every(booked)) {
    throw new Error('Choose a Timbre pilot or recovered-confirmation report with supported booking rows.');
  }
  const bookings = report.bookings.map(({ booking_id, request_id, room, slot, amount_minor }) =>
    ({ booking_id, request_id, room, slot, amount_minor }));
  if (new Set(bookings.map(row => row.booking_id)).size !== bookings.length ||
      new Set(bookings.map(row => row.request_id)).size !== bookings.length) {
    throw new Error('The report repeats a booking or request ID.');
  }
  if (!bookings.length) throw new Error('This report has no confirmed bookings to review.');
  const occupied = report.events.filter(row => row?.type === 'competing_booking');
  if (occupied.some(row => !['Juniper', ...rooms].includes(row.room) || !slots.includes(row.slot))) {
    throw new Error('The report contains an invalid competing reservation.');
  }
  return { bookings, occupied: occupied.map(({ room, slot }) => ({ room, slot })) };
}

export function destinationIssue(snapshot, booking, room, slot) {
  if (!rooms.includes(room) || !slots.includes(slot)) return 'Choose a supported room and time.';
  if (room === booking.room && slot === booking.slot) return 'Choose a different room or start time.';
  if ([...snapshot.bookings.filter(row => row.booking_id !== booking.booking_id), ...snapshot.occupied]
      .some(row => row.room === room && row.slot === slot)) return 'This slot is occupied in the source report.';
  return '';
}

export function proposalLine(snapshot, booking, room, slot, id) {
  const issue = destinationIssue(snapshot, booking, room, slot);
  if (issue) throw new Error(issue);
  if (typeof id !== 'string' || id.length !== 36 || !uuid.test(id)) throw new Error('Invalid proposal ID.');
  return ['timbre-change-v1', id, booking.booking_id, booking.request_id, booking.room, booking.slot,
    booking.amount_minor, room, slot].join('\t');
}

export function reviewOutcome(text, proposal) {
  const line = text.replace(/\r?\n$/u, '');
  const separator = line.indexOf('\t');
  const status = line.slice(0, separator);
  if (!['approved', 'declined', 'outdated'].includes(status) || line.slice(separator + 1) !== proposal) {
    throw new Error('This decision file does not match the current proposal.');
  }
  return status;
}
