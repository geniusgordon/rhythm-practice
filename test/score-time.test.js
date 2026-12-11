import test from 'node:test';
import assert from 'node:assert/strict';
import { fraction as q, add, subtract, multiply, divide, compare, noteDuration, meterDefaults, barLength, cycleLength, validateTiming, METERS } from '../src/score-time.js';

test('rational arithmetic reduces before multiplication and rejects overflow',()=>{
  assert.deepEqual(add(q(1,3),q(2,3)),q(1));
  assert.deepEqual(subtract(q(1),q(7,64)),q(57,64));
  assert.deepEqual(multiply(q(Number.MAX_SAFE_INTEGER,2),q(2,Number.MAX_SAFE_INTEGER)),q(1));
  assert.deepEqual(divide(q(7,64),q(3,2)),q(7,96));
  assert.equal(compare(q(Number.MAX_SAFE_INTEGER,2),q(Number.MAX_SAFE_INTEGER-2,2)),1);
  assert.throws(()=>add(q(Number.MAX_SAFE_INTEGER),q(1)));
  assert.throws(()=>subtract(q(0),q(1)));
  assert.throws(()=>divide(q(1),q(0)));
});
test('all input durations include single and double dots through sixty-fourths',()=>{
  for (const d of [1,2,4,8,16,32,64]) {
    assert.deepEqual(noteDuration(d,0),q(4,d));
    assert.deepEqual(noteDuration(d,1),q(6,d));
    assert.deepEqual(noteDuration(d,2),q(7,d));
  }
  assert.deepEqual(noteDuration(64,2),q(7,64));
  for (const args of [[3,0],[64,3],[4,-1],[4,true]]) assert.throws(()=>noteDuration(...args));
});
test('all common meters derive lengths and BPM units independently of measure count',()=>{
  for (const label of METERS) {
    const [n,d]=label.split('/').map(Number);
    const score={...meterDefaults(n,d),measures:3};
    validateTiming(score);
    assert.deepEqual(barLength(score),q(n*4,d));
    assert.deepEqual(cycleLength(score),q(n*12,d));
  }
  const compound={...meterDefaults(6,8),measures:1};
  assert.deepEqual(compound.grouping,[3,3]);
  assert.deepEqual(compound.tempoUnit,q(3,2));
  assert.deepEqual(cycleLength(compound),q(3));
  assert.deepEqual(meterDefaults(2,2).tempoUnit,q(2));
  assert.deepEqual(meterDefaults(3,8).tempoUnit,q(1,2));
});
test('irregular groups do not change BPM unit and resource limits are explicit',()=>{
  const score={...meterDefaults(7,8),measures:4096};
  score.grouping=[3,2,2]; validateTiming(score);
  assert.deepEqual(score.tempoUnit,q(1,2));
  assert.deepEqual(cycleLength(score),q(14336));
  const sparse=Array(2); sparse[1]=7;
  assert.throws(()=>validateTiming({...score,grouping:sparse}));
  for (const bad of [{measures:4097},{grouping:[2,2]},{meter:{numerator:33,denominator:8}},{tempoUnit:q(1,3)}]) assert.throws(()=>validateTiming({...score,...bad}));
});
