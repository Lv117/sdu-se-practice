'use strict';
const $=id=>document.getElementById(id);
// Term cards and written questions share the same rounds, with separate progress.
const written=typeof writtenPractice==='undefined'?null:writtenPractice;
const practiceKind=written?.kind??'terms';
const storage='sdu.se.'+practiceKind+'.v1';
const cards=new Map(written?written.questions.map(q=>[q.id,q]):TERMS.map(t=>[t.name,t]));
const unit=written?'题':'词';
// Keep the original name as the key for saved rounds, favorites and topic lookup.
const labels=new Map([
  ['功能需求','功能性需求'],
  ['非功能需求（质量需求）','非功能性需求']
]);
const displayName=name=>written?cards.get(name).title:labels.get(name)??name;
let state={year:'',random:false,rounds:{}};
try{Object.assign(state,JSON.parse(localStorage.getItem(storage)))}catch{}
let round,shown=false;
for(const year of written?.years??['2026','2025','2024','2023','2022','2021','2020','2019','2018']){
  const label=year==='2026'?(written?.yearLabel??'2026 模拟'):year+' 年';
  $('year').add(new Option(label,year));
}
function save(){
  try{localStorage.setItem(storage,JSON.stringify(state));window.dispatchEvent(new Event('quiz-saved'));$('saved').textContent='已保存到本机'}
  catch{$('saved').textContent='浏览器未允许保存本地进度'}
}
// Merged cards appear once, in their most recent paper.
function latestYear(id){
  const card=cards.get(id);
  return Math.max(...(written?Object.keys(card.paper):card.years));
}
// Recalled paper order. Keep additional terms from other accounts at the end.
const termOrder={
  2018:['软件生命周期', '设计模式', '项目进度', '迭代开发', '功能需求', '测试用例', '重用（复用）', 'β 测试', '组合', '结对编程', '文档缺陷'],
  2019:['项目进度', '需求', '统一过程（UP）', '用例', '组合', '过载缺陷', '螺旋模型', '测试'],
  2020:['组合', '结对编程', '设计模式', '项目进度', '文档缺陷', 'β 测试', '功能需求', '重用（复用）', '螺旋模型', '桩模块'],
  2021:['极限编程（XP）', '统一过程（UP）', '项目成本', '测试用例', 'β 测试', '螺旋模型', '组合', '原型'],
  2022:['软件体系结构', '敏捷方法', '原型', '非功能需求（质量需求）', '组合', '软件风险', '驱动模块', '顺序内聚', '文档缺陷', '基准测试'],
  2023:['软件生命周期', '设计模式', '迭代开发', '重用（复用）', '文档缺陷', '项目进度', '功能需求', '结对编程', '测试用例', 'β 测试'],
  2024:['设计模式', '统一过程（UP）', '敏捷方法', '顺序内聚', 'α 测试', '驱动模块', '过载缺陷', '非功能需求（质量需求）', '软件风险', '项目成本'],
  2025:['软件工程', '项目成本', '原型', '极限编程（XP）', '测试用例', '组合', 'β 测试', '公共耦合', '螺旋模型', '功能需求'],
  2026:['软件工程', '过程（软件过程）', '黑盒测试']
};
function paperOrder(a,b){
  const year=state.year||latestYear(a);
  if(!state.year&&year!==latestYear(b))return latestYear(b)-year;
  if(written)return cards.get(a).paper[year]-cards.get(b).paper[year];
  const terms=termOrder[year]||[];
  const position=id=>terms.includes(id)?terms.indexOf(id):Infinity;
  return position(a)-position(b);
}
function load(reset=false){
  state.stars??={};
  state.mode??=0;
  const favorites=state.mode===2;
  // Keep the original keys for existing full-bank rounds.
  const key=(favorites?'stars/':'')+state.year+'-'+state.random;
  const names=[...cards.keys()].filter(id=>{
    if(favorites&&!state.stars[id])return false;
    const t=cards.get(id);
    return !state.year||(written?t.paper[state.year]:t.years.includes(+state.year));
  });
  if(state.random!==true)names.sort(paperOrder);
  const old=reset?null:state.rounds[key];
  const seen=(old?.seen||[]).filter(n=>names.includes(n));
  // An untouched round can still have a saved first card from the previous ordering.
  const untouched=state.random!==true&&old?.pos===0&&!seen.length;
  const current=untouched?null:old?.order[old.pos];
  let order=names;
  if(state.random==='topics')reviewTopics.sort(order);
  else if(state.random){
    const kept=(old?.order||[]).filter(n=>names.includes(n));
    const added=names.filter(n=>!kept.includes(n));
    for(let i=added.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [added[i],added[j]]=[added[j],added[i]];
    }
    order=kept.concat(added);
  }
  const pos=order.includes(current)?order.indexOf(current):Math.max(0,Math.min(old?.pos||0,order.length-1));
  round=state.rounds[key]={order,pos,seen};
  $('allTerms').classList.toggle('active',!favorites);
  $('favorites').classList.toggle('active',favorites);
  $('allTerms').setAttribute('aria-pressed',String(!favorites));
  $('favorites').setAttribute('aria-pressed',String(favorites));
  $('year').value=state.year;
  $('seq').classList.toggle('active',!state.random);
  $('mix').classList.toggle('active',state.random===true);
  $('topics').classList.toggle('active',state.random==='topics');
  go(round.pos);
}
function go(i){
  document.dispatchEvent(new Event('question-change'));
  round.pos=i;shown=false;
  render();window.scrollTo(0,0);
}
function render(){
  const {order,pos,seen}=round;
  reviewTopics.show($('question'),state.random==='topics'?order:null,pos,go);
  $('total').textContent=seen.length+' / '+order.length;
  const bar=document.querySelector('progress');bar.max=order.length||1;bar.value=seen.length;
  $('size').textContent='共 '+order.length+' '+unit;
  const list=$('list');
  const card=cards.get(order[pos]);
  updateStar();
  $('termCard').hidden=!card;
  $('empty').hidden=!!card;
  $('reset').disabled=!card;
  if(!card){
    list.replaceChildren();
    const filtered=!!state.year;
    const item=written?.label??'词条';
    $('empty').querySelector('h2').textContent=(filtered?'当前筛选下没有':'还没有收藏')+item;
    $('empty').querySelector('p').textContent=filtered?'可以调整年份再试。':'点击'+item+'右上角的星标即可收藏。';
    $('clear').textContent=filtered?'清除筛选':'返回题库练习';
    save();
    return;
  }
  if(written)written.render(card,shown);
  else renderTerm(card);
  $('show').textContent=shown?'隐藏答案':'查看答案';
  $('show').setAttribute('aria-expanded',String(shown));
  $('source').hidden=!shown;
  $('recall').open=false;
  $('recall').hidden=!shown||!card.note;
  $('note').textContent=shown?card.note:'';
  $('pos').innerHTML='<b>'+(pos+1)+'</b> / '+order.length;
  $('prev').disabled=pos===0;
  $('nextLabel').textContent=pos<order.length-1?'下一'+unit:seen.length===order.length?'再练一轮':seen.length===pos&&!seen.includes(order[pos])?'最后一'+unit:'继续未看';
  $('next').disabled=$('nextLabel').textContent==='最后一'+unit;
  list.replaceChildren(...order.map((name,i)=>{
    const b=document.createElement('button'),n=document.createElement('i');
    n.textContent=String(i+1).padStart(2,'0');b.append(n,displayName(name));
    if(seen.includes(name)){const mark=document.createElement('b');mark.textContent='✓';mark.setAttribute('aria-label','已查看');b.append(mark)}
    b.setAttribute('aria-current',String(i===pos));b.onclick=()=>go(i);
    return b;
  }));
  const active=list.children[pos];
  const offset=active.getBoundingClientRect().top-list.getBoundingClientRect().top;
  if(offset<0||offset+active.offsetHeight>list.clientHeight)list.scrollTop+=offset-list.clientHeight/2;
  save();
}
function renderTerm(card){
  $('name').textContent=displayName(card.name);
  $('chapter').textContent='第 '+Number(card.chapter.slice(7))+' 章';
  const past=card.years.filter(y=>y!==2026).sort((a,b)=>b-a);
  $('years').textContent=[card.years.includes(2026)?'2026 模拟':'',past.length?past.join('、')+' 年':''].filter(Boolean).join('、');
  const supplement=$('termSupplement');
  supplement.hidden=!shown||!card.supplement;
  supplement.querySelector('p').textContent=supplement.hidden?'':card.supplement;
  $('sentence').replaceChildren(...card.parts.map((part,i)=>{
    if(i%2===0)return document.createTextNode(part);
    const span=document.createElement('span');
    span.style.minWidth=Math.max(2.8,Math.min(part.length+.45,8))+'em';
    if(shown){span.textContent=part;span.className='answer'}
    else{span.dataset.blank=part;span.setAttribute('role','img');span.setAttribute('aria-label','空格 '+((i+1)/2))}
    return span;
  }));
}
function formatQuestion(formatImage){
  const card=cards.get(round.order[round.pos]);
  if(written)return written.format(card,formatImage);
  const blanked=card.parts.map((part,i)=>i%2?'____':part).join('');
  return `【软件工程 · 名词解释】\n请解释名词：${displayName(card.name)}\n\n定义填空：${blanked}`;
}
function updateStar(){
  const starred=!!state.stars[round.order[round.pos]];
  $('count').textContent=[...cards.keys()].filter(id=>state.stars[id]).length;
  $('star').setAttribute('aria-pressed',String(starred));
  $('star').querySelector('span').textContent=starred?'已收藏':'收藏';
}
$('star').onclick=()=>{
  const name=round.order[round.pos];
  if(state.stars[name])delete state.stars[name];
  else state.stars[name]=true;
  if(state.mode===2)return load();
  updateStar();
  save();
};
$('allTerms').onclick=()=>{state.mode=0;load()};
$('favorites').onclick=()=>{state.mode=2;load()};
$('clear').onclick=()=>{
  if(state.year)state.year='';
  else state.mode=0;
  load();
};
$('show').onclick=()=>{
  shown=!shown;
  const name=round.order[round.pos];
  if(shown&&!round.seen.includes(name))round.seen.push(name);
  render();
  if(written)written.afterToggle(shown);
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
