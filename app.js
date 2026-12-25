'use strict';
const $=s=>document.querySelector(s);
const paths={
 calendar:'M4 5h16v16H4z M4 10h16 M8 3v4 M16 3v4',
 list:'M8 6h13 M8 12h13 M8 18h13 M3 6h.2 M3 12h.2 M3 18h.2',
 sort:'M6 4v16l-3-3 M6 20l3-3 M12 5h9 M12 11h7 M12 17h4',
 shuffle:'M3 6h3c5 0 7 12 12 12h3l-3-3 M21 18l-3 3 M3 18h3q2 0 4-3 M14 9q2-3 4-3h3l-3-3 M21 6l-3 3',
 reset:'M4 10a8.5 8.5 0 1 1 1 7 M4 4v6h6',
 star:'M12 2l3 6.5 7 1-5 5 1.2 7L12 18l-6.2 3.5 1.2-7-5-5 7-1z',
 copy:'M9 9h11v11H9z M6 15H4V4h11v2',
 ok:'M4 12l5 5L20 6',no:'M6 6l12 12M18 6L6 18',
 back:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7',
 disk:'M4 3h13l4 4v14H4z M8 3v6h8V3 M8 21v-7h9v7',
 grid:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
 chart:'M5 20v-7 M12 20V4 M19 20V9'
};
const icon=k=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[k]}"/></svg>`;
document.querySelectorAll('[data-ico]').forEach(e=>e.innerHTML=icon(e.dataset.ico));
const escapeText=t=>String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const year=$('#year'),type=$('#type'),storageKey='sdu.se.quiz.v1';
for(let i=2026;i>=2018;i--)year.add(new Option(i===2026?'2026 模拟题':i+' 年',i));
const bank=new Map(BANK.map(q=>[q.id,q]));
const hasPending=BANK.some(item=>!item.key);
const modes=['题库练习','错题本','我的收藏','存疑题'];
let db={mode:0,year:'',type:'',random:0,rounds:{},stars:{},wrong:{},counts:{}};
try{
  const saved=localStorage.getItem(storageKey);
  if(saved){
    Object.assign(db,JSON.parse(saved));
    if(!localStorage.getItem(storageKey+'.beforeRevision'))localStorage.setItem(storageKey+'.beforeRevision',saved);
  }
}catch{}
let round,ids,q,slot,active;
function persist(){
  try{
    localStorage.setItem(storageKey,JSON.stringify(db));window.dispatchEvent(new Event('quiz-saved'));
    $('#save').innerHTML=icon('disk')+'已保存到本机';
  }catch{$('#save').textContent='无法保存，请允许本地存储';$('#save').style.color='#b42318'}
}
function shuffle(a){
  for(let i=a.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [a[i],a[j]]=[a[j],a[i]];
  }
  return a;
}
function loadRound(reset=false){
  // Retain old read-only rounds for backup imports and sync. Only picks count on scored items.
  if(db.mode===3&&!hasPending)db.mode=0;
  active=[db.mode,db.year,db.type,db.random].join('/');
  if(reset)delete db.rounds[active];
  round=db.rounds[active]??={order:[],pos:0,picks:{},seen:{}};
  const available=BANK.filter(r=>(!db.year||r.year==db.year)&&(!db.type||r.type===db.type)&&
    [r.key,db.wrong[r.id],db.stars[r.id],!r.key][db.mode]).map(r=>r.id);
  if(db.random!==1){
    const typeOrder={判断:0,选择:1,填空:2};
    available.sort((a,b)=>{
      const left=bank.get(a),right=bank.get(b);
      return right.year-left.year||typeOrder[left.type]-typeOrder[right.type]||left.num-right.num;
    });
  }
  // An unopened first question may already be saved by the previous ordering.
  const untouched=db.random!==1&&round.pos===0&&!Object.keys(round.picks).length&&!Object.keys(round.seen).length;
  const last=untouched?null:round.order[round.pos];
  ids=db.random===2?reviewTopics.sort(available):db.random===1?round.order.filter(id=>available.includes(id)).concat(shuffle(available.filter(id=>!round.order.includes(id)))):available;
  round.order=ids;
  move(ids.includes(last)?ids.indexOf(last):Math.min(round.pos,ids.length-1));
}
function picks(id){return round.picks[id]||''}
function status(id){
  const r=bank.get(id);
  if(!r.key)return round.seen[id]?'read':'';
  return picks(id).length===r.key.length?(picks(id)===r.key?'good':'bad'):picks(id)?'part':'';
}
function move(n){
  round.pos=Math.max(0,n);
  q=bank.get(ids[round.pos]);
  slot=q?Math.min(picks(q.id).length,Math.max(0,q.key.length-1)):0;
  render();
  window.scrollTo(0,0);
}
function answer(c){
  const id=q.id,old=picks(id);
  if(!q.key||slot!==old.length||!options(slot)[c])return;
  round.picks[id]=old+c;
  if(c!==q.key[slot]){
    db.wrong[id]=true;
    if([...old].every((v,i)=>v===q.key[i]))db.counts[id]=(db.counts[id]||0)+1;
  }
  render();
}
const options=i=>q.options[i]||q.options[0];
const slotPrompts={'2022-选择-8':['关键路径长度','关键路径条数','EH 的冗余时间'],'2025-选择-1':['从 A 到 J 的关键路径','从 C 开始的活动的空闲时间']};
const picture=(src,alt)=>src?`<button class="picture" title="点击放大"><img src="${src}" alt="${alt}"></button>`:'';
function choiceLabel(key,text,tf){
  // Keep a circled key and its label on the same text baseline.
  if(/^[①-⑳]$/.test(key))return `<span class="numbered-choice">${key}&ensp;${escapeText(text)}</span>`;
  return `<b>${tf?icon(key==='T'?'ok':'no'):escapeText(key)}</b>${escapeText(text)}`;
}
function choices(){
  const sel=picks(q.id),multi=q.key.length>1,tf=q.type==='判断';
  if(!q.key){
    const lines=q.options.map(o=>Object.entries(o).map(([c,t])=>`<div>${c}．${escapeText(t)}</div>`).join('')).join('');
    return `<div class="notes">${lines}</div><p class="warn">不计分 · ${q.reason}</p><button id="reveal" class="outline">${round.seen[q.id]?'收起辨析':'查看参考辨析'}</button>`;
  }
  const c=sel[slot],correct=q.key[slot];
  const tabs=multi?`<div class="blanks">${[...q.key].map((v,i)=>`<button data-slot="${i}" ${i>sel.length?'disabled':''} class="${i===slot?'current ':''}${sel[i]?sel[i]===v?'good':'bad':''}">${escapeText((q.id==='2026-选择-4'?'ABC'[i]+' 空':'第 '+(i+1)+' 空')+(sel[i]?' · '+sel[i]:''))}</button>`).join('')}</div>`:'';
  return tabs+(slotPrompts[q.id]?'<h3 class="prompt">'+slotPrompts[q.id][slot]+'</h3>':'')+`<div class="choices ${tf?'tf':Object.keys(options(slot)).length>5?'compact':''}">${Object.entries(options(slot)).map(([v,t])=>{
    const style=!c?'':v===correct?'good':v===c?'bad':'';
    return `<button data-choice="${v}" ${c?'disabled':''} class="${style}">${choiceLabel(v,t,tf)}${style?icon(style==='good'?'ok':'no'):''}</button>`;
  }).join('')}</div>`+(multi&&c?`<div class="step"><strong class="${c===correct?'green':'red'}">本空${c===correct?'正确':'错误'} · 答案 ${escapeText(correct)}</strong>${slot+1<q.key.length?'<button class="primary" data-slot="'+(slot+1)+'">下一空 →</button>':''}</div>`:'');
}
const tfSimple=t=>['对','错','×','√'].includes(t);
// 只对展开的知识点分项，按主题匹配术语，避免在例句里误标普通词。
const lessonTerms={
 '面向对象开发':'对象 需求分析 高层设计 底层设计 类图',
 '错误、缺陷与失败':'错误（error） 缺陷（fault，故障） 失败（failure，失效）',
 '回归测试':'回归测试 再测试',
 '复审与代码评查':'复审 走查 检查更正式',
 '关键路径与活动总时差':'里程碑 活动 关键路径 最短工期 最早时刻 最大值 回溯 最迟时刻 最小值 最早开始 最迟开始 总时差',
 '耦合':'耦合 内容耦合 公共耦合 控制耦合 标记耦合（特征耦合） 数据耦合 非耦合',
 'UML 图的用途':'类图 对象图 构件图 用例图 活动图 状态图 序列图（顺序图） 协作图（通信图） 序列图 协作图',
 '分阶段开发':'增量开发 迭代开发 瀑布模型 抛弃式原型',
 '规模与复杂性':'状态、算法和交互 协调成本 净产量',
 '集成测试':'集成测试 调用方向 自底向上 驱动模块 自顶向下 桩模块',
 '接口与实现':'接口 实现类 虚线空心三角 实线空心三角',
 '关联多重性':'一个实例 另一端 0..1 1..* 0..* 恰好一个',
 '七种内聚':'内聚 偶然 逻辑 时间 过程 通信 顺序 功能',
 '测试目标':'功能测试 性能测试 确认测试（验收测试） 安装测试',
 '需求规格说明':'初步可行性研究 软件需求规格说明书（SRS）',
 'UML、UP 与 RUP':'UML UP RUP',
 '白盒测试覆盖':'语句覆盖 判定覆盖 条件覆盖 条件组合覆盖 逻辑与 互不推出',
 '瀑布模型':'按阶段推进 需求与设计 复审 后期需求变化 推迟物理实现 阶段间的依赖性 阶段复审',
 '数据流图':'外部实体 加工 数据存储 数据流 数据源 原始数据 控制流 订单库',
 '需求与约束':'功能需求 非功能需求 设计约束 过程约束',
 '用例关系与箭头':'执行者 用例 泛化 «include» «extend» 实线空心三角 虚线普通箭头',
 '软件生命周期':'交付 维护',
 '风险管理':'风险 风险评价 风险控制 避免风险',
 '过载故障':'规定容量 过载问题 刚好达到容量 刚超过容量',
 '内部文档':'标识符 注释 视觉组织',
 '确认与试用':'基准测试 引导测试 α测试 β测试',
 '边界值分析':'等价类 边界值分析 边界内侧 端点 刚越界',
 '编程与可维护性':'可维护性 算法和数据结构',
 '螺旋模型':'螺旋模型 风险管理 操作概念 简要设想 风险分析',
 '对象与封装':'对象 标识 状态 行为 封装 接口 数据结构 属性值 方法 实例',
 '模块间的数据共享':'公共耦合 公共数据存储区 数据耦合 标记耦合 外部耦合 内容耦合',
 '软件维护':'改正性维护 适应性维护 完善性维护 预防性维护',
 '统一过程':'UP UML 用例驱动 以基本架构为中心 迭代 增量 集成',
 '可维护性与测试':'可维护性 维护测试 质量测试 恢复测试 压力测试',
 '抽象':'抽象 接口',
 '软件开发成果':'程序 数据 文档'
};
function lessonList(title,text){
  const topic=title.split(' · ').pop();
  const terms=(lessonTerms[topic]||'').split(' ').filter(Boolean).sort((a,b)=>b.length-a.length);
  const points=text.replace(/。由(强到弱|弱到强)依次为/g,'，以下由$1排列。').replace(/([αβ]) 测试/g,'$1测试').split(/\n|(?<=。)(?!用户选择取款|验证码无效|缺陷未|两者|例如|若 |桩可能|倒推|正常流程)|，(?=β测试|对象图展示|协作图（|加工转换|数据存储保存|数据流表示|注释解释|视觉组织通过|数据是程序|文档说明|0\.\.1 表示|1\.\.\* 表示|0\.\.\* 表示)/);
  const items=points.filter(Boolean).map(point=>{
    point=point.replace(/^[①-④]\s*/,'');
    let html='';
    for(let i=0;i<point.length;){
      const term=terms.find(t=>point.startsWith(t,i)&&
        (topic!=='七种内聚'||i===0)&&
        (t!=='用例'||i===0)&&
        (t!=='程序'||i===0));
      if(!term){html+=escapeText(point[i++]);continue}
      html+='<strong>'+escapeText(term.replace(/^([αβ])测试/,'$1 测试'))+'</strong>';
      i+=term.length;
    }
    return '<li>'+html.replace(/。?$/,'。')+'</li>';
  });
  return '<div><ul>'+items.join('')+'</ul></div>';
}
function lesson(){
  const concepts=q.topics.map(([title,text])=>`<h4>${escapeText(title)}</h4>${lessonList(title,text)}`).join('');
  const recall=q.recall?`<details class="recall"><summary>回忆原题情况说明</summary><div>${escapeText(q.recall)}</div></details>`:'';
  const original=q.original?`<details><summary>查看修订前的题目</summary><div>${escapeText(q.original)}</div></details>`:'';
  return `<details class="lesson"><summary>详细解释与知识点</summary>${concepts}<small>参考《2026软工内容回顾（附答案）》及本题解析</small></details>${recall}${original}`;
}
function feedback(){
  const state=status(q.id);
  if(!state||state==='part')return '';
  const good=state==='good',read=state==='read';
  const key=q.type==='判断'?options(0)?.[q.key]:[...q.key].join('、');
  return `<div class="feedback"><div class="result">${read?'参考辨析':`<strong class="${good?'green':'red'}">${icon(good?'ok':'no')}回答${good?'正确':'错误'}</strong>${escapeText('正确答案　'+key)}`}</div>
  ${read||(!tfSimple(q.ref)&&q.ref!==q.key)?`<p class="ref">${escapeText(q.ref.replace(/^（(?:据考点|部分)?改编）\s*/,''))}</p>`:''}
  <h3>答案解析</h3>${picture(q.extra,'解析配图')}<p>${escapeText(q.explain)}</p>${lesson()}<small>${escapeText(q.source)}</small></div>`;
}
function displayStem(item){
  const stem=item.stem.replace(/^（(?:据考点|部分)?改编）\s*/,'');
  if(item.type==='选择'){
    // 仅统一作答空位，保留函数调用、变量名和多空编号。
    const normalized=stem.replace(/（[ \t　]*）|(?<![\w.])\([ \t　]*\)|[_＿]{3,}/g,'（　）');
    if(item.key.length===1&&!normalized.includes('（　）'))return normalized.replace(/[？。]?$/,'（　）。');
    return normalized;
  }
  if(item.type!=='判断')return stem;
  return stem.replace(/\s*[（(]\s*[）)]\s*/g,'').replace('追加错误处理。应从','追加错误处理，应从');
}
function formatChoiceLine(key,text){
  return /^[①-⑳]$/.test(key)?`${key} ${text}`:`${key}. ${text}`;
}
function formatQuestion(formatImage){
  const item=q;
  const lines=[`【软件工程 · ${item.type}题】`,displayStem(item)];
  if(item.img)lines.push('',formatImage({image:item.img,alt:'项目活动图'}));
  if(item.type!=='判断'&&item.options.length){
    if(item.options.length===1){
      lines.push('');
      if(item.key.length>1)lines.push(`共用选项（共 ${item.key.length} 空）：`);
      lines.push(...Object.entries(item.options[0]).map(([k,v])=>formatChoiceLine(k,v)));
    }else{
      item.options.forEach((opt,i)=>{
        const hint=slotPrompts[item.id]?.[i];
        lines.push('',`第 ${i+1} 空${hint?'（'+hint+'）':''}：`,...Object.entries(opt).map(([k,v])=>formatChoiceLine(k,v)));
      });
    }
  }
  return lines.join('\n');
}
function question(){
  if(!q)return `<div class="empty"><h2>${db.year||db.type?'当前筛选下没有题目':['暂无题目','错题本是空的','还没有收藏题目','暂无存疑题'][db.mode]}</h2><p>${db.year||db.type?'可以调整年份或题型再试。':db.mode===1?'答错的题目会自动加入这里。':'点击题目右上角的星标即可收藏。'}</p><button class="primary" id="clear">${db.year||db.type?'清除筛选':'返回题库练习'}</button></div>`;
  const id=q.id,star=db.stars[id],pos=round.pos,first=ids.findIndex(x=>!status(x)||status(x)==='part');
  return `<div class="meta"><span class="pill">${q.type}题</span><span>${q.year} 年 · 第 ${q.num} 题</span><span class="kind">${q.kind}${q.original&&q.kind==='回忆原题'?' · 修订':''}</span>
  <div class="meta-actions"><button id="copy" type="button" title="复制题目" aria-label="复制题目" aria-live="polite">${icon('copy')}<span>复制</span></button><button id="star" type="button" title="收藏" aria-pressed="${!!star}">${icon('star')}<span>${star?'已收藏':'收藏'}</span></button></div></div>
  <h2 class="stem">${escapeText(displayStem(q))}</h2>${picture(q.img,'项目活动图')}
  ${choices()}<div aria-live="polite">${feedback()}</div>
  ${db.counts[id]?`<div class="history">累计答错 ${db.counts[id]} 次 ${db.wrong[id]?'<button id="remove">移出错题本</button>':''}</div>`:''}
  <footer><button id="prev" class="outline" ${!pos?'disabled':''}>${icon('back')}上一题</button>
  <span><b>${pos+1}</b> / ${ids.length}</span>
  ${pos+1<ids.length?`<button id="next" class="primary">下一题${icon('next')}</button>`:first<0?'<button id="again" class="primary">再练一轮</button>':`<button class="primary" data-index="${first}" ${first===pos?'disabled':''}>${first===pos?'最后一题':'继续未完成'}</button>`}</footer>`;
}
function render(){
  year.value=db.year;type.value=db.type;
  $('#nav').innerHTML=modes.map((m,i)=>i===3&&!hasPending?'':`<button data-mode="${i}" class="${i===db.mode?'active':''}">${m}${i===1||i===2?`<sup>${Object.keys(i===1?db.wrong:db.stars).length}</sup>`:''}</button>`).join('');
  document.querySelectorAll('[data-order]').forEach(b=>b.classList.toggle('active',b.dataset.order==db.random));
  $('#question').innerHTML=question();
  if(db.random===2)reviewTopics.show($('#question'),ids,round.pos,move);
  const count=s=>ids.filter(id=>status(id)===s).length;
  const right=count('good'),wrong=count('bad'),read=count('read'),total=right+wrong,done=total+read;
  const pct=Math.round(done*100/(ids.length||1));
  $('#stats').innerHTML=`<h2>${icon('chart')}本轮进度<span>${pct}%</span></h2><progress value="${done}" max="${ids.length||1}"></progress>
  <div class="numbers"><div><b>${done}</b>已完成</div><div><b class="green">${right}</b>正确</div><div><b class="red">${wrong}</b>错误</div><div><b>${total?Math.round(100*right/total)+'%':'—'}</b>正确率</div></div>
  ${ids.some(x=>!bank.get(x).key)?'<small>存疑题查看辨析后计为已读，不计正确率。</small>':''}`;
  $('#sheet').innerHTML=`<h2>${icon('grid')}答题卡<span>共 ${ids.length} 题</span></h2><div class="legend"><i></i>未答<i class="good"></i>正确<i class="bad"></i>错误<i class="current"></i>当前</div>
  <div class="grid">${ids.map((id,i)=>`<button data-index="${i}" title="${id}" class="${i===round.pos?'current ':''}${status(id)}">${i+1}</button>`).join('')}</div>${count('part')||read?'<small>浅蓝色表示部分作答或已读。</small>':''}`;
  persist();
}
year.onchange=()=>{db.year=year.value;loadRound()};
type.onchange=()=>{db.type=type.value;loadRound()};
document.addEventListener('click',e=>{
  const b=e.target.closest('button');
  if(!b||b.disabled)return;
  const d=b.dataset;
  if(d.mode){db.mode=+d.mode;loadRound()}
  if(d.order){db.random=+d.order;loadRound()}
  if(d.choice)answer(d.choice);
  if(d.slot){slot=+d.slot;render()}
  if(d.index)move(+d.index);
  switch(b.id){
    case 'clear':if(!db.year&&!db.type)db.mode=0;db.year=db.type='';loadRound();break;
    case 'star':
      if(db.stars[q.id])delete db.stars[q.id];else db.stars[q.id]=true;
      db.mode===2?loadRound():render();break;
    case 'remove':delete db.wrong[q.id];for(const [k,r] of Object.entries(db.rounds))if(k.startsWith('1/'))delete r.picks[q.id];db.mode===1?loadRound():render();break;
    case 'prev':move(round.pos-1);break;
    case 'next':move(round.pos+1);break;
    case 'reveal':round.seen[q.id]=!round.seen[q.id];render();break;
    case 'again':case 'reset':$('#confirmReset').showModal();break;
  }
});
$('#confirmReset').onclose=()=>{if($('#confirmReset').returnValue==='yes')loadRound(true);$('#confirmReset').returnValue=''};
loadRound();



$('#export').onclick=()=>{
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob([JSON.stringify(db)],{type:'application/json'}));
  link.download='软工刷题进度-'+Date.now()+'.json';link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),3000);
};
$('#import').onclick=()=>$('#file').click();
$('#file').onchange=async e=>{
  const file=e.target.files[0];if(!file)return;e.target.value='';
  try{
    const x=JSON.parse(await file.text());
    const valid=id=>bank.has(id);
    if(!modes[x.mode]||![0,1,2].includes(x.random)||![...year.options].some(o=>o.value===x.year)||![...type.options].some(o=>o.value===x.type))throw Error();
    for(const dict of [x.counts,x.wrong,x.stars]){
      if(!Object.keys(dict).every(id=>valid(id)&&(dict[id]===true||Number.isSafeInteger(dict[id]))))throw Error();
    }
    for(const r of Object.values(x.rounds)){
      if(!r.order.every(valid)||!Number.isInteger(r.pos)||!r.seen)throw Error();
      for(const [id,s] of Object.entries(r.picks)){
        const item=bank.get(id);
        if(typeof s!=='string'||s.length>item.key.length||![...s].every((v,i)=>Object.hasOwn(item.options[i]||item.options[0],v)))throw Error();
      }
    }
    if(!confirm('恢复后，备份文件将覆盖本机的选择判断练习进度、错题记录和收藏。名词解释进度不受影响。确定恢复吗？'))return;
    localStorage.setItem(storageKey+'.beforeImport',JSON.stringify(db));
    db=x;loadRound();
  }catch{alert('无法读取进度，请选择本题库导出的 JSON 文件。')}
};
