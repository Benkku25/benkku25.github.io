import assert from 'node:assert/strict';
import test from 'node:test';
import { compareHandoff, encodeHandoff, readHandoff } from './handoff.mjs';

const original = {
  schema: 'timbre.handoff.v1', bookingId: 'B-1A2B3C4D', room: 'Cedar', start: '10:00',
  approvedOre: 54000, recordedOre: 54000, invoiceOre: 54000, invoiceId: 'I-1A2B3C4D'
};
const link = json => '#handoff=' + Buffer.from(JSON.stringify(json)).toString('base64url');

test('only the bare workspace and its accessibility anchors select the sample', () => {
  for (const hash of ['', '#workspace', '#invoice-panel']) {
    assert.deepEqual(readHandoff(hash), {record:null,error:false});
    assert.deepEqual(readHandoff(hash,true), {record:null,error:true});
  }
  for (const hash of ['#handoff=', '#handoff=***', '#handoff=ew', '#handoff=YQ', '#handof=x',
    link(original)+'=', '#handoff='+'a'.repeat(1025), '#handoff=_w']) {
    assert.deepEqual(readHandoff(hash), {record:null,error:true});
  }
});

test('both room prices, start times and exact booking IDs survive the link', () => {
  for (const [room, amount] of [['Birch',33000], ['Cedar',54000]]) {
    for (const start of ['10:00','13:00']) {
      const record = {...original,room,start,approvedOre:amount,recordedOre:amount,invoiceOre:amount};
      const hash = link(record);
      assert.equal(encodeHandoff(record),hash);
      assert.deepEqual(readHandoff(hash,true),{record,error:false});
      const comparison = compareHandoff(record);
      assert.equal(comparison.matched,true);
      assert.equal(comparison.matchedOre,amount);
    }
  }
});

test('review holds two agreeing stale rows and the one-øre discrepancy', () => {
  for (const [recordedOre, invoiceOre, agree, difference] of [
    [33000,33000,true,'NOK 210.00 below quote'],
    [54000,54001,false,'NOK 0.01 above quote'],
    [54001,54000,false,'Invoice equals quote']
  ]) {
    const raw = {...original,recordedOre,invoiceOre};
    const before = JSON.stringify(raw);
    const result = compareHandoff(readHandoff(link(raw),true).record);
    assert.equal(result.rowsAgree,agree);
    assert.equal(result.matched,false);
    assert.equal(result.matchedOre,0);
    assert.equal(result.difference,difference);
    assert.equal(JSON.stringify(raw),before);
  }
});

test('invalid snapshots do not become unrelated recorded bookings', () => {
  for (const change of [{schema:'v2'}, {bookingId:'B-VALID'}, {invoiceId:'I-ABCDEF01'},
    {customer:'private'}, {room:'Other'}, {start:'16:00'}, {approvedOre:33000},
    {recordedOre:null}, {invoiceOre:-1}, {invoiceOre:'54000'}, {invoiceOre:3.1},
    {invoiceOre:100000000}, {invoiceId:undefined}]) {
    const row = {...original,...change};
    assert.deepEqual(readHandoff(link(row)),{record:null,error:true});
    assert.throws(() => compareHandoff(row));
  }
});

test('a formatted JSON snapshot is valid, duplicate price keys are ambiguous', () => {
  const pretty = JSON.stringify(original,null,2);
  const token = text => '#handoff=' + Buffer.from(text).toString('base64url');
  assert.deepEqual(readHandoff(token(pretty)).record, original);
  assert.equal(readHandoff(token(pretty.replace('{', '{"approvedOre":33000,'))).error,true);
});
