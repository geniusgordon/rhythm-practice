(() => {
  const $=s=>document.querySelector(s);
  const assert=(ok,text)=>{if(!ok)throw Error(text);};
  $('#advanced').open=true;
  $('#insert-triplet').click();
  $('.track.right .event.hit').click();
  $('#delete-event').click();
  $('.track.right .event.gap').click();
  $('#duration').value='16';
  $('#write-note').click();
  assert(!$('#editor-message').classList.contains('error'),$('#editor-message').textContent);
  assert($('#cursor-label').textContent.includes('連音內'),'lost group context');
  assert($('.track.right .event.hit').getAttribute('aria-label').includes('十六分音符'),'child input did not succeed');
  assert([...document.querySelectorAll('.track-name')][0].textContent.includes('右手'),'right hand not above left');
  assert([...document.querySelectorAll('.feedback-lane>span')][0].textContent==='右手','feedback order');
  assert(document.documentElement.scrollHeight===innerHeight,'page vertical overflow');
  return JSON.stringify({passed:6,cursor:$('#cursor-label').textContent,message:$('#editor-message').textContent,height:document.documentElement.scrollHeight});
})()
