(() => {
  const $=s=>document.querySelector(s);
  const assert=(ok,text)=>{if(!ok)throw Error(text);};
  for(let i=0;i<4;i++)$('#write-note').click();
  const scroll=$('#score-scroll');
  assert(scroll.scrollWidth===scroll.clientWidth,'four quarters create unwanted horizontal overflow');
  const filled={client:scroll.clientWidth,scroll:scroll.scrollWidth};
  for(let i=0;i<4;i++)$('#undo').click();
  $('#cursor-start').click();
  $('#duration').value='64';$('#write-note').click();
  const width=$('.event.hit').getBoundingClientRect().width;
  assert(width>=32,'dense note symbol is too narrow');
  assert(scroll.scrollWidth>scroll.clientWidth,'dense notes need deliberate horizontal scroll');
  assert(document.documentElement.scrollHeight===innerHeight,'page vertical overflow');
  return JSON.stringify({passed:4,filled,denseWidth:width,denseScroll:scroll.scrollWidth});
})()
