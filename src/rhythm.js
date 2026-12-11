import { TempoMap } from './tempo.js';
import { compileScore, value } from './score.js';

const LEFT = 'QWERTASDFGZXCVB';
const RIGHT = 'YUIOPHJKLNM';
export function handForCode(code) {
  if (!/^Key[A-Z]$/.test(code)) return null;
  const key = code.slice(3);
  return LEFT.includes(key) ? 'left' : RIGHT.includes(key) ? 'right' : null;
}
export const keyboardRows = [['QWERT','YUIOP'], ['ASDFG','HJKL'], ['ZXCVB','NM']];
const emptyStats = () => ({ hit:0, miss:0, extra:0, accurate:0, absoluteError:0 });
const EPSILON_MS = 1e-7;
export class Practice {
  constructor(score, bpm) {
    if (!Number.isInteger(bpm) || bpm < 40 || bpm > 200) throw Error('BPM 必須是 40–200 的整數');
    const compiled = compileScore(score);
    if (!compiled.left.length && !compiled.right.length) throw Error('請至少設定一個敲擊');
    this.beatMs = 60000 / bpm;
    this.cycleMs = 8 * this.beatMs;
    this.tempo = new TempoMap(bpm);
    this.pattern = Object.fromEntries(['left','right'].map(hand => {
      const events = compiled[hand].map(e => ({ ...e, timeMs: value(e.onsetBeats) * this.beatMs }));
      return [hand, events.map((e, i) => {
        const previous = i ? events[i-1].timeMs : events.at(-1).timeMs - this.cycleMs;
        const next = i < events.length-1 ? events[i+1].timeMs : events[0].timeMs + this.cycleMs;
        return { ...e, onset: value(e.onsetBeats), previous:previous/this.beatMs, next:next/this.beatMs, windowMs: Math.min(150, (e.timeMs-previous)/2, (next-e.timeMs)/2) };
      })];
    }));
    this.pending = [];
    this.nextCycle = 0;
    this.stats = { left:emptyStats(), right:emptyStats() };
    this.latest = { left:null, right:null };
    this.stopped = false;
    this.advance(-150);
  }
  refreshTarget(event) {
    const beat=event.cycle*8+event.onset;
    event.timeMs=this.tempo.timeAt(beat);
    event.windowMs=Math.min(150,(event.timeMs-this.tempo.timeAt(event.cycle*8+event.previous))/2,(this.tempo.timeAt(event.cycle*8+event.next)-event.timeMs)/2);
    return event;
  }
  setTempo(bpm,beat) {
    this.tempo.set(bpm,beat);
    this.pending.forEach(e=>this.refreshTarget(e));
  }
  advance(timeMs) {
    if (this.stopped) return;
    while (this.tempo.timeAt(this.nextCycle*8) <= timeMs + 150) {
      const cycle = this.nextCycle++;
      for (const hand of ['left','right']) for (const e of this.pattern[hand]) {
        this.pending.push(this.refreshTarget({ ...e, hand, cycle }));
      }
    }
    this.pending = this.pending.filter(e => {
      if (timeMs > e.timeMs + e.windowMs + EPSILON_MS) {
        this.stats[e.hand].miss++;
        this.latest[e.hand] = { kind:'miss', eventId:e.eventId, cycle:e.cycle };
        return false;
      }
      return true;
    });
  }
  tap(hand, timeMs) {
    if (this.stopped || !['left','right'].includes(hand)) return null;
    this.advance(timeMs);
    const first = this.pattern[hand][0] ? this.refreshTarget({...this.pattern[hand][0],cycle:0}):null;
    if (timeMs < this.tempo.timeAt(0) && (!first || timeMs < first.timeMs - first.windowMs - EPSILON_MS)) return null;
    const candidates = this.pending.filter(e => e.hand === hand && Math.abs(e.timeMs-timeMs) <= e.windowMs + EPSILON_MS);
    candidates.sort((a,b) => {
      const distance = Math.abs(a.timeMs-timeMs)-Math.abs(b.timeMs-timeMs);
      return Math.abs(distance) <= EPSILON_MS ? a.timeMs-b.timeMs : distance;
    });
    const target = candidates[0];
    let result;
    if (!target) {
      this.stats[hand].extra++;
      result = { kind:'extra' };
    } else {
      const offsetMs = timeMs-target.timeMs;
      const accurate = Math.abs(offsetMs) <= Math.min(40,target.windowMs/2) + EPSILON_MS;
      this.stats[hand].hit++;
      this.stats[hand].accurate += Number(accurate);
      this.stats[hand].absoluteError += Math.abs(offsetMs);
      this.pending.splice(this.pending.indexOf(target),1);
      result = { kind: accurate ? 'accurate' : offsetMs < 0 ? 'early' : 'late', offsetMs, eventId:target.eventId, cycle:target.cycle };
    }
    this.latest[hand] = result;
    return result;
  }
  stop(timeMs) {
    this.advance(timeMs);
    this.stopped = true;
    this.pending = [];
    return this.summary();
  }
  summary() {
    const all = emptyStats();
    for (const hand of ['left','right']) for (const key of Object.keys(all)) all[key] += this.stats[hand][key];
    const summarize = stats => ({ ...stats, meanError: stats.hit ? stats.absoluteError/stats.hit : null });
    return { all:summarize(all), left:summarize(this.stats.left), right:summarize(this.stats.right) };
  }
}
