(() => {
  const $=s=>document.querySelector(s),assert=(ok,text)=>{if(!ok)throw Error(text);};
  let dialogs=0;const original=window.confirm;
  window.confirm=()=>{dialogs++;return false;};
  try {
    assert(document.querySelectorAll('.overall-beat').length===4,'4/4 beat count');
    $('#insert-triplet').click();$('#insert-triplet').click();
    assert($('#cursor-label').textContent.includes('2 四分單位'),'triplet cursor advancement');
    assert(document.querySelectorAll('.tuplet-bracket').length===2,'consecutive triplets');
    const notes=[...document.querySelectorAll('.track.right .event.hit')];
    notes[2].click();$('#delete-event').click();
    assert(document.activeElement.dataset.id===notes[1].dataset.id,'delete focus previous child');
    $('#delete-event').click();
    assert(document.activeElement.dataset.id===notes[0].dataset.id,'consecutive delete');
    $('#delete-event').click();
    assert(!$('.event.selected'),'first event fallback');
    assert($('#cursor-label').textContent.includes('0 四分單位'),'fallback cursor start');
    assert(document.querySelectorAll('.tuplet-bracket').length===1,'empty group bracket remains');
    $('#cursor-start').click();$('#insert-triplet').click();
    assert(dialogs===0,'tuplet overwrite dialog');
    $('.track.right .event.hit').click();$('#duration').value='8';$('#write-rest').click();
    assert(dialogs===0,'rest overwrite dialog');
    $('#clear').click();assert(dialogs===1,'clear confirmation retained');
    assert(document.querySelectorAll('.tuplet-bracket').length===2,'cancelled clear changed content');
    $('#meter-preset').value='6/8';$('#meter-preset').dispatchEvent(new Event('change'));$('#apply-meter').click();
    assert(document.querySelectorAll('.overall-beat').length===6,'6/8 beat count');
    $('#add-measure').click();
    assert([...document.querySelectorAll('.overall-beat')].map(e=>e.textContent).join(',')==='1,2,3,4,5,6,1,2,3,4,5,6','measure beat reset');
    assert(document.documentElement.scrollHeight===innerHeight,'page vertical overflow');
    return JSON.stringify({passed:14,dialogs,beatCount:document.querySelectorAll('.overall-beat').length});
  }finally{window.confirm=original;}
})()
