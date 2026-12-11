export class TempoMap {
  constructor(bpm, unit = 1) {
    this.validate(bpm);
    if (!Number.isFinite(unit) || unit<=0) throw Error('無效的 BPM 單位');
    this.unit=unit;
    this.countInStart=-4*unit;
    this.segments = [{ beat:this.countInStart, time:-4*60000/bpm, bpm }];
  }
  validate(bpm) {
    if (!Number.isInteger(bpm) || bpm<40 || bpm>200) throw Error('BPM 必須是 40–200 的整數');
  }
  timeAt(beat) {
    const segment=this.segments.findLast(s=>s.beat<=beat) || this.segments[0];
    return segment.time+(beat-segment.beat)*60000/(segment.bpm*this.unit);
  }
  beatAt(time) {
    const segment=this.segments.findLast(s=>s.time<=time) || this.segments[0];
    return segment.beat+(time-segment.time)*segment.bpm*this.unit/60000;
  }
  set(bpm,beat) {
    this.validate(bpm);
    const time=this.timeAt(beat);
    this.segments=this.segments.filter(s=>s.beat<beat);
    if (this.segments.at(-1)?.bpm !== bpm) this.segments.push({beat,time,bpm});
  }
  boundary(time) {
    const pending=this.segments.find(s=>s.time>time+120);
    return pending && pending.beat>this.countInStart ? pending.beat : Math.ceil(this.beatAt(time+160)/this.unit-1e-9)*this.unit;
  }
}
