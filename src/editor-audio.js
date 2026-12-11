import {RhythmAudio as AudioBase} from './audio.js';
import {soundEvents} from './sound-events.js';
export class RhythmAudio extends AudioBase {
  start(practice,mode,subdivision=2) {
    this.stop(); this.practice=practice;
    this.settings=[{beat:practice.tempo.countInStart,mode,subdivision}];
    this.origin=this.now+.15-practice.tempo.timeAt(practice.tempo.countInStart)/1000;
    this.scheduledThrough=practice.tempo.countInStart;
    const schedule=()=>{
      const horizon=practice.tempo.beatAt((this.now+.12-this.origin)*1000);
      if (horizon<=this.scheduledThrough) return;
      let from=Math.max(this.scheduledThrough,practice.tempo.beatAt((this.now-this.origin)*1000));
      while(from<horizon-1e-10) {
        const setting=this.settings.findLast(s=>s.beat<=from+1e-10)||this.settings[0];
        const next=this.settings.find(s=>s.beat>from+1e-10);
        const end=Math.min(horizon,next?.beat??Infinity);
        for(const event of soundEvents(practice,from,end,setting.mode,setting.subdivision)) {
          const time=this.origin+practice.tempo.timeAt(event.position)/1000;
          if(time>=this.now) this.tone(time,event.frequency,event.volume);
        }
        from=end;
      }
      this.scheduledThrough=horizon;
      const preceding=this.settings.findLastIndex(s=>s.beat<=horizon);
      if(preceding>0) this.settings.splice(0,preceding);
    };
    this.timer=setInterval(schedule,25); schedule(); return this.origin;
  }
}
