'use strict';
const writtenPractice=(()=>{
  const {el,line,picture,afterToggle}=writtenUI;
  function specification(rows){
    const details=el('details'),table=el('table');
    details.append(el('summary','回忆卷附表 · 酒店数据库管理用例规约'),table);
    for(const [field,value] of rows){
      const row=table.insertRow(),th=el('th',field);
      th.scope='row';
      row.append(th,el('td',value));
    }
    return details;
  }

  function prompt(card){
    $('name').textContent=card.question;
    $('chapter').textContent='第 '+card.chapter+' 章';
    const years=Object.keys(card.paper).sort((a,b)=>b-a);
    $('years').replaceChildren(...years.map((y,i)=>{
      const label=y==='2026'?'2026 模拟':y+(i===years.length-1?' 年':'');
      return el('span',label+(i<years.length-1?'、':''));
    }));
    const host=$('material');
    host.replaceChildren();
    if(card.example||card.practice){
      const example=el('p');
      example.append(el('b',card.example?'练习示例':'补充情境'),card.example||card.practice);
      host.append(example);
    }
    if(card.diagram)host.append(el('small','补绘练习图 · 原图缺失'),picture(card.diagram));
    if(card.table)host.append(specification(card.table));
  }

  function block(b){
    if(typeof b==='string')return line('p',b);
    if(b.heading)return line('h3',b.heading);
    if(b.image)return picture(b);
    const extra=el('section','','supplement');
    extra.append(el('h3','补充'),...b.extra.map(t=>line('p',t)));
    return extra;
  }

  function references(card){
    const chapter='第 '+card.chapter+' 章　'+SHORT_CHAPTERS[card.chapter];
    const refs=[el('p',chapter,'chapter-title')];
    for(const key of card.refs){
      const p=el('p','','location');
      p.append(el('b','主册 '+key),el('span',SHORT_SECTIONS[key]));
      refs.push(p);
    }
    if(card.cite)refs.push(el('p',card.cite));
    if(card.notice){
      const note=el('p','','variation');
      note.append(el('b','资料差异　'),card.notice);
      refs.push(note);
    }
    return refs;
  }

  function render(card,shown){
    // Keep a reference table open when the learner compares it with the answer.
    if($('material').dataset.id!==card.id){
      prompt(card);
      $('material').dataset.id=card.id;
    }
    $('answer').hidden=!shown;
    $('recall').querySelector('summary').textContent=card.example?'模拟卷设问说明':'回忆原题情况说明';
    $('answer').replaceChildren(...(shown?card.answer.map(block):[]));
    $('references').replaceChildren(...(shown?references(card):[]));
  }

  function format(card,formatImage){
    const lines=['【软件工程 · 简答题】',card.question];
    if(card.example)lines.push('','练习示例：'+card.example);
    if(card.practice)lines.push('','补充情境：'+card.practice);
    if(card.diagram)lines.push('','补绘练习图 · 原图缺失',formatImage(card.diagram));
    if(card.table){
      lines.push('','附表（酒店数据库管理用例规约）：');
      for(const [field,value] of card.table){
        lines.push(`${field}：${value.replace(/\n/g,'\n  ')}`);
      }
    }
    return lines.join('\n');
  }

  return {kind:'short',label:'简答题',questions:SHORT_QUESTIONS,render,format,afterToggle};
})();
