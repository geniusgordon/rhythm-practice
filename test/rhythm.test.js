import test from 'node:test';
import assert from 'node:assert/strict';
import { Practice, handForCode } from '../src/rhythm.js';
import { preset, blankScore, replaceRange, note, fraction as q } from '../src/score.js';

test('all 26 physical letter keys belong to exactly one hand', () => {
  for (const letter of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') assert.ok(['left','right'].includes(handForCode(`Key${letter}`)));
  for (const code of ['Space','Digit1','KeyAA','']) assert.equal(handForCode(code), null);
});
test('polyrhythm onsets and windows use independent hand density', () => {
  const p = new Practice(preset(4,3), 60);
  assert.deepEqual(p.pattern.left.slice(0,4).map(e => e.timeMs), [0,250,500,750]);
  assert.equal(p.pattern.right[1].timeMs, 1000/3);
  assert.equal(p.pattern.left[0].windowMs,125);
  assert.equal(p.pattern.right[0].windowMs,150);
});
test('early, accurate and late thresholds include exact boundaries', () => {
  for (const [time,kind] of [[-100,'early'],[-40,'accurate'],[40,'accurate'],[100,'late']]) {
    const p = new Practice(preset(3,2),60);
    assert.equal(p.tap('right',time).kind,kind);
  }
});
test('duplicate taps are extras, simultaneous hands remain independent', () => {
  const p = new Practice(preset(3,2),60);
  assert.equal(p.tap('left',0).kind,'accurate');
  assert.equal(p.tap('left',0).kind,'extra');
  assert.equal(p.tap('right',0).kind,'accurate');
  assert.equal(p.summary().all.hit,2);
});
test('single hand, count-in, misses and stop do not fabricate scores', () => {
  const score = preset(3,2); score.left = blankScore().left;
  const p = new Practice(score,60);
  assert.equal(p.tap('right',-200),null);
  assert.equal(p.tap('left',0).kind,'extra');
  p.advance(151);
  assert.equal(p.summary().right.miss,1);
  const summary = p.stop(152);
  assert.equal(summary.all.meanError,null);
  assert.equal(summary.right.miss,1);
  assert.equal(p.tap('right',500),null);
});
test('loop boundary accepts early next-cycle hit without drift', () => {
  const p = new Practice(preset(3,2),60);
  p.advance(7800);
  assert.equal(p.tap('right',7900).kind,'early');
  assert.equal(p.latest.right.cycle,1);
  assert.equal(p.pending.some(e => e.hand === 'right' && e.cycle === 1 && e.timeMs === 8000),false);
});
test('10,000 loops retain bounded pending storage and direct time formula', () => {
  for (const bpm of [40,90,200]) {
    const p = new Practice(preset(4,3),bpm);
    let maximum = 0;
    for (let cycle=0;cycle<10000;cycle++) {
      p.advance(cycle*p.cycleMs);
      maximum = Math.max(maximum,p.pending.length);
    }
    assert.ok(maximum <= 57);
    assert.ok(p.pending.every(e => e.timeMs === e.cycle*p.cycleMs + p.pattern[e.hand].find(n => n.eventId === e.eventId).timeMs));
  }
});
test('mathematical midpoint selects earlier target including loop boundaries', () => {
  const p = new Practice(preset(3,2),90);
  const [earlier,later] = p.pattern.left.slice(1,3);
  assert.equal(p.tap('left',(earlier.timeMs+later.timeMs)/2).eventId,earlier.eventId);
  const loop = new Practice(preset(4,3),90);
  const last = loop.pattern.left.at(-1);
  assert.equal(loop.tap('left',(last.timeMs+loop.cycleMs)/2).cycle,0);
});
test('leading rest still permits the actual first-target early window', () => {
  const score = replaceRange(blankScore(),'left',q(0),q(1),[note(16,false),note(16),note(8,false)]);
  const p = new Practice(score,200);
  assert.equal(p.tap('left',-76),null);
  assert.equal(p.tap('left',-50).offsetMs,-125);
});
test('weighted aggregate errors and invalid inputs', () => {
  const p = new Practice(preset(3,2),60);
  p.tap('left',0); p.tap('right',20); p.tap('right',530);
  assert.equal(p.summary().all.meanError,50/3);
  assert.throws(() => new Practice(blankScore(),90));
  for (const bpm of [0,39,201,NaN,90.5]) assert.throws(() => new Practice(preset(),bpm));
});
