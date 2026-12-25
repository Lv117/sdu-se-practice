'use strict';
// Shared clipboard helper and button feedback for all four practice pages.
(()=>{
  const copyPath='M9 9h11v11H9z M6 15H4V4h11v2';
  const okPath='M4 12l5 5L20 6';
  const noPath='M6 6l12 12M18 6L6 18';
  let timer=0,active=null,seq=0;

  // Always point to the public question asset, including in local/offline practice.
  function formatImage({image,alt}){
    const base='https://lv117.github.io/sdu-se-practice/';
    const url=new URL(image,base);
    if(!url.href.startsWith(base+'images/'))throw Error('题图路径无效');
    return '[附图：'+alt+']\n'+url.href;
  }

  async function write(text){
    if(navigator.clipboard?.writeText){
      // Respect a denied permission. Only use the fallback when the API is absent.
      await navigator.clipboard.writeText(text);
      return true;
    }
    if(!document.execCommand)return false;
    const area=document.createElement('textarea');
    area.value=text;
    area.setAttribute('readonly','');
    area.style.cssText='position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;font-size:16px;pointer-events:none';
    document.body.append(area);
    const prev=document.activeElement;
    try{
      area.focus({preventScroll:true});
      area.select();
      area.setSelectionRange(0,text.length);
      return document.execCommand('copy');
    }finally{
      area.remove();
      if(prev&&prev!==document.body)prev.focus({preventScroll:true});
    }
  }

  function setState(button,state){
    if(!button)return;
    button.title=state==='copied'?'已复制题目':state==='failed'?'复制失败':'复制题目';
    button.setAttribute('aria-label',button.title);
    const path=button.querySelector('path');
    const label=button.querySelector('span');
    if(state==='copied'){
      button.dataset.state='copied';
      if(path)path.setAttribute('d',okPath);
      if(label)label.textContent='已复制';
    }else if(state==='failed'){
      button.dataset.state='failed';
      if(path)path.setAttribute('d',noPath);
      if(label)label.textContent='复制失败';
    }else{
      delete button.dataset.state;
      if(path)path.setAttribute('d',copyPath);
      if(label)label.textContent='复制';
    }
  }

  function reset(){
    seq++;
    clearTimeout(timer);
    if(active)setState(active,'');
    active=null;
  }

  async function run(button){
    reset();
    const id=seq;
    let ok=false;
    try{
      const text=formatQuestion(formatImage);
      if(text)ok=await write(text);
    }catch(error){
      console.warn('复制题目失败',error);
    }
    if(id!==seq||!button.isConnected)return;
    active=button;
    setState(button,ok?'copied':'failed');
    timer=setTimeout(reset,1800);
  }

  // The quiz recreates its buttons. Written pages reuse one across questions.
  document.addEventListener('question-change',reset);
  document.addEventListener('click',event=>{
    const button=event.target.closest('#copy');
    if(button)run(button);
  });
  document.documentElement.classList.add('copy-ready');
})();
