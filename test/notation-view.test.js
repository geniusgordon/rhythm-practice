import test from 'node:test';
import assert from 'node:assert/strict';
import {rhythmSymbol,tupletBrackets,tupletPreview,fragmentNotation,tieConnections} from '../src/notation-view.js';
import {blankScore,tuplet,timeline,visualFragments,compileScore} from '../src/score-model.js';
import {replaceAt,writeAt,resizeMeasures,tieEvent} from '../src/score-edit.js';
import {fraction as q} from '../src/score-time.js';
test('SVG notes and rests cover all durations and dots without a font dependency',()=>{
  for(const kind of ['hit','rest'])for(const d of [1,2,4,8,16,32,64])for(const dots of [0,1,2]) {
    const svg=rhythmSymbol(kind,d,dots);
    assert.match(svg,/aria-hidden="true"/);
    assert.equal((svg.match(/data-dot=/g)||[]).length,dots);
    assert.equal((svg.match(/data-flag=/g)||[]).length,Math.max(0,Math.log2(d)-2));
    if(kind==='hit')assert.match(svg,new RegExp(`data-notehead="${d<=2?'open':'filled'}"`));
    else assert.match(svg,new RegExp(`data-rest="${d}"`));
  }
});
test('cross-bar fragments use actual glyph durations and one tie with a single onset',()=>{
  let score=resizeMeasures(blankScore(),2);
  score=writeAt(score,'right',q(3),2).score;
  const fragments=visualFragments(score,'right');
  const hits=fragments.filter(e=>e.kind==='hit');
  assert.equal(hits.length,2);
  for(const event of hits)assert.match(fragmentNotation(event).symbol,/data-notehead="filled"/);
  assert.equal(tieConnections(fragments).length,1);
  assert.equal(compileScore(score).right.length,1);
  score=writeAt(score,'right',q(5),4).score;
  score=tieEvent(score,'right',hits[0].id);
  assert.equal(tieConnections(visualFragments(score,'right')).length,2);
  assert.equal(compileScore(score).right.length,1);
});
test('split rests have no ties and unrepresentable fragments use exact duration labels',()=>{
  let score=resizeMeasures(blankScore(),2);
  score=writeAt(score,'right',q(11,4),2,false).score;
  const fragments=visualFragments(score,'right');
  assert.equal(tieConnections(fragments).length,0);
  const rest=fragments.find(e=>e.kind==='rest');
  assert.match(fragmentNotation(rest).label,/5\/4 四分音符時長/);
});
test('one bracket spans the entire group and simple triplets display only 3',()=>{
  let score=replaceAt(blankScore(),'right',q(0),[tuplet()]).score;
  score=replaceAt(score,'right',q(1),[tuplet()]).score;
  const html=tupletBrackets(timeline(score,'right'),4);
  assert.equal((html.match(/class="tuplet-bracket"/g)||[]).length,2);
  assert.equal((html.match(/<b>3<\/b>/g)||[]).length,2);
  assert.doesNotMatch(html,/3:2/);
  assert.equal(tupletPreview(3,2,8),'3 個八分音符，共占 1 個四分音符的時間');
});
