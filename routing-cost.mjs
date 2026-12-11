// Frozen comparison.all from python3 -B -m routing.review --json.
// Only the penalty changes. No live inference or model selection takes place.
const policies = [
  {id:'baseline', name:'Baseline', misses:3, extra:1},
  {id:'wider_margin', name:'Wider margin', misses:3, extra:6},
  {id:'staff_only', name:'Staff-only routing', misses:0, extra:16}
];

export function compareRouting(weight) {
  if (!Number.isInteger(weight) || weight < 1 || weight > 10) throw RangeError('Choose a whole number from 1 to 10');
  const rows = policies.map(row => ({...row, points:row.misses * weight + row.extra}));
  const lowest = Math.min(...rows.map(row => row.points));
  const best = rows.filter(row => row.points === lowest).map(row => row.name);
  const summary = best.length > 1 ? best.map((label,i) => i ? label.toLowerCase() : label).join(' and ') + ' tie at ' + lowest + ' points.'
    : best[0] + ' has the lowest penalty at ' + lowest + ' points.';
  return {rows, lowest, summary};
}

export function mountRouting(root) {
  const slider = root.querySelector('#route-weight');
  function render() {
    const weight = Number(slider.value);
    const {rows, lowest, summary} = compareRouting(weight);
    root.querySelector('#route-readout').textContent = weight + '×';
    slider.setAttribute('aria-valuetext', weight + (weight === 1 ? ' point' : ' points') + ' per missed escalation');
    for (const row of rows) {
      const tr = root.querySelector('[data-policy="' + row.id + '"]');
      tr.lastElementChild.textContent = row.points;
      tr.toggleAttribute('data-best', row.points === lowest);
    }
    root.querySelector('#route-result').textContent = summary;
  }
  render();
  slider.disabled = false;
  slider.addEventListener('input', render);
}

if (typeof document !== 'undefined') {
  const root = document.getElementById('routing-cost');
  if (root) mountRouting(root);
}
