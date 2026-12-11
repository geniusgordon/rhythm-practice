import test from 'node:test';
import assert from 'node:assert/strict';
import { TempoMap } from '../src/tempo.js';
import { Practice } from '../src/rhythm.js';
import { preset } from '../src/score.js';
import { RhythmAudio } from '../src/audio.js';

test('tempo changes preserve position and change the next beat interval',()=>{
  const map=new TempoMap(60);
  map.set(120,2);
  assert.equal(map.timeAt(2),2000);
  assert.equal(map.timeAt(3),2500);
  assert.equal(map.beatAt(2250),2.5);
  map.set(60,4);
  assert.equal(map.timeAt(5),4000);
});
test('count-in tempo change preserves musical count and monotonic time',()=>{
  const map=new TempoMap(60);
  map.set(120,-2);
  assert.equal(map.timeAt(-4),-4000);
  assert.equal(map.timeAt(-2),-2000);
  assert.equal(map.timeAt(0),-1000);
  assert.equal(map.beatAt(-1500),-1);
});
test('practice updates pending targets and preserves existing scores',()=>{
  const p=new Practice(preset(4,3),60);
  p.tap('left',0);
  p.setTempo(120,1);
  p.advance(1100);
  assert.equal(p.summary().left.hit,1);
  assert.equal(p.pending.find(e=>e.hand==='left' && e.onset===1.25).timeMs,1125);
});
test('rapid request replaces the still-safe pending tempo across guard threshold',()=>{
  const map=new TempoMap(60);
  const first=map.boundary(800); assert.equal(first,1);
  map.set(200,first);
  const replacement=map.boundary(850); assert.equal(replacement,1);
  map.set(60,replacement);
  assert.equal(map.timeAt(2),2000);
  assert.equal(map.segments.length,1);
  for(let beat=1;beat<10000;beat++) map.set(60,beat);
  assert.equal(map.segments.length,1);
});
test('five sound modes select only their intended events with live tempo',()=>{
  const oldSet=globalThis.setInterval, oldClear=globalThis.clearInterval;
  let tick;
  globalThis.setInterval=fn=>{tick=fn;return 1;};
  globalThis.clearInterval=()=>{};
  try {
    for(const [mode,division,expected] of [['beat',2,1],['subdivision',2,2],['subdivision',3,3],['subdivision',4,4],['left',2,4],['right',2,3],['both',2,7]]) {
      const p=new Practice(preset(4,3),60), audio=new RhythmAudio();
      audio.context={currentTime:0};
      const tones=[]; audio.tone=(time,frequency)=>tones.push({time,frequency});
      audio.start(p,mode,division);
      for(let t=0;t<5.02;t+=.02) {audio.context.currentTime=t;tick();}
      const first=tones.filter(e=>e.time>=4.15-1e-7 && e.time<5.15-1e-7);
      assert.equal(first.length,expected,mode);
      audio.stop();
    }
    const p=new Practice(preset(),60),audio=new RhythmAudio(); audio.context={currentTime:0};
    const tones=[];audio.tone=time=>tones.push(time);audio.start(p,'beat');
    for(let t=0;t<4.5;t+=.02){audio.context.currentTime=t;tick();}
    p.setTempo(120,1);
    for(let t=4.5;t<6.5;t+=.02){audio.context.currentTime=t;tick();}
    assert.ok(tones.some(t=>Math.abs(t-5.65)<1e-7));
    assert.ok(tones.some(t=>Math.abs(t-6.15)<1e-7));
    audio.stop();
  } finally {globalThis.setInterval=oldSet;globalThis.clearInterval=oldClear;}
});
