import { test } from 'node:test';
import assert from 'node:assert/strict';
import { desk, newLedger, publicState, transition } from './desk.mjs';

function run(...actions) {
  return actions.reduce((ledger, action) => transition(ledger, action), newLedger());
}

test('a lost response conceals receipt IDs but leaves one complete booking and invoice', () => {
  const before = newLedger();
  const ledger = transition(before, 'approve', publicState(before));
  const lost = publicState(ledger);
  assert.deepEqual(before, newLedger());
  assert.equal(lost.phase, 'lost');
  assert.equal(lost.total, 1);
  assert.equal(lost.priceNok, 330);
  assert.equal(lost.room, 'Birch');
  assert.ok(lost.commandId);
  assert.equal('bookingId' in lost, false);
  assert.equal('invoiceId' in lost, false);
  assert.equal(ledger.invoice.amountNok, 330);
  assert.equal(ledger.invoice.bookingId, ledger.booking.id);
  assert.equal(ledger.receipt.commandId, lost.commandId);
  assert.equal(ledger.receipt.invoiceId, ledger.invoice.id);
});

test('a contested approval asks for a fresh decision before charging a different price', () => {
  const taken = run('rival');
  assert.equal(taken.phase, 'taken');
  assert.equal(taken.room, 'Birch');
  const alternative = transition(taken, 'approve');
  const offer = publicState(alternative);
  assert.equal(offer.phase, 'replacement');
  assert.equal(offer.priceNok, 540);
  assert.equal(offer.room, 'Cedar');
  assert.equal(offer.total, 0);
  assert.equal(alternative.invoice, null);
  const booked = transition(alternative, 'approve', offer);
  assert.equal(booked.booking.room, 'Cedar');
  assert.equal(booked.invoice.amountNok, 540);
  assert.equal(publicState(booked).total, 1);
});

test('recovery after serialization and repeated retries reuse the same durable receipt', () => {
  for (const path of [['approve'], ['rival', 'approve', 'approve']]) {
    const committed = run(...path);
    const restored = JSON.parse(JSON.stringify(committed));
    assert.equal(transition(restored, 'read'), restored);
    const recovered = transition(restored, 'recover');
    const replay = transition(recovered, 'retry');
    assert.equal(recovered.phase, 'recovered');
    assert.equal(replay.phase, 'replayed');
    for (const record of [recovered, replay, transition(replay, 'retry')]) {
      const visible = publicState(record);
      assert.equal(visible.total, 1);
      assert.equal(visible.commandId, committed.command.id);
      assert.equal(visible.bookingId, committed.booking.id);
      assert.equal(visible.invoiceId, committed.invoice.id);
      assert.deepEqual(record.invoice, committed.invoice);
      assert.deepEqual(record.booking, committed.booking);
    }
    assert.deepEqual(transition(replay, 'retry'), replay);
  }
});

test('declining any open offer creates no invoice and stops the transaction', () => {
  for (const offered of [newLedger(), run('rival'), run('rival', 'approve')]) {
    const stopped = transition(offered, 'decline');
    assert.equal(stopped.phase, 'declined');
    assert.equal(publicState(stopped).total, 0);
    assert.equal(stopped.invoice, null);
    assert.equal(stopped.receipt, null);
    assert.throws(() => transition(stopped, 'approve'), { code: 'INVALID' });
  }
});

test('a second tab cannot reuse an outdated approval or undo a later decision', () => {
  const initial = publicState(newLedger());
  for (const changed of [run('rival'), run('approve'), run('approve', 'reset')]) {
    for (const action of ['approve', 'reset', 'decline']) {
      assert.throws(() => transition(changed, action, initial), { code: 'STALE' });
    }
    assert.equal(transition(changed, 'read', initial), changed);
  }
});

test('reset clears only the demo state and does not recycle confirmation IDs', () => {
  const first = run('approve', 'recover');
  const reset = transition(first, 'reset');
  assert.deepEqual(reset, { ...newLedger(), version: first.version + 1 });
  const second = transition(reset, 'approve');
  assert.notEqual(first.command.id, second.command.id);
  assert.notEqual(first.invoice.id, second.invoice.id);
  assert.notEqual(first.booking.id, second.booking.id);
});

test('invalid transitions cannot fabricate receipts or bypass an outstanding recovery', () => {
  for (const action of ['retry', 'recover', 'unknown']) {
    assert.throws(() => transition(newLedger(), action), { code: 'INVALID' });
  }
  for (const action of ['approve', 'decline', 'rival', 'retry']) {
    assert.throws(() => transition(run('approve'), action), { code: 'INVALID' });
  }
});

test('a missing browser database must not report a successful reservation', async () => {
  if (typeof indexedDB === 'undefined') {
    await assert.rejects(desk('approve'), { code: 'STORAGE' });
  }
});
