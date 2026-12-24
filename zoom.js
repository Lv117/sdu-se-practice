'use strict';
// All three practice pages use the same picture dialog.
(()=>{
  const dialog=document.getElementById('zoom');
  const image=dialog.querySelector('img');
  const toggle=document.getElementById('fit');
  function setFit(fit){
    dialog.classList.toggle('fit',fit);
    toggle.textContent=fit?'放大查看':'适应窗口';
    image.parentElement.scrollTo(0,0);
  }
  toggle.onclick=()=>setFit(!dialog.classList.contains('fit'));
  document.addEventListener('click',event=>{
    const source=event.target.closest('button.picture')?.querySelector('img');
    if(!source)return;
    image.src=source.src;
    image.alt=source.alt;
    setFit(true);
    dialog.showModal();
  });
})();
