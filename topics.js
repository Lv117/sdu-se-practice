'use strict';
// Use stable IDs and term names. Each item has one primary topic, even with multiple lessons.
const reviewTopics=(()=>{
 const groups=typeof CASE_BANK!=='undefined'?CASE_BANK.topics:typeof SHORT_TOPICS!=='undefined'?SHORT_TOPICS:[
  ['软件工程基础', ["2019-选择-1", "2026-选择-4", "2026-判断-3", "2026-选择-2", "软件工程", "过程（软件过程）", "重用（复用）", "软件生命周期"]],
  ['瀑布模型', ["2022-判断-5", "2023-选择-1", "2026-选择-1"]],
  ['分阶段开发与螺旋模型', ["2019-判断-2", "2025-选择-5", "2025-填空-9", "原型", "迭代开发", "螺旋模型"]],
  ['开发过程与建模语言', ["2022-判断-2", "2025-判断-1", "2022-选择-11", "2023-判断-3", "2025-判断-2", "统一过程（UP）", "敏捷方法", "极限编程（XP）", "结对编程"]],
  ['项目规模与工作量', ["2020-选择-3", "项目成本"]],
  ['关键路径与时差', ["2018-选择-2", "2021-选择-1", "2022-选择-8", "2025-选择-1", "项目进度"]],
  ['风险管理', ["2023-判断-7", "2025-选择-4", "软件风险"]],
  ['需求规格与可行性', ["2022-判断-4", "2025-判断-3"]],
  ['需求分类与约束', ["2022-选择-3", "2025-选择-8", "2024-选择-1", "需求", "功能需求", "非功能需求（质量需求）"]],
  ['数据流图', ["2022-选择-2", "2023-选择-3"]],
  ['模块耦合', ["2018-选择-3", "2022-选择-7", "2023-选择-4", "2023-判断-4", "公共耦合"]],
  ['模块内聚', ["2020-选择-2", "2023-选择-5", "2024-选择-2", "顺序内聚"]],
  ['复审与代码评查', ["2018-选择-1", "2020-判断-1", "2023-判断-2"]],
  ['体系结构与设计模式', ["软件体系结构", "设计模式"]],
  ['面向对象开发', ["2018-判断-1", "2021-判断-1", "2023-判断-6", "2022-判断-6", "2022-选择-1", "2019-选择-3"]],
  ['类图与关联关系', ["2020-判断-2", "2021-选择-3", "组合"]],
  ['UML 图的用途', ["2018-选择-4", "2020-选择-1", "2022-选择-4", "2021-选择-2", "2022-选择-6", "2022-选择-10", "2025-选择-3"]],
  ['用例与用例关系', ["2024-判断-1", "2024-判断-2", "2023-判断-10", "用例"]],
  ['编程与内部文档', ["2026-判断-1", "2026-判断-2", "2023-选择-2", "2026-选择-5"]],
  ['错误、缺陷与失败', ["2022-选择-5", "2025-选择-2", "2023-判断-8", "文档缺陷", "过载缺陷"]],
  ['测试目标与缺陷处理', ["2019-判断-1", "2023-判断-1", "2018-判断-2", "2023-判断-5", "2026-判断-5", "测试", "测试用例"]],
  ['黑盒与白盒测试', ["2024-选择-3", "2022-判断-3", "黑盒测试"]],
  ['集成测试', ["2019-选择-2", "2026-判断-4", "驱动模块", "桩模块"]],
  ['系统测试与回归测试', ["2021-选择-4", "2022-判断-1", "2023-判断-9", "2025-选择-6", "2026-选择-3"]],
  ['确认测试', ["2024-判断-3", "2025-判断-4", "基准测试", "α 测试", "β 测试"]],
  ['软件维护', ["2022-选择-9", "2025-选择-7"]]
 ];
 const index=new Map();
 groups.forEach(([name,items],group)=>items.forEach(id=>index.set(id,{name,group,rank:index.size})));
 const rank=id=>index.get(id)?.rank??Infinity;
 const group=id=>index.get(id)?.group??Infinity;
 function sort(ids,yearOf){
   return ids.sort((a,b)=>group(a)-group(b)||yearOf(b)-yearOf(a)||rank(a)-rank(b));
 }
 function show(host,ids,pos,jump){
   host.querySelector('.topic-row')?.remove();
   if(!ids?.length)return;
   const row=document.createElement('div'),menu=document.createElement('select'),counter=document.createElement('span');
   row.className='topic-row';
   menu.setAttribute('aria-label','跳转到考点');
   const sections=new Map();
   ids.forEach((id,i)=>{
     const title=index.get(id)?.name??'其他考点';
     if(!sections.has(title))sections.set(title,{start:i,count:0});
     sections.get(title).count++;
   });
   for(const [title,{start,count}] of sections){
     const current=pos>=start&&pos<start+count;
     menu.add(new Option(title,start,false,current));
     if(current)counter.textContent=(pos-start+1)+' / '+count;
   }
   menu.onchange=()=>jump(Number(menu.value));
   const label=document.createElement('label'),icon=document.createElement('span');
   icon.append(document.querySelector('#order button:last-child svg').cloneNode(true));
   label.append(icon,menu);
   row.append(label,counter);
   host.prepend(row);
 }
 return {sort,show};
})();
