import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {api} from '../service.mjs';
import {change,empty,metrics} from '../shift.mjs';
const schema=readFileSync(new URL('../drizzle/0000_desks.sql',import.meta.url),'utf8');
const action={type:'intake',intake:{schema:'timbre.intake.v1',people:4,start:'10:00',stepFree:true,source:'manual'}};
function init(){
  const db=new DatabaseSync(':memory:');db.exec(schema);
  const env={DB:{prepare(query){const q=db.prepare(query);return {bind(...params){
    return {first:async()=>q.get(...params),run:async()=>({meta:q.run(...params)})}}}}}};
  return async(owner,body,origin='https://desk.test')=>{
    const headers={'content-type':'application/json',origin};
    if(owner)headers['oai-authenticated-user-id']=owner;
    const request=new Request('https://desk.test/api/desk',{method:body?'POST':'GET',headers,body:JSON.stringify(body)});
    const res=await api(request,env);
    assert.equal(res.headers.get('cache-control'),'no-store');
    return {status:res.status,body:await res.json()};
  };
}
test('identity comes from hosting, two accounts have separate trial histories',async()=>{
  const call=init();
  assert.equal((await call(null)).status,401);
  assert.equal((await call(null,{revision:0,action})).status,401);
  assert.equal((await call('a',{revision:0,action},'https://other.test')).status,403);
  assert.equal((await call('a',{revision:0,action})).status,200);
  assert.deepEqual((await call('b')).body,empty());
  assert.equal((await call('a')).body.active.state.stage,'quote');
});
test('racing writes have one winner, revision prevents old approvals after clearing',async()=>{
  const call=init();
  for(const cmd of [{revision:0,action},{revision:1,action:{type:'approve',version:1}}]){
    const replies=await Promise.all([call('a',cmd),call('a',cmd)]);
    assert.deepEqual(replies.map(x=>x.status).sort(),[200,409]);
  }
  assert.equal((await call('a',{revision:2,action:{type:'clear'}})).status,200);
  assert.equal((await call('a',{revision:0,action})).status,409);
  assert.equal((await call('a')).body.active,null);
});
test('a single durable quote, reply loss, recovery, replay and held invoice survive reopening',async()=>{
  const call=init();let revision=0;
  const update=async a=>{
    const r=await call('a',{revision,action:a});assert.equal(r.status,200);
    revision=r.body.revision;return r.body.active;
  };
  assert.equal((await call('a',{revision,action:{...action,memo:'unsolicited'}})).status,400);
  await update(action);await update({type:'approve',version:1});await update({type:'conflict'});
  assert.equal((await call('a',{revision,action:{type:'approve',version:1}})).status,400);
  await update({type:'approve',version:2});
  const book={type:'book',version:2,lost:true};
  const committed=await update(book);assert.equal(committed.state.stage,'recover');
  const saved=(await call('a')).body.active;assert.deepEqual(saved,committed);
  const recovered=await update({type:'recover'});
  assert.deepEqual(await update(book),recovered);
  const held=await update({type:'invoice',mode:'stale'});
  assert.equal(held.handoff.recordedOre,held.handoff.invoiceOre);
  assert.notEqual(held.handoff.invoiceOre,held.handoff.approvedOre);
  assert.equal((await call('a',{revision,action:{type:'close'}})).status,400);
  await update({type:'correct'});const closed=await update({type:'close'});
  assert.equal(closed.handoff.bookingId,committed.state.booking.id);
  assert.equal(closed.handoff.invoiceOre,54000);
  assert.equal(closed.journal.length,9);
  await update({type:'next'});
  const persisted=(await call('a')).body;
  assert.equal(persisted.active,null);assert.deepEqual(persisted.past[0],closed);
  assert.deepEqual(metrics(persisted),{runs:1,closed:1,booked:1,declined:0,corrections:1,changed:1,recovered:1,held:0,exposedOre:21000,closedOre:54000});
});
test('trial retention covers 20 runs, excludes declines from revenue',()=>{
  let session=empty();
  for(let j=0;j<25;j++){
    const ctx={id:j.toString(16).padStart(8,'0').toUpperCase(),now:new Date().toISOString()};
    session=change(session,action,ctx);session=change(session,{type:'decline'},ctx);
    if(j!==24)session=change(session,{type:'next'},ctx);
  }
  const m=metrics(session);
  assert.equal(m.runs,20);assert.equal(m.closedOre,0);assert.equal(m.declined,20);
});
