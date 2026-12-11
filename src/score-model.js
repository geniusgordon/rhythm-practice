import { fraction as q, add, multiply, divide, subtract, compare, equal, noteDuration, meterDefaults, barLength, cycleLength, validateTiming, LIMITS, DENOMINATORS } from './score-time.js';
export * from './score-time.js';
export const HANDS = Object.freeze(['left','right']);
export const RATIOS = Object.freeze(['3:2','2:3','5:4','7:4']);
let sequence=0;
const id=()=>`event-${++sequence}`;
export const note=(denominator=4,hit=true,dots=0)=>({id:id(),kind:hit?'hit':'rest',denominator,dots});
export const gap=duration=>({id:id(),kind:'gap',duration});
export function duration(node) {
  if (node.kind==='gap') return q(node.duration?.numerator,node.duration?.denominator);
  if (node.kind==='tuplet') return multiply(node.children.reduce((sum,child)=>add(sum,duration(child)),q(0)),q(node.normal,node.actual));
  if (!['hit','rest'].includes(node.kind)) throw Error('不支援的事件類型');
  return noteDuration(node.denominator,node.dots);
}
export function tuplet(actual=3,normal=2,base=8) {
  if (!RATIOS.includes(`${actual}:${normal}`) || !DENOMINATORS.includes(base)) throw Error('不支援的連音比例或基準時值');
  return {id:id(),kind:'tuplet',actual,normal,base,children:Array.from({length:actual},()=>note(base))};
}
export function blankScore(numerator=4,denominator=4,measures=1) {
  const score={...meterDefaults(numerator,denominator),measures};
  const length=cycleLength(score);
  return {...score,left:[gap(length)],right:[gap(length)]};
}
const quotientFloor=(a,b)=>{
  const ratio=divide(a,b);
  return Math.floor(ratio.numerator/ratio.denominator);
};
export function timeline(score,hand) {
  if (!HANDS.includes(hand)) throw Error('請選左右手');
  let cursor=q(0);
  return score[hand].flatMap(node=>{
    const start=cursor; cursor=add(cursor,duration(node));
    if (node.kind!=='tuplet') return [{...node,start,end:cursor,groupId:null}];
    let inner=start;
    return node.children.map(child=>{
      const from=inner; inner=add(inner,multiply(duration(child),q(node.normal,node.actual)));
      return {...child,start:from,end:inner,groupId:node.id,groupStart:start,groupEnd:cursor,actual:node.actual,normal:node.normal};
    });
  });
}
export function checkStructure(lists) {
  let nodes=0,leaves=0,groups=0;
  const inspect=node=>{
    if (!node || !['hit','rest','gap','tuplet'].includes(node.kind)) throw Error('不支援的事件類型');
    if (++nodes>LIMITS.nodes) throw Error(`事件節點上限為 ${LIMITS.nodes}`);
    if (['hit','rest'].includes(node.kind) && ++leaves>LIMITS.leaves) throw Error(`音符／休止上限為 ${LIMITS.leaves}`);
  };
  for (const list of lists) {
    if (!Array.isArray(list) || list.length>LIMITS.nodes) throw Error('事件節點超限或格式錯誤');
    for (const node of list) {
      inspect(node);
      if (node.kind!=='tuplet') continue;
      if (++groups>LIMITS.groups) throw Error(`連音群組上限為 ${LIMITS.groups}`);
      if (!Array.isArray(node.children) || !node.children.length || node.children.length>LIMITS.nodes-nodes) throw Error('連音內容節點超限或格式錯誤');
      for (const child of node.children) {
        if (child?.kind==='tuplet') throw Error('不支援巢狀連音');
        inspect(child);
      }
    }
  }
}
export function validateScore(score) {
  validateTiming(score);
  checkStructure(HANDS.map(hand=>score[hand]));
  const length=cycleLength(score), bar=barLength(score), ids=new Set();
  let leaves=0,groups=0,nodes=0,fragments=0;
  function checkNode(node) {
    if (++nodes>LIMITS.nodes) throw Error(`事件節點上限為 ${LIMITS.nodes}`);
    if (!node || typeof node.id!=='string' || !node.id || ids.has(node.id)) throw Error('重複或缺少事件 ID');
    ids.add(node.id);
    if (compare(duration(node),q(0))<=0) throw Error('事件時長必須大於零');
    if (node.kind!=='gap' && node.kind!=='tuplet' && ++leaves>LIMITS.leaves) throw Error(`音符／休止上限為 ${LIMITS.leaves}`);
    if (node.tieNext!==undefined && (node.tieNext!==true || node.kind!=='hit')) throw Error('延音線只能連接音符');
  }
  function checkTies(list) {
    list.forEach((node,i)=>{
      if (node.tieNext && list[i+1]?.kind!=='hit') throw Error('延音線必須連接同群組內的下一個音符，不可跨循環');
    });
  }
  for (const hand of HANDS) {
    if (!Array.isArray(score[hand]) || score[hand].length>LIMITS.nodes) throw Error('缺少左右手節奏或節點超限');
    let cursor=q(0);
    for (const node of score[hand]) {
      if (node?.kind==='tuplet') {
        if (++groups>LIMITS.groups) throw Error(`連音群組上限為 ${LIMITS.groups}`);
        if (!RATIOS.includes(`${node.actual}:${node.normal}`) || !DENOMINATORS.includes(node.base) || !Array.isArray(node.children) || !node.children.length || node.children.length>LIMITS.leaves) throw Error('無效的連音群組');
        for (const child of node.children) {
          if (child?.kind==='tuplet') throw Error('不支援巢狀連音');
          checkNode(child);
        }
        checkTies(node.children);
        if (!equal(duration(node),q(node.normal*4,node.base))) throw Error('連音群組總時長不符');
        const end=add(cursor,duration(node));
        if (compare(end,multiply(bar,q(quotientFloor(cursor,bar)+1)))>0) throw Error('連音群組不可跨小節');
      }
      checkNode(node);
      const end=add(cursor,duration(node));
      if (compare(end,length)>0) throw Error('事件超出樂段');
      cursor=end;
    }
    checkTies(score[hand]);
    if (!equal(cursor,length)) throw Error('每手節奏必須恰好填滿樂段');
    // Count fragments before the renderer allocates them.
    for (const event of timeline(score,hand)) {
      const endRatio=divide(event.end,bar);
      fragments+=Math.ceil(endRatio.numerator/endRatio.denominator)-quotientFloor(event.start,bar);
      if (fragments>LIMITS.fragments) throw Error(`顯示片段上限為 ${LIMITS.fragments}`);
    }
  }
  return score;
}
export function compileScore(score) {
  validateScore(score);
  return Object.fromEntries(HANDS.map(hand=>{
    const events=timeline(score,hand);
    return [hand,events.filter((event,i)=>event.kind==='hit' && !(events[i-1]?.tieNext && events[i-1].groupId===event.groupId)).map(event=>({eventId:event.id,onsetBeats:event.start}))];
  }));
}
export function visualFragments(score,hand) {
  const bar=barLength(score);
  return timeline(score,hand).flatMap(event=>{
    const result=[]; let start=event.start;
    while (compare(start,event.end)<0) {
      const boundary=multiply(bar,q(quotientFloor(start,bar)+1));
      const end=compare(event.end,boundary)<0 ? event.end:boundary;
      result.push({...event,start,end,sourceStart:event.start,sourceEnd:event.end,continuation:!equal(start,event.start),sustain:event.kind==='hit' && compare(end,event.end)<0});
      start=end;
    }
    return result;
  });
}
export function coalesce(nodes) {
  const result=[];
  for (const node of nodes) {
    const last=result.at(-1);
    if (last?.kind==='gap' && node.kind==='gap') last.duration=add(last.duration,node.duration);
    else result.push(structuredClone(node));
  }
  return result;
}
export function cleanTies(nodes) {
  nodes.forEach((node,i)=>{
    if (node.kind==='tuplet') cleanTies(node.children);
    if (node.tieNext && nodes[i+1]?.kind!=='hit') delete node.tieNext;
  });
  return nodes;
}
export class History {
  constructor(score) { this.current=structuredClone(validateScore(score)); this.past=[]; this.future=[]; }
  get canUndo() { return this.past.length>0; }
  get canRedo() { return this.future.length>0; }
  apply(score) {
    validateScore(score); this.past.push(this.current);
    if (this.past.length>100) this.past.shift();
    this.current=structuredClone(score); this.future=[]; return this.current;
  }
  undo() { if (this.canUndo) { this.future.push(this.current); this.current=this.past.pop(); } return this.current; }
  redo() { if (this.canRedo) { this.past.push(this.current); this.current=this.future.pop(); } return this.current; }
}
