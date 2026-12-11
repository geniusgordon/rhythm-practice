let nextId = 0;
const id = () => `event-${++nextId}`;
export function fraction(numerator, denominator = 1) {
  if (!Number.isSafeInteger(numerator) || numerator < 0 || !Number.isSafeInteger(denominator) || denominator <= 0) throw Error('無效的時間分數');
  let a = numerator, b = denominator;
  while (b) [a, b] = [b, a % b];
  return { numerator: numerator / a, denominator: denominator / a };
}
export const value = f => f.numerator / f.denominator;
export const add = (a, b) => fraction(a.numerator * b.denominator + b.numerator * a.denominator, a.denominator * b.denominator);
const multiply = (a, b) => fraction(a.numerator * b.numerator, a.denominator * b.denominator);
const equal = (a, b) => a.numerator * b.denominator === b.numerator * a.denominator;
const subtract = (a, b) => fraction(a.numerator * b.denominator - b.numerator * a.denominator, a.denominator * b.denominator);
export function note(denominator = 4, hit = true, dotted = false) {
  return { id: id(), kind: hit ? 'hit' : 'rest', denominator, dotted };
}
export function group(beats, count) {
  if (![1, 2].includes(beats) || count !== 3) throw Error('首版僅支援一拍或兩拍三連音');
  return { id: id(), kind: 'tuplet', actual: 3, normal: 2, base: beats === 1 ? 8 : 4, children: Array.from({ length: 3 }, () => note(beats === 1 ? 8 : 4)) };
}
function duration(node) {
  if (node.kind === 'tuplet') return multiply(node.children.reduce((s, n) => add(s, duration(n)), fraction(0)), fraction(node.normal, node.actual));
  if (![2, 4, 8, 16].includes(node.denominator) || typeof node.dotted !== 'boolean' || !['hit', 'rest'].includes(node.kind)) throw Error('不支援的音符時值');
  return fraction(node.dotted ? 6 : 4, node.denominator);
}
export function blankScore() {
  return { left: Array.from({ length: 8 }, () => note(4, false)), right: Array.from({ length: 8 }, () => note(4, false)) };
}
export function validateScore(score) {
  const ids = new Set();
  function checkId(node) {
    if (!node.id || ids.has(node.id)) throw Error('重複或缺少事件 ID');
    ids.add(node.id);
  }
  for (const hand of ['left', 'right']) {
    if (!Array.isArray(score[hand])) throw Error('缺少左右手節奏');
    let cursor = fraction(0);
    for (const node of score[hand]) {
      checkId(node);
      if (node.kind === 'tuplet') {
        if (node.actual !== 3 || node.normal !== 2 || ![4, 8].includes(node.base) || !Array.isArray(node.children) || !node.children.length) throw Error('無效的連音群組');
        for (const child of node.children) {
          checkId(child);
          if (child.kind === 'tuplet') throw Error('首版不支援巢狀連音');
          duration(child);
        }
        const expected = fraction(8, node.base);
        if (!equal(duration(node), expected)) throw Error('連音群組總時長不符');
        if (Math.floor(value(cursor) / 4) !== Math.ceil(value(add(cursor, expected)) / 4) - 1) throw Error('首版不支援跨小節連音');
      }
      const end = add(cursor, duration(node));
      if (Math.floor(value(cursor) / 4) !== Math.ceil(value(end) / 4) - 1) throw Error('音符不可跨小節');
      cursor = end;
    }
    if (!equal(cursor, fraction(8))) throw Error('每手節奏必須恰好八拍');
  }
  return score;
}
export function timeline(score, hand) {
  let cursor = fraction(0);
  return score[hand].flatMap(node => {
    const start = cursor;
    cursor = add(cursor, duration(node));
    if (node.kind !== 'tuplet') return [{ ...node, start, end: cursor, groupId: null }];
    let inner = start;
    return node.children.map(child => {
      const from = inner;
      inner = add(inner, multiply(duration(child), fraction(node.normal, node.actual)));
      return { ...child, start: from, end: inner, groupId: node.id, groupStart: start, groupEnd: cursor };
    });
  });
}
export function compileScore(score) {
  validateScore(score);
  return Object.fromEntries(['left', 'right'].map(hand => [hand, timeline(score, hand).filter(e => e.kind === 'hit').map(e => ({ eventId: e.id, onsetBeats: e.start }))]));
}
export function replaceRange(score, hand, start, end, nodes) {
  if (!['left','right'].includes(hand) || value(start) >= value(end)) throw Error('請選取有效範圍');
  let cursor = fraction(0), first = -1, last = -1;
  score[hand].forEach((node, index) => {
    if (equal(cursor, start)) first = index;
    cursor = add(cursor, duration(node));
    if (equal(cursor, end)) last = index + 1;
  });
  if (first < 0 || last <= first) throw Error('請選完整事件或完整連音群組，不可切斷群組');
  const total = nodes.reduce((s, n) => add(s, duration(n)), fraction(0));
  if (!equal(total, subtract(end, start))) throw Error('新時值必須等於選取範圍');
  const result = structuredClone(score);
  result[hand].splice(first, last - first, ...structuredClone(nodes));
  return validateScore(result);
}
export function writeDuration(score, hand, start, end, denominator, hit, dotted = false) {
  const first = note(denominator, hit, dotted);
  const newEnd = add(start, duration(first));
  if (value(newEnd) > value(end)) throw Error('時值超過選取範圍，請先延伸範圍');
  const nodes = [first];
  let cursor = newEnd;
  while (value(cursor) < value(end)) {
    const barEnd = fraction((Math.floor(value(cursor) / 4) + 1) * 4);
    const boundary = value(end) < value(barEnd) ? end : barEnd;
    const units = value(subtract(boundary, cursor)) * 8;
    if (!Number.isInteger(units)) throw Error('此範圍需要連音時值，請用切換或合併工具');
    const choices = [2,4,8,16].flatMap(d => [false,true].map(dot => ({ d, dot, units: value(duration(note(d,false,dot))) * 8 })));
    const solutions = Array(units + 1).fill(null);
    solutions[0] = [];
    for (let n=1; n<=units; n++) {
      for (const choice of choices) if (n >= choice.units && solutions[n-choice.units] !== null) {
        const candidate = [...solutions[n-choice.units], choice];
        if (solutions[n] === null || candidate.length < solutions[n].length) solutions[n] = candidate;
      }
    }
    if (solutions[units] === null) throw Error('剩餘時間無法用目前支援的休止符補滿，請調整範圍');
    nodes.push(...solutions[units].map(c => note(c.d,false,c.dot)));
    cursor = boundary;
  }
  return replaceRange(score,hand,start,end,nodes);
}
export function splitRange(score, hand, start, end, count) {
  const beats = value(subtract(end, start));
  let nodes;
  if (count === 3) nodes = [group(beats, count)];
  else if (beats === 1 && [2,4].includes(count)) nodes = Array.from({ length: count }, () => note(count * 4));
  else throw Error('請選一拍二／三／四等分，或兩拍三等分');
  return replaceRange(score, hand, start, end, nodes);
}
export function toggleRest(score, hand, eventId) {
  const result = structuredClone(score);
  const node = result[hand].flatMap(n => n.kind === 'tuplet' ? n.children : [n]).find(n => n.id === eventId);
  if (!node) throw Error('找不到事件');
  node.kind = node.kind === 'hit' ? 'rest' : 'hit';
  return validateScore(result);
}
export function mergeRange(score, hand, start, end, hit) {
  const events = timeline(score, hand).filter(e => value(e.start) >= value(start) && value(e.end) <= value(end));
  if (!events.length || !equal(events[0].start, start) || !equal(events.at(-1).end, end)) throw Error('請選完整事件');
  const groupId = events[0].groupId;
  if (events.some(e => e.groupId !== groupId)) throw Error('不可跨連音群組合併');
  const nominal = multiply(subtract(end, start), groupId ? fraction(3,2) : fraction(1));
  let merged;
  for (const d of [2,4,8,16]) for (const dot of [false,true]) {
    const candidate = note(d, hit, dot);
    if (equal(duration(candidate), nominal)) merged = candidate;
  }
  if (!merged) throw Error('合併結果不是首版支援的時值');
  if (!groupId) return replaceRange(score, hand, start, end, [merged]);
  const result = structuredClone(score), parent = result[hand].find(n => n.id === groupId);
  const index = parent.children.findIndex(n => n.id === events[0].id);
  parent.children.splice(index, events.length, merged);
  return validateScore(result);
}
export function preset(left = 3, right = 2) {
  const score = blankScore();
  for (const [hand, count] of [['left',left],['right',right]]) {
    score[hand] = Array.from({ length:8 }, () => count === 3 ? [group(1,3)] : Array.from({ length: count }, () => note(count * 4))).flat();
  }
  return validateScore(score);
}
export class History {
  constructor(score) { this.current = structuredClone(validateScore(score)); this.past = []; this.future = []; }
  get canUndo() { return this.past.length > 0; }
  get canRedo() { return this.future.length > 0; }
  apply(score) {
    validateScore(score);
    this.past.push(this.current);
    if (this.past.length > 100) this.past.shift();
    this.current = structuredClone(score); this.future = []; return this.current;
  }
  undo() { if (this.canUndo) { this.future.push(this.current); this.current = this.past.pop(); } return this.current; }
  redo() { if (this.canRedo) { this.past.push(this.current); this.current = this.future.pop(); } return this.current; }
}
