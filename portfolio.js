'use strict';
const el=id=>document.getElementById(id);
const set=(id,text)=>{el(id).textContent=text};
const draw=el('traces');
for(let k=0;k<102;k++){
  const u=k/101, outline=[];
  const a=2*Math.PI*u;
  for(let i=0;i<=320;i++){
    const t=i*Math.PI/160;
    const r=153+37*Math.sin(3*t+a)+26*Math.cos(2*t-2*a)+18*Math.sin(4*t-3*a);
    const x=r*Math.cos(t)+21*Math.sin(2*t+a);
    const y=r*Math.sin(t)+14*Math.cos(3*t+a);
    outline.push((i?'L':'M')+x.toFixed(2)+' '+y.toFixed(2));
  }
  const path=document.createElementNS('http://www.w3.org/2000/svg','path');
  path.setAttribute('fill','none');
  path.setAttribute('stroke',k%29===0?'#ee6e22':'hsl('+Math.round(222+20*u)+',87%,'+Math.round(34+20*Math.cos(u*4)**2)+'%)');
  path.setAttribute('stroke-width',k%29===0?'1.3':'.86');
  path.setAttribute('stroke-opacity',k%29===0?'.96':'.75');
  path.setAttribute('d',outline.join('')+'Z');
  draw.appendChild(path);
}
let ctx,timer;
function stopSound(){
  clearTimeout(timer);
  if(ctx){ctx.close().catch(()=>{});ctx=null}
  el('toggle').setAttribute('aria-pressed','false');
  el('harmonic').classList.remove('playing');
  set('playtext','Play sound');
}
el('toggle').onclick=async()=>{
  if(ctx){stopSound();return}
  try {
    const Engine=window.AudioContext||window.webkitAudioContext;
    const current=ctx=new Engine();
    await current.resume();
    if(ctx!==current)return;
    const start=ctx.currentTime+.025;
    for(const [offset,pitch] of [[0,146.832],[.65,220],[1.75,293.665],[2.65,349.228],[4.1,440],[5,349.228],[6.25,261.626],[7.6,220],[8.25,146.832]]){
      for(const [ratio,amplitude,decay] of [[1,.085,3.5],[2,.024,2.75],[3.01,.009,1.1],[4.025,.006,.5]]){
        const osc=ctx.createOscillator(),level=ctx.createGain(),when=start+offset;
        osc.frequency.value=pitch*ratio;
        level.gain.setValueAtTime(0,when);
        level.gain.linearRampToValueAtTime(amplitude,when+.015);
        level.gain.exponentialRampToValueAtTime(.00001,when+decay);
        osc.connect(level);level.connect(ctx.destination);
        osc.start(when);osc.stop(when+decay+.01);
      }
    }
    el('toggle').setAttribute('aria-pressed','true');
    el('harmonic').classList.add('playing');
    set('playtext','Stop sound');
    set('tone','A study in D minor · 12 sec');
    timer=setTimeout(stopSound,12000);
  }catch{stopSound();set('tone','Audio unavailable in this browser.')}
};
window.addEventListener('pagehide',stopSound);
const experiments=[...document.querySelectorAll('button[data-section]')];
for(const tab of experiments){
  tab.setAttribute('aria-controls',tab.dataset.section);
  tab.onclick=()=>{for (const button of experiments){
    const selected=button===tab;
    button.setAttribute('aria-pressed',String(selected));
    el(button.dataset.section).hidden=!selected;
  }};
}
function show(state){
  const options={
    start:['Current offer','Birch · NOK 330','A quote holds no room. Confirm the price or simulate another booking.','Confirm Birch','Another band takes Birch'],
    lost:['Offer still open','Birch · NOK 330','Another band booked Birch. See what happens when you confirm the original offer.','Confirm original offer'],
    conflict:['Conflict','No booking made','Birch has gone. A higher price requires a new decision.','Request a new quote'],
    next:['New offer','Cedar · NOK 540','Cedar has step-free access. The new room costs NOK 210 more.','Confirm Cedar'],
    booked:['Confirmed','Booking T‑014','One reservation recorded. What if the connection failed before you saw this receipt?','Simulate a lost reply'],
    unsure:['Connection interrupted','Did it go through?','The original confirmation has an identifier. Recheck that request before creating another.','Recover receipt'],
    recovered:['Receipt recovered','Booking T‑014','Same booking ID, same price. The calendar still contains one reservation for this group.','Retry confirmation']
  };
  const row=options[state];
  ['phase','offer','decision','confirm','rival'].forEach((key,i)=>set(key,row[i]||''));
  el('rival').hidden=!row[4];
  el('rival').onclick=()=>{set('birch','Taken · NOK 330');show('lost');el('confirm').focus()};
  el('confirm').onclick=()=>{
    if(state==='start'||state==='next')set(state==='next'?'cedar':'birch',state==='next'?'Yours · NOK 540':'Yours · NOK 330');
    if(state==='recovered'){
      set('phase','Replay confirmed');
      set('decision','The retry returned the original receipt. There is still one reservation for this group.');
      set('confirm','Try the other path');el('confirm').onclick=reset;return;
    }
    show(({start:'booked',lost:'conflict',conflict:'next',next:'booked',booked:'unsure',unsure:'recovered'})[state]);
  };
}
function reset(){
  set('birch','Available · NOK 330');set('cedar','Available · NOK 540');show('start');
}
el('reset').onclick=reset;
reset();
function entry(){
  const venue=el('venue').value,d=el('day').value;
  const rule=venue&&d<'2031-01-01'?(venue==='Pine'?['P-01',10]:d<'2030-07-01'?['H-01',15]:['H-02',30]):null;
  set('rule',rule?rule[0]+' · Workshop entry':'No verified answer');
  set('answer',rule?'Doors open '+rule[1]+' minutes before the workshop.':venue?'Ask the studio team.':'Which venue are you visiting?');
  set('basis',!venue?'Each studio has its own policy.':!rule?'The available policies end on 31 December 2030.':venue==='Pine'?'The Pine policy covers all of 2030.':rule[0]==='H-01'?'Harbor’s first policy applies through 30 June 2030.':'The new Harbor policy applies from 1 July through 31 December 2030.');
}
el('day').onchange=el('venue').onchange=entry;entry();
el('translate').onclick=()=>{
  const toEnglish=el('ask').lang==='no';
  el('ask').lang=toEnglish?'en':'no';
  set('ask',toEnglish?'“Do you have a rehearsal room at 13:00 for five people?”':'“Har dere et øvingsrom kl. 13 for fem personer?”');
  set('translate',toEnglish?'Show in Norwegian':'Show in English');
};
el('assume').onclick=()=>set('reply','We know there are five people at 13:00, but their access preference is unknown. The studio requires an explicit answer before quoting.');
el('clarify').onclick=()=>set('reply','“Trenger dere trinnfri adkomst?” Ask whether the group needs step-free access. The request now has one clear next step.');
