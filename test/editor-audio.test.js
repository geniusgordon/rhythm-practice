import test from 'node:test';
import assert from 'node:assert/strict';
import {RhythmAudio} from '../src/editor-audio.js';
import {Practice} from '../src/practice.js';
import {blankScore} from '../src/score-model.js';
import {writeAt} from '../src/score-edit.js';
import {fraction as q} from '../src/score-time.js';
test('event audio schedules off-grid hits once and changes tempo beyond lookahead',()=>{
  const oldSet=globalThis.setInterval,oldClear=globalThis.clearInterval;let tick;
  globalThis.setInterval=fn=>{tick=fn;return 1;};globalThis.clearInterval=()=>{};
  try {
    let score=writeAt(blankScore(),'left',q(0),64,true,2).score;
    score=writeAt(score,'left',q(7,64),64).score;
    const p=new Practice(score,60),audio=new RhythmAudio();audio.context={currentTime:0};
    const tones=[];audio.tone=(time,frequency)=>tones.push({time,frequency});
    audio.start(p,'left');
    for(let t=0;t<4.4;t+=.01){audio.context.currentTime=t;tick();}
    const hand=tones.filter(t=>t.frequency===330);
    assert.equal(hand.length,2);
    assert.ok(Math.abs(hand[1].time-(4.15+7/64))<1e-9);
    assert.equal(tones.filter(t=>t.frequency===800||t.frequency===1100).length,4);
    p.setTempo(120,1);audio.change('beat',2,1);
    for(let t=4.4;t<6.2;t+=.01){audio.context.currentTime=t;tick();}
    assert.ok(tones.some(t=>Math.abs(t.time-5.65)<1e-9));
    assert.ok(tones.some(t=>Math.abs(t.time-6.15)<1e-9));
    let materialized=0;
    const push=Array.prototype.push;
    Array.prototype.push=function(...items){if(items[0]?.frequency)materialized+=items.length;return push.apply(this,items);};
    try {audio.context.currentTime=3600;tick();}finally{Array.prototype.push=push;}
    assert.ok(materialized<10,`late scheduler generated ${materialized} records`);
    audio.stop();
  }finally{globalThis.setInterval=oldSet;globalThis.clearInterval=oldClear;}
});
