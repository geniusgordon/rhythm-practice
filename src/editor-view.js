import {DENOMINATORS,METERS} from './score-time.js';
const durationNames={1:'全音符',2:'二分音符',4:'四分音符',8:'八分音符',16:'十六分音符',32:'三十二分音符',64:'六十四分音符'};
export const durationLabel=(d,dots=0)=>`${['','附點','雙附點'][dots]}${durationNames[d]}`;
const durations=(selected=4)=>DENOMINATORS.map(d=>`<option value="${d}" ${d===selected?'selected':''}>${durationNames[d]}</option>`).join('');
export function editorMarkup() {
return `<main class="shell">
<header class="masthead"><a class="brand" href="/">拍間<span>BETWEEN BEATS</span></a><span class="edition">RHYTHM STUDIO / 自己的節奏</span><span id="storage-status" role="status"></span></header>
<section class="command-bar" aria-label="編輯與練習工具列">
 <div class="toolbar-row edit-toolbar" role="group" aria-label="音符編輯工具">
  <div class="tool-group"><button id="undo" title="復原">↶</button><button id="redo" title="重做">↷</button></div>
  <div class="tool-group"><label>手別<select id="hand"><option value="right" selected>右手</option><option value="left">左手</option></select></label><label>時值<select id="duration">${durations()}</select></label><label>附點<select id="dots"><option value="0">無</option><option value="1">單附點</option><option value="2">雙附點</option></select></label><button id="write-note" class="primary">＋ 音符</button><button id="write-rest">休止</button></div>
  <div class="tool-group"><button id="delete-event">刪除</button><button id="tie-event">延音線</button></div>
  <details class="tool-menu"><summary>三連音 ▾</summary><div class="menu-panel"><label>音符時值<select id="triplet-unit">${durations(8)}</select></label><p id="triplet-preview" role="status"></p><button id="insert-triplet" class="primary">輸入三連音</button></div></details>
  <details class="tool-menu" id="advanced"><summary>進階 ▾</summary><div class="menu-panel"><label>其他連音<select id="ratio"><option>2:3</option><option>5:4</option><option>7:4</option></select></label><label>音符時值<select id="tuplet-base">${durations(8)}</select></label><p id="tuplet-preview" role="status"></p><button id="insert-tuplet">輸入連音群組</button><hr><label>重音分組<input id="grouping" value="1+1+1+1" aria-label="重音分組，以加號分隔"></label><label>BPM 單位<select id="tempo-unit">${DENOMINATORS.flatMap(d=>[0,1,2].map(dots=>`<option value="${d}:${dots}" ${d===4&&dots===0?'selected':''}>${durationLabel(d,dots)}</option>`)).join('')}</select></label><button id="apply-timing">套用分組與單位</button></div></details>
  <div class="tool-group measure-tools"><label>拍號<select id="meter-preset">${METERS.map(m=>`<option ${m==='4/4'?'selected':''}>${m}</option>`).join('')}<option value="custom">自訂</option></select></label><button id="add-measure">＋ 小節</button><button id="remove-measure">− 小節</button><button id="swap">左右交換</button><button id="clear">清空</button></div>
  <div id="custom-meter" class="custom-meter" hidden><label>分子<input id="numerator" type="number" min="1" max="32" value="4"></label><label>分母<select id="denominator">${[2,4,8,16].map(d=>`<option ${d===4?'selected':''}>${d}</option>`).join('')}</select></label><button id="apply-meter">套用拍號</button></div>
  <label class="feel-control">演奏<select id="feel"><option value="straight">Straight</option><option value="swing">Swing 2:1</option></select></label>
 </div>
 <div class="toolbar-row playback-toolbar" role="group" aria-label="播放控制">
  <button id="start" class="primary">▶ 開始練習</button><button id="stop" disabled>■ 停止 · Esc</button>
  <div class="tool-group tempo-inline"><button id="slower" aria-label="降低速度">−</button><label>BPM<input id="bpm" type="number" min="40" max="200" value="90"></label><button id="faster" aria-label="提高速度">＋</button><span id="bpm-unit-label">四分 / BPM</span></div>
  <label>提示音<select id="audio-mode"><option value="beat">BPM 拍點＋分組重音</option><option value="subdivision">固定細分</option><option value="right">右手實際節奏</option><option value="left">左手實際節奏</option><option value="both" selected>雙手實際節奏</option></select></label>
  <label>細分<select id="audio-division"><option value="2">每拍 2 等分</option><option value="3">每拍 3 等分 · Straight</option><option value="4">每拍 4 等分 · Straight</option></select></label><span id="tempo-status" role="status">四拍預備 · 持續循環至停止</span>
 </div>
</section>
<div class="studio">
 <section class="panel workspace" aria-labelledby="editor-title"><div class="section-head"><div><p class="eyebrow">01 / COMPOSE</p><h1 id="editor-title">編排你的節奏</h1></div><span id="meter-label" class="meter"></span></div><p id="feel-indication"></p><div class="score-scroll" id="score-scroll"><div class="score" id="score"></div></div><div class="cursor-bar edit-toolbar"><button id="cursor-back" aria-label="游標移至前一事件">←</button><button id="cursor-forward" aria-label="游標移至下一事件">→</button><button id="cursor-start">回到起點</button><strong id="cursor-label"></strong></div><p id="editor-message" class="message" role="status">選擇時值，輸入第一個音符。空白不計分。</p><p class="tie-help">跨小節長音會自動連接；只敲第一個音。上方「延音線」可連接相鄰音符。</p></section>
 <section class="session-strip" id="practice" aria-label="練習狀態"><div class="session-overview"><strong id="session-state" role="status">準備好，再開始</strong><span id="cycle">無限循環 ∞</span><span class="key-guide">左手 QWERT / ASDFG / ZXCVB · 右手 YUIOP / HJKL / NM</span></div><div class="feedback-grid"><div class="feedback left"><span>左手</span><strong id="feedback-left">等待敲擊</strong><small id="offset-left">左側字母鍵</small></div><div class="feedback right"><span>右手</span><strong id="feedback-right">等待敲擊</strong><small id="offset-right">右側字母鍵</small></div></div><section id="results" hidden aria-labelledby="results-title"><h2 id="results-title">截至停止時的結果</h2><div id="summary"></div><button id="back-to-practice">返回練習</button></section></section>
</div>
<section class="panel feedback-history" aria-labelledby="feedback-title"><div class="feedback-heading"><div><p class="eyebrow">02 / SEE YOUR TIMING</p><h2 id="feedback-title">看見每一次敲擊</h2></div><label>檢視輪次<select id="feedback-cycle"><option value="latest">最新輪次</option><option value="previous">上一輪</option></select></label><span id="feedback-caption">開始練習後，標記留在時間軸上。</span></div><div class="feedback-scroll"><div id="feedback-score"></div></div><p class="feedback-legend">● 目標　│ 實際敲擊　連線：提早／延後　× 漏打　＋ 未配對（統計為多打）</p></section>
<p class="hardware-note">誤差以瀏覽器收到按鍵的時間計算；藍牙與鍵盤硬體會影響結果。清除網站資料會刪除樂段，且不會跨裝置同步。</p>
</main>`;
}
