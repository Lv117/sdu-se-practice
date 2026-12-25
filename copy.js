'use strict';
// Shared clipboard helper and button feedback for all four practice pages.
const questionCopy=(()=>{
  const copyPath='M9 9h11v11H9z M6 15H4V4h11v2';
  const okPath='M4 12l5 5L20 6';
  const noPath='M6 6l12 12M18 6L6 18';
  let timer=0,active=null,seq=0;

  async function write(text){
    if(navigator.clipboard?.writeText){
      try{
        await navigator.clipboard.writeText(text);
        return true;
      }catch{}
    }
    const area=document.createElement('textarea');
    area.value=text;
    area.setAttribute('readonly','');
    area.style.cssText='position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;font-size:16px;pointer-events:none';
    document.body.append(area);
    const prev=document.activeElement;
    area.focus({preventScroll:true});
    area.select();
    area.setSelectionRange(0,text.length);
    let ok=false;
    try{ok=document.execCommand('copy')}catch{}
    area.remove();
    if(prev&&typeof prev.focus==='function'&&prev!==document.body)prev.focus({preventScroll:true});
    return ok;
  }

  function setState(button,state){
    if(!button)return;
    const path=button.querySelector('path');
    const label=button.querySelector('span');
    if(state==='copied'){
      button.dataset.state='copied';
      button.setAttribute('aria-label','已复制题目');
      if(path)path.setAttribute('d',okPath);
      if(label)label.textContent='已复制';
    }else if(state==='failed'){
      button.dataset.state='failed';
      button.setAttribute('aria-label','复制失败');
      if(path)path.setAttribute('d',noPath);
      if(label)label.textContent='复制失败';
    }else{
      delete button.dataset.state;
      button.setAttribute('aria-label','复制题目');
      if(path)path.setAttribute('d',copyPath);
      if(label)label.textContent='复制';
    }
  }

  function reset(button=active){
    seq++;
    clearTimeout(timer);
    timer=0;
    if(button)setState(button,'');
    if(button===active)active=null;
  }

  async function run(button,text){
    if(!button||!text)return false;
    reset();
    const id=seq;
    const ok=await write(text);
    if(id!==seq||!button.isConnected)return ok;
    active=button;
    setState(button,ok?'copied':'failed');
    timer=setTimeout(()=>reset(button),1800);
    return ok;
  }

  return {copyPath,write,reset,run};
})();
