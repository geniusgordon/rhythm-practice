(async()=>{
const {mountLegacyEditor}=await import('/src/legacy-editor.js');
const assert=(value,message)=>{if(!value)throw Error(message);};
const host=document.createElement('div');
const dispose=mountLegacyEditor(host);
assert(host.querySelectorAll('.shell').length===1,'missing mounted editor');
host.querySelector('#write-note').click();
assert(host.querySelectorAll('.event.hit').length>=1,'note entry failed');
dispose();
assert(host.children.length===0,'cleanup leaves owned DOM');
const disposeAgain=mountLegacyEditor(host);
assert(host.querySelectorAll('.shell').length===1,'remount duplicates shell');
let resume;
const previous=window.AudioContext;
let closed=0,starts=0;
window.AudioContext=class {
  state='suspended';currentTime=0;
  addEventListener(){}
  resume(){return new Promise(resolve=>{resume=resolve;});}
  close(){closed++;this.state='closed';return Promise.resolve();}
  createOscillator(){starts++;throw Error('stale start created an oscillator');}
};
try {
  host.querySelector('#start').click();
  assert(typeof resume==='function','start did not reach async audio resume');
  disposeAgain();resume();
  await Promise.resolve();await Promise.resolve();await Promise.resolve();
  assert(closed===1,'audio context not closed');
  assert(starts===0,'stale start schedules audio');
  assert(host.children.length===0,'stale completion restores DOM');
}finally{window.AudioContext=previous;}
return JSON.stringify({passed:7,closed,starts});
})()
