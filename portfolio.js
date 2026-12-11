'use strict';
const el=id=>document.getElementById(id);
const set=(id,text)=>{el(id).textContent=text};
const experiments=[...document.querySelectorAll('button[data-section]')];
for(const tab of experiments){
  tab.setAttribute('aria-controls',tab.dataset.section);
  tab.onclick=()=>{for (const button of experiments){
    const selected=button===tab;
    button.setAttribute('aria-pressed',String(selected));
    el(button.dataset.section).hidden=!selected;
  }};
}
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
