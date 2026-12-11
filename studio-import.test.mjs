import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

// Use the actual viewer, parser, reconciliation module and recorded report.
test('a new import owns all results, including while loading and after rejection', async t=>{
  const raw=readFileSync(new URL('./pilot-report.json',import.meta.url),'utf8');
  const nodes=new Map();
  const element=()=>({
    dataset:{},children:[],textContent:'',value:'',
    append(...items){this.children.push(...items)},
    replaceChildren(...items){this.children=items;this.value=items[0]?.value||''}
  });
  const get=id=>{
    if(!nodes.has(id))nodes.set(id,element());
    return nodes.get(id);
  };
  const globals={
    document:{getElementById:get,createElement:element},
    Option:class{constructor(label,value){this.value=value}},
    fetch:async()=>({ok:true,text:async()=>raw})
  };
  for(const [key,value] of Object.entries(globals)){
    const prior=Object.getOwnPropertyDescriptor(globalThis,key);
    globalThis[key]=value;
    t.after(()=>prior?Object.defineProperty(globalThis,key,prior):delete globalThis[key]);
  }
  await import('./studio.mjs');
  const restore=()=>get('restore').onclick();
  const read=(text,size=32)=>get('load').onchange({target:{files:[{size,text}]}});
  const cleared=()=>{
    assert.notEqual(get('billbox').dataset.status,'matched');
    assert.notEqual(get('verdict').textContent,'Invoices match');
    for(const id of ['totals','queue','issues'])assert.equal(get(id).textContent,'');
    for(const id of ['request','trail'])assert.equal(get(id).children.length,0);
    for(const id of ['request','fault','undo'])assert.equal(get(id).disabled,true);
    assert.equal(get('fault').value,'');
    assert.equal(get('request-menu').hidden,true);
    assert.equal(get('trail').hidden,true);
    assert.doesNotMatch(get('report-origin').textContent,/fixture approvals/);
  };
  await restore();
  assert.equal(get('verdict').textContent,'Invoices match');
  const delayed=Promise.withResolvers();
  const first=read(()=>delayed.promise);
  cleared();
  await read(async()=>'{');
  cleared();
  assert.match(get('load-error').textContent,/valid timbre/);
  delayed.resolve(raw);
  await first;
  cleared();
  await restore();
  assert.equal(get('load-error').textContent,'');
  assert.equal(get('fault').disabled,false);
  assert.ok(get('trail').children.length);
  const report=JSON.parse(raw);
  const partial={schema:report.schema,scope:'recovered_confirmation',
    invoice_status:'registered',bookings:report.bookings,invoices:[],events:[]};
  await read(async()=>JSON.stringify(partial));
  cleared();
  assert.match(get('load-error').textContent,/disagree/);
  await read(async()=>raw,1024*1024+1);
  cleared();
  assert.match(get('load-error').textContent,/exceeds/);
  const stale=Promise.withResolvers();
  const old=read(()=>stale.promise);
  await restore();
  stale.reject(Error('old file'));
  await old;
  assert.equal(get('verdict').textContent,'Invoices match');
  assert.equal(get('load-error').textContent,'');
  globalThis.fetch=async()=>({ok:false});
  await restore();
  cleared();
  assert.match(get('load-error').textContent,/Retry/);
});
