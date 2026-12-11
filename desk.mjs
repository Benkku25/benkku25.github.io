// One fictional customer and one calendar. The record survives a page reload.
const database = 'harbans-timbre-desk';
const store = 'sessions';
const key = 'rehearsal';
const prices = Object.freeze({ Birch: 330, Cedar: 540 });

function failure(code, message) {
  return Object.assign(new Error(message), { code });
}

export function newLedger() {
  return {
    version: 0, phase: 'offer', room: 'Birch', rivalTaken: false,
    command: null, booking: null, invoice: null, receipt: null
  };
}

// Replays use the stored command. A retry never asks the calendar for a new booking.
function reserve(ledger, command) {
  if (ledger.receipt) {
    const previous = ledger.command;
    if (previous.id !== command.id || previous.room !== command.room ||
        previous.priceNok !== command.priceNok) {
      throw failure('INVALID', 'The request differs from the recorded reservation.');
    }
    return ledger;
  }
  if (ledger.rivalTaken && command.room === 'Birch') {
    return { ...ledger, phase: 'replacement', room: 'Cedar' };
  }
  const booking = { id: 'B-' + command.id, room: command.room };
  const invoice = { id: 'I-' + command.id, bookingId: booking.id, amountNok: command.priceNok };
  const receipt = { commandId: command.id, bookingId: booking.id, invoiceId: invoice.id };
  return { ...ledger, phase: 'lost', command, booking, invoice, receipt };
}

// The caller sees a projection. In the lost-response exercise only the command ID
// comes back initially, even though the receipt is already in the same transaction.
export function publicState(ledger) {
  const { version, phase, room, rivalTaken, booking, command, receipt } = ledger;
  const state = {
    version, phase, room, rivalTaken, total: booking ? 1 : 0,
    priceNok: command ? command.priceNok : prices[room]
  };
  if (command) state.commandId = command.id;
  if (phase === 'recovered' || phase === 'replayed') Object.assign(state, receipt);
  return state;
}

export function transition(ledger, action, previousState) {
  if (action === 'read') return ledger;
  if (previousState !== undefined && previousState?.version !== ledger.version) {
    throw failure('STALE', 'This desk changed in another tab. Review the latest offer.');
  }
  const { room, phase } = ledger;
  const version = ledger.version + 1;
  const next = { ...ledger, version };
  if (action === 'reset') return { ...newLedger(), version };
  if (action === 'rival' && phase === 'offer') {
    return { ...next, phase: 'taken', rivalTaken: true };
  }
  if (['offer', 'taken', 'replacement'].includes(phase)) {
    if (action === 'decline') return { ...next, phase: 'declined' };
    if (action === 'approve') {
      return reserve(next, { id: 'T-' + version, room, priceNok: prices[room] });
    }
  }
  if (action === 'recover' && phase === 'lost') {
    return { ...next, phase: 'recovered' };
  }
  if (action === 'retry' && (phase === 'recovered' || phase === 'replayed')) {
    const replay = reserve(ledger, ledger.command);
    return phase === 'replayed' ? replay : { ...replay, phase: 'replayed', version };
  }
  throw failure('INVALID', 'That action is unavailable at this stage.');
}

function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(database, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(store);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
  });
}

export async function desk(action, previousState) {
  let db;
  try {
    db = await openDatabase();
    return await new Promise((resolve, reject) => {
      // A read and its write share the same store lock across tabs. Resolve only
      // after commit, since a successful put can still be followed by an abort.
      const tx = db.transaction(store, action === 'read' ? 'readonly' : 'readwrite');
      const records = tx.objectStore(store);
      const read = records.get(key);
      let result, cause;
      tx.oncomplete = () => resolve(result);
      tx.onabort = () => reject(cause || tx.error);
      read.onsuccess = () => {
        try {
          const original = read.result ?? newLedger();
          const updated = transition(original, action, previousState);
          result = publicState(updated);
          if (original !== updated) records.put(updated, key);
        } catch (error) {
          cause = error;
          tx.abort();
        }
      };
    });
  } catch (error) {
    if (error?.code === 'STALE' || error?.code === 'INVALID') throw error;
    throw failure('STORAGE', 'Browser storage is unavailable. Allow local site data and retry.');
  } finally {
    db?.close();
  }
}
