import React, {useEffect,useRef,useState} from 'react';
import {DENOMINATORS,METERS,equal,fraction as q} from './score-time.js';
import {durationLabel} from './editor-view.js';
import {tupletPreview} from './notation-view.js';
const durations=DENOMINATORS.map(d=>({value:String(d),label:durationLabel(d)}));
function Options({items}) {return items.map(item=>typeof item==='string'?<option key={item}>{item}</option>:<option key={item.value} value={item.value}>{item.label}</option>);}
function Field({label,id,value,onChange,items,disabled=false}) {return <label>{label}<select id={id} value={value} disabled={disabled} onChange={event=>onChange(event.target.value)}><Options items={items}/></select></label>;}
function Menu({name,title,editor,children}) {
  const ref=useRef(null),open=editor.state.menu===name;
  useEffect(()=>{
    if(!open)return;
    const close=event=>{if(!ref.current.contains(event.target))editor.set('menu',null);};
    document.addEventListener('pointerdown',close);return ()=>document.removeEventListener('pointerdown',close);
  },[open]);
  return <details ref={ref} id={name==='advanced'?'advanced':undefined} className="tool-menu" open={open}><summary onClick={event=>{event.preventDefault();editor.set('menu',open?null:name);}}>{title} ▾</summary><div className="menu-panel"><button className="menu-close" onClick={()=>{editor.set('menu',null);ref.current.querySelector('summary').focus();}}>關閉 ×</button>{children}</div></details>;
}
export function Toolbar({editor}) {
  const {state:s,score}=editor,disabled=s.running||s.starting;
  const meter=`${score.meter.numerator}/${score.meter.denominator}`;
  const [custom,setCustom]=useState(!METERS.includes(meter)),[numerator,setNumerator]=useState(score.meter.numerator),[denominator,setDenominator]=useState(score.meter.denominator);
  const [grouping,setGrouping]=useState(score.grouping.join('+'));
  const unit=DENOMINATORS.flatMap(d=>[0,1,2].map(dots=>({value:`${d}:${dots}`,label:durationLabel(d,dots)})));
  const selectedUnit=unit.find(item=>{const[d,dots]=item.value.split(':').map(Number);return equal(q(4*(2**(dots+1)-1),d*2**dots),score.tempoUnit);})?.value??'4:0';
  const [tempoUnit,setTempoUnit]=useState(selectedUnit);
  useEffect(()=>{setNumerator(score.meter.numerator);setDenominator(score.meter.denominator);setCustom(!METERS.includes(meter));setGrouping(score.grouping.join('+'));setTempoUnit(selectedUnit);},[score]);
  const field=(label,id,value,onChange,items)=> <Field label={label} id={id} value={value} onChange={onChange} items={items} disabled={disabled}/>;
  return <section className="command-bar" aria-label="編輯與練習工具列">
   <div className="toolbar-row edit-toolbar" role="group" aria-label="音符編輯工具">
    <div className="tool-group"><button id="undo" title="復原" disabled={disabled||!s.history.canUndo} onClick={()=>editor.history('undo')}>↶</button><button id="redo" title="重做" disabled={disabled||!s.history.canRedo} onClick={()=>editor.history('redo')}>↷</button></div>
    <div className="tool-group">{field('手別','hand',s.cursor.hand,editor.setHand,[{value:'right',label:'右手'},{value:'left',label:'左手'}])}{field('時值','duration',s.duration,v=>editor.set('duration',Number(v)),durations)}{field('附點','dots',s.dots,v=>editor.set('dots',Number(v)),[{value:'0',label:'無'},{value:'1',label:'單附點'},{value:'2',label:'雙附點'}])}<button id="write-note" className="primary" disabled={disabled} onClick={()=>editor.write(true)}>＋ 音符</button><button id="write-rest" disabled={disabled} onClick={()=>editor.write(false)}>休止</button></div>
    <div className="tool-group"><button id="delete-event" disabled={disabled} onClick={editor.remove}>刪除</button><button id="tie-event" disabled={disabled} onClick={editor.tie}>延音線</button></div>
    <Menu name="triplet" title="三連音" editor={editor}>{field('音符時值','triplet-unit',s.tripletUnit,v=>editor.set('tripletUnit',Number(v)),durations)}<p id="triplet-preview" role="status">{tupletPreview(3,2,s.tripletUnit)}</p><button id="insert-triplet" className="primary" disabled={disabled} onClick={()=>editor.insertTuplet(3,2,s.tripletUnit)}>輸入三連音</button></Menu>
    <Menu name="advanced" title="進階" editor={editor}>{field('其他連音','ratio',s.ratio,v=>editor.set('ratio',v),['2:3','5:4','7:4'])}{field('音符時值','tuplet-base',s.tupletBase,v=>editor.set('tupletBase',Number(v)),durations)}<p id="tuplet-preview" role="status">{tupletPreview(...s.ratio.split(':').map(Number),s.tupletBase)}</p><button id="insert-tuplet" disabled={disabled} onClick={()=>editor.insertTuplet(...s.ratio.split(':').map(Number),s.tupletBase)}>輸入連音群組</button><hr/><label>重音分組<input id="grouping" disabled={disabled} value={grouping} onChange={e=>setGrouping(e.target.value)} aria-label="重音分組，以加號分隔"/></label>{field('BPM 單位','tempo-unit',tempoUnit,setTempoUnit,unit)}<button id="apply-timing" disabled={disabled} onClick={()=>editor.timing(grouping.trim().split('+').map(Number),...tempoUnit.split(':').map(Number))}>套用分組與單位</button></Menu>
    <div className="tool-group measure-tools">{field('拍號','meter-preset',custom?'custom':meter,v=>{if(v==='custom'){setCustom(true);return;}editor.meter(...v.split('/').map(Number));},[...METERS,{value:'custom',label:'自訂'}])}<button id="add-measure" disabled={disabled} onClick={editor.addMeasure}>＋ 小節</button><button id="remove-measure" disabled={disabled} onClick={editor.removeMeasure}>− 小節</button><button id="swap" disabled={disabled} onClick={editor.swap}>左右交換</button><button id="clear" disabled={disabled} onClick={editor.clear}>清空</button></div>
    <div id="custom-meter" className="custom-meter" hidden={!custom}><label>分子<input id="numerator" type="number" min="1" max="32" disabled={disabled} value={numerator} onChange={e=>setNumerator(e.target.value)}/></label>{field('分母','denominator',denominator,setDenominator,['2','4','8','16'])}<button id="apply-meter" disabled={disabled} onClick={()=>editor.meter(Number(numerator),Number(denominator))}>套用拍號</button></div>
    <label className="feel-control">演奏<select id="feel" disabled={disabled} value={score.feel??'straight'} onChange={e=>editor.feel(e.target.value)}><option value="straight">Straight</option><option value="swing">Swing 2:1</option></select></label>
   </div>
   <div className="toolbar-row playback-toolbar" role="group" aria-label="播放控制">
    <button id="start" className="primary" disabled={disabled} onClick={editor.start}>▶ 開始練習</button><button id="stop" disabled={!disabled} onClick={()=>editor.stop()}>■ 停止 · Esc</button>
    <div className="tool-group tempo-inline"><button id="slower" aria-label="降低速度" onClick={()=>editor.updatePlayback({bpm:Math.max(40,Math.min(200,Number(s.settings.bpm)-5))})}>−</button><label>BPM<input id="bpm" type="number" min="40" max="200" value={s.settings.bpm} onChange={e=>editor.updatePlayback({bpm:e.target.value})}/></label><button id="faster" aria-label="提高速度" onClick={()=>editor.updatePlayback({bpm:Math.max(40,Math.min(200,Number(s.settings.bpm)+5))})}>＋</button><span id="bpm-unit-label">{unit.find(item=>item.value===selectedUnit)?.label} / BPM</span></div>
    <Field label="提示音" id="audio-mode" value={s.settings.mode} onChange={mode=>editor.updatePlayback({mode})} items={[{value:'beat',label:'BPM 拍點＋分組重音'},{value:'subdivision',label:'固定細分'},{value:'right',label:'右手實際節奏'},{value:'left',label:'左手實際節奏'},{value:'both',label:'雙手實際節奏'}]}/>
    <Field label="細分" id="audio-division" value={s.settings.subdivision} onChange={v=>editor.updatePlayback({subdivision:Number(v)})} items={[{value:'2',label:score.feel==='swing'&&equal(score.tempoUnit,q(1))?'每拍 2 分 · Swing 2:1':'每拍 2 等分 · Straight'},{value:'3',label:'每拍 3 等分 · Straight'},{value:'4',label:'每拍 4 等分 · Straight'}]}/><span id="tempo-status" role="status">{s.tempoStatus}</span>
   </div>
  </section>;
}
