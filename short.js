'use strict';
// Only the contents of the card differ from the term drill.
const shortPractice=(()=>{
  function el(tag,text,cls){
    const node=document.createElement(tag);
    if(text)node.textContent=text;
    if(cls)node.className=cls;
    return node;
  }

  function line(tag,text){
    const node=el(tag);
    text.split('**').forEach((s,i)=>{
      node.append(i%2?el('strong',s,s.length<=6?'keep':''):s);
    });
    return node;
  }

  function picture({image,alt}){
    const button=el('button','','picture'),img=el('img');
    img.src=image;
    img.alt=alt;
    button.title='点击放大';
    button.append(img);
    button.onclick=()=>{
      const zoom=$('zoom'),large=zoom.querySelector('img');
      large.src=image;
      large.alt=alt;
      zoom.showModal();
      zoom.querySelector('div').scrollTo(0,0);
    };
    return button;
  }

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
    const years=Object.keys(card.paper);
    $('years').replaceChildren(...years.map((y,i)=>{
      const label=y==='2026'?'2026 模拟':y+(i===years.length-1?' 年':'、');
      return el('span',label);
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

  function afterToggle(shown){
    // On long cards the button moves far down the page. Keep the start in view.
    const target=shown?$('answer'):$('name');
    const top=target.getBoundingClientRect().top;
    if(top<0||top>innerHeight*.67)target.scrollIntoView({block:'start'});
  }
  return {render,afterToggle};
})();
