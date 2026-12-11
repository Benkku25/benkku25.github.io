import {change,empty} from './shift.mjs';

// Each account has one revisioned snapshot with at most 20 isolated trials.
// Compare-and-swap writes include the journal so a stale tab cannot overwrite a decision.
export async function api(request,env){
  const respond=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store','Vary':'Cookie'}});
  const owner=request.headers.get('oai-authenticated-user-id');
  if(!owner)return respond({error:'Sign in to resume your saved trials.'},401);
  if(!['GET','POST'].includes(request.method))return respond({error:'Method not allowed.'},405);
  const write=request.method==='POST';
  if(write && (request.headers.get('origin')!==new URL(request.url).origin ||
       request.headers.get('content-type')?.split(';')[0]!=='application/json'))
    return respond({error:'Open the desk and resubmit.'},403);
  const row=await env.DB.prepare('SELECT payload FROM desks WHERE owner_id=?').bind(owner).first();
  const shift=row ? JSON.parse(row.payload) : empty();
  if(!write)return respond(shift);
  const stale=()=>respond({error:'Another tab saved a newer decision. Reload the desk before continuing.'},409);
  let next;
  try{
    if(Number(request.headers.get('content-length'))>2048)return respond({error:'Action too large.'},413);
    const text=await request.text();
    if(text.length>2048)return respond({error:'Action too large.'},413);
    const {revision,action}=JSON.parse(text);
    if(revision!==shift.revision)return stale();
    next=change(shift,action,{now:new Date().toISOString(),id:crypto.randomUUID().slice(0,8).toUpperCase()});
  }catch{return respond({error:'Check your request and the current step.'},400)}
  if(next===shift)return respond(shift);
  const statement=row
    ?env.DB.prepare('UPDATE desks SET revision=?,payload=? WHERE owner_id=? AND revision=?')
      .bind(next.revision,JSON.stringify(next),owner,shift.revision)
    :env.DB.prepare('INSERT OR IGNORE INTO desks(owner_id,revision,payload) VALUES (?,?,?)')
      .bind(owner,next.revision,JSON.stringify(next));
  const result=await statement.run();
  return result.meta.changes===1?respond(next):stale();
}
