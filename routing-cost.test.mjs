import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compareRouting, mountRouting} from './routing-cost.mjs';

test('a tie at five shifts to the baseline below five and all-staff above five', () => {
  for (let weight = 1; weight <= 10; weight++) {
    const {rows, lowest, summary} = compareRouting(weight);
    assert.deepEqual(rows.map(r => r.points), [3 * weight + 1, 3 * weight + 6, 16]);
    assert.deepEqual(rows.filter(r => r.points === lowest).map(r => r.id),
      weight === 5 ? ['baseline','staff_only'] : [weight < 5 ? 'baseline' : 'staff_only']);
    assert.equal(summary.includes('tie at'), weight === 5);
  }
});

test('reject invalid penalties', () => {
  for (const value of [0,11,3.2,NaN,'5']) assert.throws(() => compareRouting(value), RangeError);
});

// To check a fresh Python export, set ROUTING_REPORT to its JSON path.
if (process.env.ROUTING_REPORT) test('Python snapshot and the observed miss agree with the comparison', () => {
  const report = JSON.parse(readFileSync(process.env.ROUTING_REPORT, 'utf8'));
  assert.equal(report.cases, 24);
  assert.equal(report.handoff_cost, 1);
  for (const row of compareRouting(report.miss_cost).rows) {
    const result = report.comparison.all[row.id];
    assert.deepEqual([row.misses,row.extra,row.points],
      [result.missed_escalations,result.unnecessary_handoffs,result.escalation_cost]);
  }
  const incident = report.messages.find(item => item.id === 'EN-03');
  assert.equal(incident.expected, 'staff');
  assert.equal(incident.message, 'Does the venue allow amplifiers? The socket in our room sparked during soundcheck.');
  assert.equal(incident.suggestions.baseline, 'policy');
  assert.equal(incident.suggestions.wider_margin, 'policy');
});

test('slider updates points, tie markers and text together', () => {
  const controls = new Map();
  function querySelector(selector) {
    if (!controls.has(selector)) controls.set(selector, {
      value:'5', disabled:true, lastElementChild:{},
      addEventListener(key, handler) { this[key] = handler; },
      setAttribute(key,value) { this[key] = value; },
      toggleAttribute(key,value) { this[key] = value; }
    });
    return controls.get(selector);
  }
  mountRouting({querySelector});
  const slider = querySelector('#route-weight');
  assert.equal(slider.disabled, false);
  const baseline = querySelector('[data-policy="baseline"]');
  const staff = querySelector('[data-policy="staff_only"]');
  assert.deepEqual([baseline['data-best'], staff['data-best']], [true, true]);
  slider.value = '6';
  slider.input();
  assert.equal(baseline.lastElementChild.textContent, 19);
  assert.deepEqual([baseline['data-best'], staff['data-best']], [false,true]);
  assert.match(querySelector('#route-result').textContent, /Staff-only routing/);
  slider.value = '1';
  slider.input();
  assert.deepEqual([baseline['data-best'], staff['data-best']], [true,false]);
  assert.equal(slider['aria-valuetext'], '1 point per missed escalation');
});
