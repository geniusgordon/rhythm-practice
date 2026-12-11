import './editor.css';
import {fraction as q,value,add,compare,equal,cycleLength,barLength,noteDuration,DENOMINATORS} from './score-time.js';
import {blankScore,validateScore,timeline,visualFragments,tuplet,History} from './score-model.js';
import {writeAt,replaceAt,deleteEvent,tieEvent,resizeMeasures,changeMeter,clearScore,removalNeedsConfirmation} from './score-edit.js';
import {Practice,handForCode,keyboardRows} from './practice.js';
import {RhythmAudio} from './editor-audio.js';
import {editorMarkup,durationLabel} from './editor-view.js';
import {feedbackMarkup} from './feedback-view.js';
import {rhythmSymbol,tupletBrackets,tupletPreview} from './notation-view.js';
const $=selector=>document.querySelector(selector);
$('#app').innerHTML=editorMarkup();
const history=new History(blankScore()),audio=new RhythmAudio(),held=new Set();
const names={left:'左手',right:'右手'};
let cursor={hand:'right',position:q(0),groupId:null},selectedId=null;
let practice=null,running=false,starting=false,frame=null,origin=0,attempt=0;
let feedbackSignature='',displayCycle=0;
$('#keyboard').innerHTML=keyboardRows.map(row=>`<div class="key-row">${row.map((keys,i)=>`<div class="key-half ${i?'right':'left'}">${[...keys].map(key=>`<kbd data-code="Key${key}">${key}</kbd>`).join('')}</div>`).join('')}</div>`).join('');
function message(text,error=false) {$('#editor-message').textContent=text;$('#editor-message').classList.toggle('error',error);}
function timingControls() {
  const score=history.current, {numerator,denominator}=score.meter;
  $('#numerator').value=numerator;$('#denominator').value=denominator;
  $('#meter-preset').value=[...$('#meter-preset').options].some(o=>o.value===`${numerator}/${denominator}`)?`${numerator}/${denominator}`:'custom';
  $('#grouping').value=score.grouping.join('+');
  for(const d of DENOMINATORS) for(const dots of [0,1,2]) if(equal(noteDuration(d,dots),score.tempoUnit)) {
    $('#tempo-unit').value=`${d}:${dots}`;
    $('#bpm-unit-label').textContent=`${durationLabel(d,dots)} / BPM`;
  }
  $('#meter-label').textContent=`${numerator}/${denominator} · ${score.measures} 小節循環`;
}
function updateCursor() {
  const score=history.current,length=cycleLength(score),bar=value(barLength(score));
  if(compare(cursor.position,length)>0) cursor.position=length;
  const valid=timeline(score,cursor.hand);
  if(cursor.groupId && !valid.some(e=>e.groupId===cursor.groupId && compare(cursor.position,e.groupStart)>=0 && compare(cursor.position,e.groupEnd)<0))cursor.groupId=null;
  $('#hand').value=cursor.hand;
  const position=value(cursor.position);
  $('#cursor-label').textContent=equal(cursor.position,length)?'樂段終點，請新增小節':`${names[cursor.hand]} · 第 ${Math.floor(position/bar)+1} 小節 · ${Number((position%bar).toFixed(3))} 四分單位${cursor.groupId?' · 連音內':''}`;
  $('#cursor').style.setProperty('--position',String(position/value(length)));
  document.querySelectorAll('.event').forEach(button=>{
    const selected=button.dataset.hand===cursor.hand && button.dataset.id===selectedId;
    button.classList.toggle('selected',selected);button.setAttribute('aria-pressed',String(selected));
  });
}
function renderScore() {
  const score=history.current,length=value(cycleLength(score)),bar=value(barLength(score));
  const fragments=['right','left'].flatMap(hand=>visualFragments(score,hand));
  const smallest=fragments.filter(e=>e.kind!=='gap').reduce((minimum,e)=>Math.min(minimum,value(e.end)-value(e.start)),bar);
  const width=Math.max(580,Math.min(160000,Math.max(score.measures*260,length/smallest*32+44)));
  $('#score').style.width=`${width}px`;
  const beatCount=score.measures*score.meter.numerator;
  const beats=`<div class="overall-beats" aria-label="共用拍點"><span>拍點</span><div>${Array.from({length:beatCount},(_,i)=>`<span class="overall-beat" data-beat="${i}" style="width:${100/beatCount}%">${i%score.meter.numerator+1}</span>`).join('')}</div></div>`;
  const lines=Array.from({length:score.measures+1},(_,i)=>`<i class="bar-line" style="left:${i/score.measures*100}%"></i>`).join('');
  $('#score').innerHTML=`<div class="score-ruler">${Array.from({length:score.measures},(_,i)=>`<span class="bar-label" style="left:${i/score.measures*100}%">第 ${i+1} 小節</span>`).join('')}</div>${beats}${['right','left'].map(hand=>`<div class="track ${hand}"><div class="track-name">${names[hand]}<small>${hand.toUpperCase()}</small></div><div class="track-events">${lines}${visualFragments(score,hand).map(event=>{
    const start=value(event.start),end=value(event.end),blank=event.kind==='gap';
    const label=blank?'空白':`${durationLabel(event.denominator,event.dots)}${event.kind==='rest'?'休止':'音符'}`;
    return `<button class="event ${event.kind} ${event.groupId?'tuplet':''} ${event.continuation?'continuation':''}" data-hand="${hand}" data-id="${event.id}" data-start="${event.start.numerator}:${event.start.denominator}" style="left:${start/length*100}%;width:${(end-start)/length*100}%" aria-label="${names[hand]}，第 ${Math.floor(start/bar)+1} 小節，${label}${event.groupId?`，${event.actual}:${event.normal} 連音`:''}${event.continuation?'，延續前段':''}${event.sustain?'，跨小節長音，圖示表示整個事件音值':''}">${blank?'<span>＋</span>':event.continuation?'<span aria-hidden="true">⌒</span>':rhythmSymbol(event.kind,event.denominator,event.dots)}${event.sustain||event.tieNext?'<span class="sustain-mark" aria-hidden="true">⌒</span>':''}</button>`;
  }).join('')}${tupletBrackets(timeline(score,hand),length)}</div></div>`).join('')}<div id="cursor" class="cursor"></div><div id="playhead" class="playhead" hidden></div>`;
  timingControls(); updateCursor(); controls(running||starting);renderFeedback(true);
}
function renderFeedback(force=false) {
  const position=practice?practice.tempo.beatAt((audio.now-origin)*1000):0;
  if(running) displayCycle=Math.max(0,Math.floor(position/practice.length));
  const cycle=$('#feedback-cycle').value==='previous'?Math.max(0,displayCycle-1):displayCycle;
  const signature=`${cycle}:${practice?.feedback.length}:${practice?.feedback.at(-1)?.actualTimeMs}:${practice?.feedback.at(-1)?.targetTimeMs}`;
  if(!force && signature===feedbackSignature) return;
  feedbackSignature=signature;
  const rendered=feedbackMarkup(practice?.score||history.current,practice,cycle);
  $('#feedback-score').innerHTML=rendered.html;$('#feedback-score').style.width=`${rendered.width}px`;
  $('#feedback-caption').textContent=practice?`第 ${cycle+1} 輪 · 保留最新兩輪及最多 2048 個未配對標記`:'開始練習後，標記留在時間軸上。';
}
function change(operation,text) {
  if(running||starting) return false;
  try {history.apply(operation());practice=null;displayCycle=0;selectedId=null;renderScore();message(text);return true;}
  catch(error){message(error.message,true);return false;}
}
function write(hit) {
  if(running||starting)return;
  try {
    const result=writeAt(history.current,cursor.hand,cursor.position,Number($('#duration').value),hit,Number($('#dots').value),cursor.groupId);
    if(change(()=>result.score,'已輸入，游標已前進。')) {
      cursor.position=result.end;
      const next=timeline(history.current,cursor.hand).find(e=>equal(e.start,cursor.position));
      cursor.groupId=next?.groupId??null;updateCursor();
    }
  }catch(error){message(error.message,true);}
}
$('#write-note').onclick=()=>write(true);$('#write-rest').onclick=()=>write(false);
$('#score').onclick=event=>{
  const button=event.target.closest('.event');if(!button||running||starting)return;
  const hand=button.dataset.hand, target=timeline(history.current,hand).find(e=>e.id===button.dataset.id);
  const clickedStart=button.dataset.start.split(':').map(Number);
  cursor={hand,position:target.kind==='gap'?q(...clickedStart):target.start,groupId:target.groupId};selectedId=target.id;updateCursor();
};
$('#hand').onchange=()=>{cursor.hand=$('#hand').value;cursor.groupId=null;selectedId=null;updateCursor();};
$('#cursor-start').onclick=()=>{cursor.position=q(0);cursor.groupId=null;selectedId=null;updateCursor();};
function moveCursor(direction) {
  const events=timeline(history.current,cursor.hand);
  const boundaries=[...events.map(e=>({position:e.start,id:e.id,groupId:e.groupId})),{position:cycleLength(history.current),id:null,groupId:null}];
  const next=direction>0?boundaries.find(e=>compare(e.position,cursor.position)>0):boundaries.findLast(e=>compare(e.position,cursor.position)<0);
  if(next){cursor.position=next.position;cursor.groupId=next.groupId;selectedId=next.id;updateCursor();}
}
$('#cursor-back').onclick=()=>moveCursor(-1);$('#cursor-forward').onclick=()=>moveCursor(1);
function insertTuplet(a,n,base) {
  try {
    const group=tuplet(a,n,base);
    if(cursor.groupId) throw Error('請選連音群組外的位置，不支援巢狀連音');
    const result=replaceAt(history.current,cursor.hand,cursor.position,[group]);
    if(change(()=>result.score,'已輸入連音，游標已移到整組後方。')) {
      cursor.position=result.end;
      cursor.groupId=timeline(history.current,cursor.hand).find(e=>equal(e.start,result.end))?.groupId??null;
      updateCursor();
    }
  }catch(error){message(error.message,true);}
}
$('#insert-triplet').onclick=()=>insertTuplet(3,2,Number($('#triplet-unit').value));
$('#insert-tuplet').onclick=()=>{const [a,n]=$('#ratio').value.split(':').map(Number);insertTuplet(a,n,Number($('#tuplet-base').value));};
function updateTupletPreview() {
  $('#triplet-preview').textContent=tupletPreview(3,2,Number($('#triplet-unit').value));
  const [a,n]=$('#ratio').value.split(':').map(Number);
  $('#tuplet-preview').textContent=tupletPreview(a,n,Number($('#tuplet-base').value));
}
for(const id of ['triplet-unit','ratio','tuplet-base'])$(`#${id}`).onchange=updateTupletPreview;
updateTupletPreview();
$('#delete-event').onclick=()=>{
  if(!selectedId)return message('先點選要刪除的事件。',true);
  const events=timeline(history.current,cursor.hand),index=events.findIndex(e=>e.id===selectedId);
  const previous=events.slice(0,index).findLast(e=>e.kind!=='gap');
  if(change(()=>deleteEvent(history.current,cursor.hand,selectedId),'已刪除，保留原本時間；已選取前一事件。')) {
    cursor.position=previous?.start??q(0);cursor.groupId=previous?.groupId??null;selectedId=previous?.id??null;
    updateCursor();
    if(previous)document.querySelector(`.event[data-hand="${cursor.hand}"][data-id="${previous.id}"]`)?.focus();
  }
};
$('#tie-event').onclick=()=>{
  if(!selectedId)return message('先點選延音起點。',true);
  change(()=>tieEvent(history.current,cursor.hand,selectedId),'已切換延音線；續音不重複計分。');
};
$('#add-measure').onclick=()=>change(()=>resizeMeasures(history.current,history.current.measures+1),'已為兩手新增一個空白小節。');
$('#remove-measure').onclick=()=>{
  try {if(removalNeedsConfirmation(history.current)&&!confirm('刪除末小節及其中內容？可復原。'))return;
    change(()=>resizeMeasures(history.current,history.current.measures-1),'已刪除末小節。');
  }catch(error){message(error.message,true);}
};
$('#meter-preset').onchange=()=>{
  if($('#meter-preset').value==='custom')return;
  const [n,d]=$('#meter-preset').value.split('/');$('#numerator').value=n;$('#denominator').value=d;
};
$('#apply-meter').onclick=()=>change(()=>changeMeter(history.current,Number($('#numerator').value),Number($('#denominator').value)),'拍號已更新，事件絕對時間保持不變。');
$('#apply-timing').onclick=()=>change(()=>{
  const grouping=$('#grouping').value.trim().split('+').map(Number),[d,dots]=$('#tempo-unit').value.split(':').map(Number);
  return validateScore({...structuredClone(history.current),grouping,tempoUnit:noteDuration(d,dots)});
},'重音分組與 BPM 單位已更新。');
$('#swap').onclick=()=>change(()=>({...history.current,left:history.current.right,right:history.current.left}),'已交換兩手，拍號與小節數不變。');
$('#clear').onclick=()=>{if(confirm('清空兩手內容？保留拍號與小節數，可復原。'))change(()=>clearScore(history.current),'樂段已清空。');};
for(const command of ['undo','redo']) $(`#${command}`).onclick=()=>{
  if(running||starting)return;
  history[command]();cursor.groupId=null;selectedId=null;practice=null;renderScore();message(command==='undo'?'已復原。':'已重做。');
};
function controls(active) {
  document.querySelectorAll('.workspace button,.workspace select,.workspace input').forEach(e=>e.disabled=active);
  $('#start').disabled=active;$('#stop').disabled=!active;
  if(!active){$('#undo').disabled=!history.canUndo;$('#redo').disabled=!history.canRedo;}
}
function updatePlayback() {
  const bpm=Number($('#bpm').value);
  if(!Number.isInteger(bpm)||bpm<40||bpm>200){$('#tempo-status').textContent='BPM 必須是 40–200 的整數';return;}
  if(!running)return;
  const time=(audio.now-origin)*1000;
  let boundary=practice.tempo.boundary(time);
  const pending=audio.settings.find(s=>practice.tempo.timeAt(s.beat)>time+120);
  if(pending)boundary=Math.min(boundary,pending.beat);
  practice.setTempo(bpm,boundary);audio.change($('#audio-mode').value,Number($('#audio-division').value),boundary);
  $('#tempo-status').textContent=`${bpm} BPM · 於下一個安全拍點生效`;
}
for(const [id,delta]of[['slower',-5],['faster',5]])$(`#${id}`).onclick=()=>{$('#bpm').value=Math.max(40,Math.min(200,Number($('#bpm').value)+delta));updatePlayback();};
for(const id of ['bpm','audio-mode','audio-division'])$(`#${id}`).onchange=updatePlayback;
function showFeedback(hand,result) {
  const labels={early:'提早',late:'延後',accurate:'準確',extra:'未配對',miss:'漏打'};
  $(`#feedback-${hand}`).textContent=labels[result.kind];
  $(`#offset-${hand}`).textContent=result.offsetMs===undefined?'位置已留在時間軸':`${result.offsetMs>=0?'+':''}${Math.round(result.offsetMs)} ms`;
}
function animate() {
  if(!running)return;
  const time=(audio.now-origin)*1000;practice.advance(time);
  $('#practice').dataset.timeMs=String(time);
  const position=practice.tempo.beatAt(time),playing=position>=0;
  $('#session-state').textContent=playing?'練習中 · 點此區敲擊':`預備 ${Math.max(1,Math.min(4,Math.ceil(-position/practice.unit)))}`;
  $('#cycle').textContent=playing?`第 ${Math.floor(position/practice.length)+1} 輪 · ∞`:'四拍後開始';
  const beatIndex=playing?Math.floor((position%practice.length)/(4/practice.score.meter.denominator)):-1;
  document.querySelectorAll('.overall-beat').forEach((beat,i)=>beat.classList.toggle('active',i===beatIndex));
  $('#playhead').hidden=!playing;$('#playhead').style.setProperty('--position',String((position%practice.length)/practice.length));
  for(const hand of ['left','right'])if(practice.latest[hand])showFeedback(hand,practice.latest[hand]);
  renderFeedback();frame=requestAnimationFrame(animate);
}
$('#start').onclick=async()=>{
  if(running||starting)return;
  const token=++attempt;
  try {
    const next=new Practice(history.current,Number($('#bpm').value));
    starting=true;controls(true);$('#session-state').textContent='啟動音訊…';
    await audio.ready();if(!starting||token!==attempt)return;
    practice=next;origin=audio.start(practice,$('#audio-mode').value,Number($('#audio-division').value));
    running=true;starting=false;displayCycle=0;held.clear();feedbackSignature='';
    $('#results').hidden=true;$('#practice').classList.remove('show-results');$('#feedback-cycle').value='latest';
    for(const hand of ['left','right']){$(`#feedback-${hand}`).textContent='等待敲擊';$(`#offset-${hand}`).textContent='聽四拍預備';}
    $('#practice').focus();message('練習期間停用編輯；BPM 與提示音仍可調整。');animate();
  }catch(error){if(token!==attempt)return;starting=false;running=false;audio.stop();controls(false);message(error.message,true);$('#session-state').textContent='尚未開始';}
};
function stop(reason='已停止') {
  if(!running&&!starting)return;
  ++attempt;starting=false;
  const time=running?(audio.now-origin)*1000:-1;
  const begun=running&&practice.tempo.beatAt(time)>=0, summary=running?practice.stop(time):null;
  if(running)displayCycle=Math.max(0,Math.floor(practice.tempo.beatAt(time)/practice.length));
  running=false;cancelAnimationFrame(frame);audio.stop();held.clear();controls(false);
  document.querySelectorAll('kbd.down').forEach(e=>e.classList.remove('down'));$('#playhead').hidden=true;
  document.querySelectorAll('.overall-beat.active').forEach(e=>e.classList.remove('active'));
  $('#session-state').textContent=begun?reason:`${reason} · 尚未開始`;
  if(summary&&begun){
    $('#summary').innerHTML=`<table><thead><tr><th>範圍</th><th>命中</th><th>漏打</th><th>多打</th><th>平均誤差</th></tr></thead><tbody>${[['all','整體'],['left','左手'],['right','右手']].map(([key,label])=>`<tr><th>${label}</th><td>${summary[key].hit}</td><td>${summary[key].miss}</td><td>${summary[key].extra}</td><td>${summary[key].meanError===null?'無命中':`${Math.round(summary[key].meanError)} ms`}</td></tr>`).join('')}</tbody></table><p>多打指未配對敲擊；尚未到期的目標不算漏打。</p>`;
    $('#results').hidden=false;$('#practice').classList.add('show-results');
  }
  renderFeedback(true);message(`${reason}。時間軸保留最新兩輪的回饋。`);
}
$('#stop').onclick=()=>stop();$('#back-to-practice').onclick=()=>{$('#results').hidden=true;$('#practice').classList.remove('show-results');};
$('#feedback-cycle').onchange=()=>renderFeedback(true);
window.addEventListener('keydown',event=>{
  if(event.code==='Escape'){stop();return;}
  if(!running||document.activeElement!==$('#practice')||event.repeat||event.isComposing||event.ctrlKey||event.altKey||event.metaKey||held.has(event.code))return;
  const hand=handForCode(event.code);if(!hand)return;
  event.preventDefault();held.add(event.code);document.querySelector(`[data-code="${event.code}"]`).classList.add('down');
  const result=practice.tap(hand,(audio.now-origin)*1000);if(result)showFeedback(hand,result);renderFeedback(true);
});
window.addEventListener('keyup',event=>{held.delete(event.code);document.querySelector(`[data-code="${event.code}"]`)?.classList.remove('down');});
window.addEventListener('blur',()=>stop('視窗失焦，練習已中止'));
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop('頁面隱藏，練習已中止');});
audio.onInterrupt=()=>stop('音訊暫停，練習已中止');
renderScore();
