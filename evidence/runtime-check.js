(async () => {
  const $ = s=>document.querySelector(s);
  const assert = (c,m)=>{if(!c) throw Error(m);};
  const send = (code,type='keydown',extra={})=>window.dispatchEvent(new KeyboardEvent(type,{code,bubbles:true,...extra}));
  assert(!$('#stop').disabled,'use a real browser click to start before this check');
  const beat=300, cycle=2400;
  const now=Number($('#practice').dataset.timeMs);
  const base=Math.max(0,Math.ceil((now+200)/cycle)*cycle);
  const at = ms=>new Promise((resolve,reject)=>{
    const deadline=performance.now()+6000;
    function check(){
      if(performance.now()>deadline) return reject(Error(`timing check timeout at ${$('#practice').dataset.timeMs}`));
      if(Number($('#practice').dataset.timeMs)>=ms) resolve(); else setTimeout(check,2);
    } check();
  });
  await at(base+110);
  send('KeyF'); send('KeyF','keyup');
  assert($('#feedback-left').textContent==='延後','known late left tap');
  const offset=$('#offset-left').textContent;
  send('KeyA','keydown',{repeat:true}); send('KeyS','keydown',{isComposing:true}); send('KeyD','keydown',{ctrlKey:true});
  assert($('#offset-left').textContent===offset,'repeat composition modifier ignored');
  send('KeyJ'); send('KeyJ','keyup');
  assert($('#feedback-right').textContent==='準確','known right hit');
  send('KeyG'); send('KeyG'); send('KeyG','keyup');
  $('#stop').click();
  assert(!$('#start').disabled && $('#stop').disabled,'controls restored');
  assert(!document.querySelector('kbd.down'),'keys cleared');
  return {passed:true,summary:$('#summary').innerText};
})();
