import test from 'node:test';
import assert from 'node:assert/strict';
import {rhythmSymbol,tupletBrackets,tupletPreview} from '../src/notation-view.js';
import {blankScore,tuplet,timeline} from '../src/score-model.js';
import {replaceAt} from '../src/score-edit.js';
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
test('one bracket spans the entire group and simple triplets display only 3',()=>{
  let score=replaceAt(blankScore(),'right',q(0),[tuplet()]).score;
  score=replaceAt(score,'right',q(1),[tuplet()]).score;
  const html=tupletBrackets(timeline(score,'right'),4);
  assert.equal((html.match(/class="tuplet-bracket"/g)||[]).length,2);
  assert.equal((html.match(/<b>3<\/b>/g)||[]).length,2);
  assert.doesNotMatch(html,/3:2/);
  assert.equal(tupletPreview(3,2,8),'3 個八分音符，共占 1 個四分音符的時間');
});
