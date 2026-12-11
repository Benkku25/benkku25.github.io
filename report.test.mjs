import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {history,inspect,readReport} from './report.mjs';
const raw=readFileSync(new URL('./pilot-report.json',import.meta.url),'utf8');
const pilot=readReport(raw);
test('trace follows the same recovered ID through replay and confirmation',()=>{
  const trace=history(pilot,'R-101');
  assert.equal(trace.length,13);
  assert.deepEqual(trace.slice(8,11).map(x=>x[1]),Array(3).fill(pilot.bookings[0].booking_id));
  assert.equal(inspect(pilot).matched_minor,54000);
  assert.equal(history(pilot,'R-105')[0][0],'Policy H-02');
});
for(const [fault,issue] of [['amount','amount_mismatch'],['duplicate','multiple_invoices'],['missing','missing_invoice']]){
  test(fault+' triggers a hold without mutating the source',()=>{
    const result=inspect(pilot,fault);
    assert.equal(result.status,'review');
    assert.ok(result.exceptions[0].issues.includes(issue));
    assert.equal(inspect(pilot).status,'matched');
    assert.deepEqual(pilot,JSON.parse(raw));
  });
}
test('decline can lead to an empty report',()=>{
  const empty={...pilot,invoices:[],bookings:[],events:[{request_id:'R-1',type:'declined'}]};
  assert.equal(inspect(readReport(JSON.stringify(empty))).status,'empty');
});
test('reject invalid IDs, empty events and fractional amounts',()=>{
  for(const bad of [{events:[]},{events:[{request_id:null}]},{invoices:[{...pilot.invoices[0],amount_minor:3.4}]}]){
    assert.throws(()=>readReport(JSON.stringify({...pilot,...bad})));
  }
});
