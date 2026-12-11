import test from 'node:test';
import assert from 'node:assert/strict';
import { fraction, add, value, note, group, blankScore, validateScore, timeline, compileScore, writeDuration, replaceRange, splitRange, toggleRest, mergeRange, preset, History } from '../src/score.js';

const q = (n, d = 1) => fraction(n, d);
test('fractions remain exact and reject invalid values', () => {
  assert.deepEqual(add(q(1, 3), q(2, 3)), q(1));
  for (const args of [[1, 0], [-1, 2], [1.2, 2]]) assert.throws(() => fraction(...args));
});
test('mixed ordinary eighths, triplets and rests occupy four beats', () => {
  const score = blankScore();
  score.left = [note(8), note(8), group(1, 3), note(4, false), note(4), ...score.left.slice(4)];
  validateScore(score);
  assert.deepEqual(compileScore(score).left.map(e => value(e.onsetBeats)), [0, .5, 1, 4/3, 5/3, 3]);
});
test('rest at first triplet position preserves following onsets', () => {
  const score = preset(4, 3);
  const first = timeline(score, 'right')[0];
  const changed = toggleRest(score, 'right', first.id);
  assert.equal(value(compileScore(changed).right[0].onsetBeats), 1/3);
  assert.equal(value(compileScore(changed).left[1].onsetBeats), .25);
});
test('two-beat triplet and merged durations retain exact time', () => {
  let score = splitRange(blankScore(), 'left', q(0), q(2), 3);
  assert.deepEqual(compileScore(score).left.map(e => value(e.onsetBeats)), [0, 2/3, 4/3]);
  score = mergeRange(score, 'left', q(0), q(4, 3), true);
  assert.deepEqual(compileScore(score).left.map(e => value(e.onsetBeats)), [0, 4/3]);
  assert.equal(timeline(score, 'left')[0].denominator, 2);
});
test('overwrite never shifts later events; failures preserve original', () => {
  const score = blankScore();
  const changed = replaceRange(score, 'left', q(0), q(1), [note(8), note(8, false)]);
  assert.equal(value(timeline(changed, 'left')[2].start), 1);
  assert.throws(() => replaceRange(score, 'left', q(0), q(1), [note(2)]));
  const triplet = splitRange(score, 'left', q(0), q(1), 3);
  assert.throws(() => replaceRange(triplet, 'left', q(0), q(1,3), [note(8)]));
  assert.equal(compileScore(score).left.length, 0);
});
test('dotted sixteenth hit/rest uses exact supported remainder and preserves later time', () => {
  for (const hit of [true,false]) {
    const score = writeDuration(blankScore(),'left',q(0),q(1),16,hit,true);
    const events = timeline(score,'left');
    assert.equal(value(events[0].end),3/8);
    assert.equal(events[0].kind,hit ? 'hit':'rest');
    assert.equal(value(events.find(e=>value(e.start)===1).start),1);
    assert.equal(events.filter(e=>value(e.start)<1).length,3);
  }
  const score=blankScore();
  assert.throws(()=>writeDuration(score,'left',q(0),q(1,2),16,true,true));
  assert.equal(compileScore(score).left.length,0);
});
test('history supports undo, redo, and clears redo after a new edit', () => {
  const h = new History(blankScore());
  h.apply(preset(3, 2));
  assert.equal(compileScore(h.undo()).left.length, 0);
  assert.equal(compileScore(h.redo()).left.length, 24);
  h.undo(); h.apply(preset(4, 3));
  assert.equal(h.canRedo, false);
});
test('left/right swap preserves onsets and history', () => {
  const score = preset(4,3);
  const h = new History(score);
  h.apply({ left:score.right, right:score.left });
  assert.deepEqual(compileScore(h.current).left, compileScore(score).right);
  assert.deepEqual(compileScore(h.undo()).left, compileScore(score).left);
});
test('validation rejects duplicate IDs, nested groups, cross-bar groups and bad totals', () => {
  const score = blankScore(); score.left[1].id = score.left[0].id;
  assert.throws(() => validateScore(score));
  const nested = blankScore(); nested.left[0] = group(1,3); nested.left[0].children[0] = group(1,3);
  assert.throws(() => validateScore(nested));
  assert.throws(() => splitRange(blankScore(), 'left', q(3), q(5), 3));
  const bad = blankScore(); bad.right.pop(); assert.throws(() => validateScore(bad));
});
