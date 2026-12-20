'use strict';
const $=id=>document.getElementById(id);
const storage='sdu.se.terms.v1';
const cards=new Map(TERMS.map(t=>[t.name,t]));
let state={year:'',random:false,rounds:{}};
try{Object.assign(state,JSON.parse(localStorage.getItem(storage)))}catch{}
let round,shown=false;
for(let y=2018;y<=2025;y++)$('year').add(new Option(y+' 年',y));
function save(){
  try{localStorage.setItem(storage,JSON.stringify(state));window.dispatchEvent(new Event('quiz-saved'));$('saved').textContent='已保存到本机'}
  catch{$('saved').textContent='浏览器未允许保存本地进度'}
}
function load(reset=false){
  const key=state.year+'-'+state.random;
  const names=TERMS.filter(t=>!state.year||t.years.includes(+state.year)).map(t=>t.name);
  round=state.rounds[key];
  if(state.random==='topics'){
    const current=round?.order[round.pos];
    const seen=reset?[]:(round?.seen||[]).filter(n=>names.includes(n));
    reviewTopics.sort(names);
    round=state.rounds[key]={order:names,pos:reset?0:Math.max(0,names.indexOf(current)),seen};
  }else if(reset||!round||round.order.length!==names.length||round.order.some(n=>!names.includes(n))){
    if(state.random)for(let i=names.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [names[i],names[j]]=[names[j],names[i]];
    }
    round=state.rounds[key]={order:names,pos:0,seen:[]};
  }
  $('year').value=state.year;
  $('seq').classList.toggle('active',!state.random);
  $('mix').classList.toggle('active',state.random===true);
  $('topics').classList.toggle('active',state.random==='topics');
  go(round.pos);
}
function go(i){
  round.pos=i;shown=false;
  render();window.scrollTo(0,0);
}
function render(){
  const {order,pos,seen}=round;
  reviewTopics.show($('question'),state.random==='topics'?order:null,pos,go);
  const card=cards.get(order[pos]);
  $('name').textContent=card.name;
  $('chapter').textContent='第 '+Number(card.chapter.slice(7))+' 章';
  $('years').textContent=card.years.join('、')+' 年';
  $('sentence').replaceChildren(...card.parts.map((part,i)=>{
    if(i%2===0)return document.createTextNode(part);
    const span=document.createElement('span');
    span.style.minWidth=Math.max(2.8,Math.min(part.length+.45,8))+'em';
    if(shown){span.textContent=part;span.className='answer'}
    else{span.setAttribute('role','img');span.setAttribute('aria-label','空格 '+((i+1)/2))}
    return span;
  }));
  $('show').textContent=shown?'隐藏答案':'查看答案';
  $('show').setAttribute('aria-expanded',String(shown));
  $('source').hidden=!shown;
  $('recall').open=false;
  $('recall').hidden=!shown||!card.note;
  $('note').textContent=shown?card.note:'';
  $('pos').innerHTML='<b>'+(pos+1)+'</b> / '+order.length;
  $('prev').disabled=pos===0;
  $('nextLabel').textContent=pos<order.length-1?'下一词':seen.length===order.length?'再练一轮':seen.length===pos&&!seen.includes(card.name)?'最后一词':'继续未看';
  $('next').disabled=$('nextLabel').textContent==='最后一词';
  $('total').textContent=seen.length+' / '+order.length;
  const bar=document.querySelector('progress');bar.max=order.length;bar.value=seen.length;
  $('size').textContent='共 '+order.length+' 词';
  const list=$('list');
  list.replaceChildren(...order.map((name,i)=>{
    const b=document.createElement('button'),n=document.createElement('i');
    n.textContent=String(i+1).padStart(2,'0');b.append(n,name);
    if(seen.includes(name)){const mark=document.createElement('b');mark.textContent='✓';mark.setAttribute('aria-label','已查看');b.append(mark)}
    b.setAttribute('aria-current',String(i===pos));b.onclick=()=>go(i);
    return b;
  }));
  const active=list.children[pos];
  const offset=active.getBoundingClientRect().top-list.getBoundingClientRect().top;
  if(offset<0||offset+active.offsetHeight>list.clientHeight)list.scrollTop+=offset-list.clientHeight/2;
  save();
}
$('show').onclick=()=>{
  shown=!shown;
  const name=round.order[round.pos];
  if(shown&&!round.seen.includes(name))round.seen.push(name);
  render();
};
$('year').onchange=e=>{state.year=e.target.value;load()};
$('topics').onclick=()=>{state.random='topics';load()};
$('mix').onclick=()=>{state.random=true;load()};
$('seq').onclick=()=>{state.random=false;load()};
$('prev').onclick=()=>go(round.pos-1);
$('next').onclick=()=>{
  if(round.pos+1<round.order.length)return go(round.pos+1);
  const missed=round.order.findIndex(n=>!round.seen.includes(n));
  if(missed>=0)go(missed);else $('reset').click();
};
$('reset').onclick=()=>{$('confirm').returnValue='';$('confirm').showModal()};
$('confirm').onclose=()=>{if($('confirm').returnValue==='yes')load(true)};
load();
