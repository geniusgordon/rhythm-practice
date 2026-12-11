import { fraction as q, add, subtract, multiply, compare, equal, cycleLength, barLength, meterDefaults, validateTiming, LIMITS } from './score-time.js';
import { HANDS, note, gap, duration, timeline, coalesce, cleanTies, validateScore, checkStructure } from './score-model.js';

function replaceNodes(list,start,end,nodes) {
  let cursor=q(0), touched=false;
  const before=[],after=[];
  for (const node of list) {
    const from=cursor; cursor=add(cursor,duration(node));
    if (compare(cursor,start)<=0) before.push(node);
    else if (compare(from,end)>=0) after.push(node);
    else {
      if (node.kind!=='gap') {
        touched=true;
        if (compare(from,start)<0 || compare(cursor,end)>0) throw Error('不可切斷既有音符、休止或連音群組，請選完整事件');
      } else {
        if (compare(from,start)<0) before.push(gap(subtract(start,from)));
        if (compare(cursor,end)>0) after.push(gap(subtract(cursor,end)));
      }
    }
  }
  if (compare(end,cursor)>0) throw Error('時值超出樂段，請先新增小節');
  const originalNext=new Map(list.map((node,i)=>[node.id,list[i+1]?.id]));
  const joined=[...structuredClone(before),...structuredClone(nodes),...structuredClone(after)];
  joined.forEach((node,i)=>{
    if (node.tieNext && originalNext.has(node.id) && originalNext.get(node.id)!==joined[i+1]?.id) delete node.tieNext;
  });
  return {nodes:coalesce(cleanTies(joined)),touched};
}
export function replaceAt(score,hand,start,nodes) {
  validateScore(score);
  if (!HANDS.includes(hand) || !Array.isArray(nodes) || !nodes.length || nodes.length>LIMITS.nodes) throw Error('請選有效事件與手別');
  checkStructure([nodes]);
  const result=structuredClone(score);
  const target=timeline(score,hand).find(event=>event.groupId && compare(start,event.start)>=0 && compare(start,event.end)<0);
  let end, replacement;
  const total=nodes.reduce((sum,node)=>add(sum,duration(node)),q(0));
  if (target && compare(start,target.groupStart)>0) {
    const parent=result[hand].find(node=>node.id===target.groupId);
    const offset=multiply(subtract(start,target.groupStart),q(parent.actual,parent.normal));
    replacement=replaceNodes(parent.children,offset,add(offset,total),nodes);
    parent.children=replacement.nodes;
    end=add(start,multiply(total,q(parent.normal,parent.actual)));
  } else {
    end=add(start,total);
    replacement=replaceNodes(result[hand],start,end,nodes);
    result[hand]=replacement.nodes;
  }
  return {score:validateScore(result),end,requiresConfirmation:replacement.touched};
}
export function writeAt(score,hand,start,denominator,hit=true,dots=0,groupId=null) {
  // A group-start cursor needs an explicit group ID to distinguish child entry from whole-group replacement.
  if (!groupId) return replaceAt(score,hand,start,[note(denominator,hit,dots)]);
  validateScore(score);
  const result=structuredClone(score), parent=result[hand]?.find(node=>node.id===groupId);
  const event=timeline(score,hand).find(e=>e.groupId===groupId);
  if (!parent || !event || compare(start,event.groupStart)<0 || compare(start,event.groupEnd)>=0) throw Error('游標不在連音群組內');
  const offset=multiply(subtract(start,event.groupStart),q(parent.actual,parent.normal));
  const node=note(denominator,hit,dots), end=add(offset,duration(node));
  const replacement=replaceNodes(parent.children,offset,end,[node]);
  parent.children=replacement.nodes;
  return {score:validateScore(result),end:add(start,multiply(duration(node),q(parent.normal,parent.actual))),requiresConfirmation:replacement.touched};
}
export function deleteEvent(score,hand,eventId) {
  const result=structuredClone(score);
  let found=false;
  function remove(list) {
    return coalesce(cleanTies(list.map(node=>{
      if (node.id===eventId) {found=true; return gap(duration(node));}
      if (node.kind==='tuplet') {
        node.children=remove(node.children);
        if (node.children.every(child=>child.kind==='gap')) return gap(duration(node));
      }
      return node;
    })));
  }
  if (!HANDS.includes(hand)) throw Error('請選左右手');
  result[hand]=remove(result[hand]);
  if (!found) throw Error('找不到事件');
  return validateScore(result);
}
export function tieEvent(score,hand,eventId) {
  const result=structuredClone(score);
  if (!HANDS.includes(hand)) throw Error('請選左右手');
  let found=false;
  for (const list of [result[hand],...result[hand].filter(n=>n.kind==='tuplet').map(n=>n.children)]) {
    const i=list.findIndex(node=>node.id===eventId);
    if (i<0) continue;
    if (list[i].kind!=='hit' || list[i+1]?.kind!=='hit') throw Error('只能延音至同群組內相鄰的下一個音符');
    if (list[i].tieNext) delete list[i].tieNext; else list[i].tieNext=true;
    found=true; break;
  }
  if (!found) throw Error('找不到事件');
  return validateScore(result);
}
export function resizeMeasures(score,measures) {
  validateScore(score);
  const result={...structuredClone(score),measures}, oldLength=cycleLength(score), length=cycleLength(result);
  for (const hand of HANDS) {
    if (compare(length,oldLength)>0) result[hand]=coalesce([...result[hand],gap(subtract(length,oldLength))]);
    else if (compare(length,oldLength)<0) {
      const events=timeline(score,hand);
      if (events.some(e=>e.kind!=='gap' && compare(e.start,length)<0 && compare(e.end,length)>0)) throw Error('事件跨越刪除邊界，請先刪除或修改該事件');
      let cursor=q(0);
      result[hand]=coalesce(cleanTies(result[hand].flatMap(node=>{
        const start=cursor; cursor=add(cursor,duration(node));
        if (compare(start,length)>=0) return [];
        if (compare(cursor,length)>0) {
          if (node.kind!=='gap') throw Error('連音群組跨越刪除邊界');
          return [gap(subtract(length,start))];
        }
        return [node];
      })));
    }
  }
  return validateScore(result);
}
export function changeMeter(score,numerator,denominator) {
  validateScore(score);
  const metadata=meterDefaults(numerator,denominator), result={...structuredClone(score),...metadata};
  validateTiming(result);
  const oldLength=cycleLength(score), length=cycleLength(result);
  for (const hand of HANDS) {
    if (compare(length,oldLength)>0) result[hand]=coalesce([...result[hand],gap(subtract(length,oldLength))]);
    else if (compare(length,oldLength)<0) {
      if (timeline(score,hand).some(e=>e.kind!=='gap' && compare(e.end,length)>0)) throw Error('新拍號會截斷內容，請先新增小節或移除內容');
      let cursor=q(0);
      result[hand]=coalesce(result[hand].flatMap(node=>{
        const start=cursor; cursor=add(cursor,duration(node));
        if (compare(start,length)>=0) return [];
        return compare(cursor,length)>0 ? [gap(subtract(length,start))]:[node];
      }));
    }
  }
  return validateScore(result);
}
export function clearScore(score) {
  const result=structuredClone(score), length=cycleLength(score);
  for (const hand of HANDS) result[hand]=[gap(length)];
  return validateScore(result);
}
export function removalNeedsConfirmation(score) {
  if (score.measures<=1) throw Error('至少保留一小節');
  const boundary=subtract(cycleLength(score),barLength(score));
  return HANDS.some(hand=>timeline(score,hand).some(e=>e.kind!=='gap' && compare(e.end,boundary)>0));
}
