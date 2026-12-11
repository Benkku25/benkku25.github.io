import test from 'node:test';
import assert from 'node:assert/strict';
import {blank, transition, handoff, parseNote, validateIntake} from './domain.mjs';

const id = '1A2B3C4D';
const now = '2026-12-11T10:00:00.000Z';
const input = {schema:'timbre.intake.v1',people:4,stepFree:true,start:'10:00',source:'manual'};
const call = (s,type,fields={}) => transition(s,{type,...fields},{id,now});
const offer = fields => call(blank(),'intake',{intake:{...input,...fields}});
const approve = q => call(q,'approve',{version:q.quote.version});
const book = (s,lost=false) => call(s,'book',{version:s.quote.version,lost});
const invoice = (s,mode='exact') => call(s,'invoice',{mode});

test('bilingual baseline recognizes explicit facts only', () => {
  for (const [note, people, start, stepFree] of [
    ['We need a room for four at 10:00, step-free access.',4,'10:00',true],
    ['Fire musikere. Trinnfri adkomst kl. 13:00.',4,'13:00',true],
    ['Six musicians at 10:00. Stairs are fine.',6,'10:00',false],
    ['Vi er åtte. Trapper er greit, 10.00.',8,'10:00',false],
    ['We are 3, 13:00, no step-free access needed.',3,'13:00',false],
    ['Vi blir to. 13:00. Trenger ikke trinnfri inngang.',2,'13:00',false],
    ['Room for ４, 10:00 step‑free.',4,'10:00',true],
    ['We’re 6 people at 13:00 and need wheelchair access.',6,'13:00',true],
    ['Vi er 2 personer, uten trapper kl. 10.00.',2,'10:00',true]
  ]) assert.deepEqual(parseNote(note),{people,start,stepFree,review:[]},note);
});

test('ambiguous, missing and unsupported values need manual review', () => {
  for (const [note,key] of [
    ['10:00, step-free','people'], ['2 people at 10:00','stepFree'], ['3 guests','start'],
    ['Roughly 3 or 4 people at 10:00','people'],['2 people at 10:00 or 13:00','start'],
    ['Five musicians, step free, stairs are fine, 13:00','stepFree'],['9 people at 13:00','people'],
    ['Vi er kanskje 3, 10:00','people'], ['8-10 guests','people'],['Three players at 10:00pm','start'],
    ['Vi er 3, 12:30','start'], ['3 people at 13:00. No step-free entrance?','stepFree'],
    ['4 people, group of 3','people'], ['at 10:00, backup 11:30','start']
  ]) {
    const parsed = parseNote(note);
    assert.equal(parsed[key],null,note);
    assert.ok(parsed.review.length);
  }
  assert.throws(() => parseNote('a'.repeat(1501)));
  assert.throws(() => parseNote(33));
});

test('intake file schema rejects extra, incomplete or coerced fields', () => {
  for (const values of [
    {people:0}, {people:1.5}, {people:9}, {people:'4'}, {stepFree:1}, {stepFree:null},
    {start:'10:30'}, {schema:'timbre.intake.v2'}, {source:'system'}, {name:'not retained'},
    {approved:true}, {ore:0}, {text:'private note'}
  ]) assert.throws(() => offer(values));
  for (const file of [null, [], 1, false, 'note', {}, undefined])
    assert.throws(() => validateIntake(file));
  const imported = {...input,source:'spring-ai'};
  const q = call(blank(),'intake',{intake:imported});
  imported.people = 1;
  assert.equal(q.intake.people,4);
  assert.equal(q.approved,null);
  assert.match(q.history[0].label,/marked Spring AI/);
});

test('no PII, client prices or identifiers flow from actions into the ledger', () => {
  const s = call(blank(),'intake',{intake:input,id:'not-a-case',note:'private',ore:0});
  assert.equal(s.id,id);
  assert.equal(s.quote.ore,33000);
  assert.ok(!JSON.stringify(s).includes('private'));
  for (const context of [{now,id:'not-a-case'},{now,id:12345678},{now:'1',id},{now:'unknown',id}])
    assert.throws(() => transition(blank(),{type:'intake',intake:input},context));
});

test('conflict voids approval and rejects stale commands even after new approval', () => {
  const first = approve(offer());
  const revised = call(first,'conflict');
  assert.deepEqual(first.approved, {room:'Birch',ore:33000,start:'10:00',version:1});
  assert.equal(revised.approved,null);
  assert.equal(revised.quote.room,'Cedar');
  assert.equal(revised.quote.ore - first.quote.ore,21000);
  assert.throws(() => call(revised,'approve',{version:1}));
  assert.throws(() => call(revised,'book',{version:1}));
  const approved = approve(revised);
  assert.throws(() => call(approved,'book',{version:1}));
  assert.throws(() => call(approved,'conflict'));
  assert.throws(() => call(approved,'book',{version:2,lost:'true'}));
  const pending = book(approved,true);
  assert.equal(pending.stage,'recover');
  assert.throws(() => invoice(pending));
  const readBack = call(JSON.parse(JSON.stringify(pending)),'recover');
  assert.deepEqual(readBack.booking,pending.booking);
  const retried = transition(readBack,{type:'book',version:2},{now,id:'FFFFFFFF'});
  assert.equal(retried,readBack);
  assert.equal(retried.booking.id,'B-'+id);
  assert.throws(() => call(readBack,'book',{version:1}));
  assert.equal(retried.history.filter(e=>e.label.includes('reserved')).length,1);
});

test('customer can decline before or after replacement and staff can cancel before commit', () => {
  for (const q of [offer(),call(approve(offer()),'conflict')]) {
    for (const done of [call(q,'decline'),call(q,'cancel'),call(approve(q),'cancel')]) {
      assert.equal(done.booking,null);
      assert.equal(done.approved,null);
      assert.equal(done.invoice,null);
      assert.throws(() => approve(done));
      assert.throws(() => book(done));
      assert.throws(() => handoff(done));
    }
  }
});

test('billing tests the accepted quote even when both downstream rows agree', () => {
  const held = invoice(book(approve(call(approve(offer()),'conflict'))),'stale');
  assert.deepEqual(handoff(held),{schema:'timbre.handoff.v1',bookingId:'B-'+id,room:'Cedar',
    start:'10:00',approvedOre:54000,recordedOre:33000,invoiceOre:33000,invoiceId:'I-'+id});
  assert.throws(() => call(held,'close'));
  const closed = call(call(held,'correct'),'close');
  assert.equal(held.invoice.ore,33000);
  assert.ok(closed.history.some(e=>e.label.includes('invoice NOK 330.00')));
  assert.equal(handoff(closed).invoiceOre,54000);
  assert.equal(closed.invoice.id,held.invoice.id);
  assert.equal(closed.history.length,12);
  assert.equal(closed.history.every(e=>e.at === now),true);
});

test('no stage skipping, stale acceptance or duplicate invoice', () => {
  const q = offer(), approved = approve(q), booked = book(approved), matched = invoice(booked);
  assert.throws(() => transition(blank(),{}, {id,now}));
  assert.throws(() => book(q));
  assert.throws(() => invoice(approved));
  assert.throws(() => call(booked,'cancel'));
  assert.throws(() => invoice(booked,'unknown'));
  assert.throws(() => invoice(matched));
  assert.throws(() => call(matched,'correct'));
  assert.throws(() => call({...matched,invoice:{...matched.invoice,ore:1}},'close'));
  assert.throws(() => call({...matched,booking:{...booked.booking,ore:1}},'close'));
  assert.throws(() => book({...approved,approved:{...approved.approved,ore:0}}));
  assert.throws(() => approve({...q,quote:{...q.quote,ore:0}}));
  assert.equal(book(matched),matched);
});

test('all capacities, times, access choices, interruption paths and register scenarios', () => {
  let cases = 0;
  for (let people=1; people<=8; people++)
    for (const start of ['10:00','13:00'])
      for (const stepFree of [true,false])
        for (const conflict of people <= 4 ? [false,true] : [false])
          for (const lost of [true,false])
            for (const mode of ['exact','penny','stale']) {
              let s = approve(offer({people,start,stepFree}));
              if (conflict) s = approve(call(s,'conflict'));
              s = book(s,lost);
              if (lost) s = call(s,'recover');
              assert.equal(s.booking.room,people > 4 || conflict ? 'Cedar' : 'Birch');
              s = invoice(s, mode);
              assert.equal(s.stage,mode === 'exact' ? 'matched' : 'exception');
              if (mode === 'penny') assert.equal(s.invoice.ore,s.approved.ore+1);
              if (mode !== 'exact') s = call(s,'correct');
              const closed = call(s,'close');
              assert.equal(closed.stage,'closed');
              assert.equal(closed.invoice.ore,closed.approved.ore);
              assert.equal(closed.invoice.recordedOre,closed.approved.ore);
              assert.equal(handoff(closed).start,start);
              assert.equal(book(closed),closed);
              cases++;
            }
  assert.equal(cases,288);
});

import {large,small} from './inference.mjs';
test('paired replay and reviewed values match the independent synthetic expectations',()=>{
  const expected=[[4,'10:00',true],[4,'10:00',true],[6,'13:00',false],[2,'13:00',false],null,null,null,null,[7,'10:00',false],[5,'13:00',true],null];
  assert.equal(large.length,11);assert.equal(small.length,11);
  assert.equal(small.filter(row=>row.export).length,2);
  assert.equal(large.filter(row=>row.export).length,5);
  for (const [i,want] of expected.entries()){
    const draft=parseNote(large[i].text);
    assert.equal(small[i].text,large[i].text);
    if(want) assert.deepEqual([draft.people,draft.start,draft.stepFree],want);
    else assert.ok(draft.review.length>0);
    for(const row of [small[i],large[i]]){
      if(!row.export){assert.equal(row.candidate,null);continue}
      const item=validateIntake(row.export);
      assert.deepEqual([item.people,item.start,item.stepFree],want);
      for(const k of ['groupQuote','timeQuote','accessQuote'])assert.ok(row.text.includes(row.candidate[k]));
    }
  }
});
