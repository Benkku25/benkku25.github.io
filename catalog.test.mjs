import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {options,matches} from './catalog.mjs';
const html = readFileSync(new URL('index.html',import.meta.url),'utf8');
const section = html.split('id="projects"')[1].split('</section>')[0];
const labels = Array.from(section.matchAll(/<small>([^<]+)<\/small>/g), m=>m[1]);

test('every technology opens at least one relevant example', () => {
  assert.equal(labels.length,11);
  for(const option of options) assert.ok(labels.some(label=>matches(label,option)),option);
  for(const label of labels) assert.ok(options.slice(1).some(option=>matches(label,option)),label);
  assert.ok(!matches('JavaScript','Java'));
  assert.ok(!matches('Python · SQLite','SQL'));
  assert.ok(matches('Java · Spring Security','Spring Security'));
});
test('current delivery, AI, aviation, insurance, banking, then the public exercise',()=>{
  const sections=['id="work-title"','id="intelligence"','<h3>Widerøe','<h3>Storebrand','id="results-title"','id="timbre-title"'];
  const positions=sections.map(tag=>html.indexOf(tag));
  assert.ok(positions.every((i,n)=>i>0&&(!n||i>positions[n-1])));
  for(const target of ['Harbans-Grewal-CV.pdf','decision-study/','studio-workspace/'])
    assert.ok(html.split('id="work-title"')[0].includes('href="'+target+'"'),target);
});
