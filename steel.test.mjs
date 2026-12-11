import test from 'node:test';
import assert from 'node:assert/strict';
import {scale,renderSteel} from './steel.mjs';

test('the D Kurd handpan has one dome and eight distinct reachable fields',()=>{
  assert.deepEqual(scale.map(p=>p.note),['D3','A3','B♭3','C4','D4','E4','F4','G4','A4']);
  for (const [i,a] of scale.entries()) {
    assert.ok(Math.hypot(a.x,a.y)+a.radius<=1);
    for (const b of scale.slice(i+1)) {
      assert.ok(Math.hypot(b.x-a.x,b.y-a.y)>a.radius+b.radius);
      assert.ok(b.hz>a.hz);
    }
  }
});

test('steel renders reproducibly, opaque inside the rim and clear outside it',()=>{
  const side=96, pixels=renderSteel(side);
  assert.equal(pixels.length,4*side*side);
  assert.deepEqual(pixels,renderSteel(side));
  assert.equal(pixels[3],0);
  assert.equal(pixels[4*(side*(side/2)+side/2)+3],255);
  assert.ok(new Set(pixels).size>100);
});
