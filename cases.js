'use strict';
const writtenPractice=(()=>{
  const {el,line,picture,afterToggle}=writtenUI;
  const yearOf=card=>Object.keys(card.paper)[0];
  // Keep the source bank and its Word references in their original order.
  const questions=[...CASE_BANK.questions].sort((a,b)=>{
    const year=yearOf(a);
    return yearOf(b)-year||a.paper[year]-b.paper[year];
  });
  const years=[...new Set(questions.map(yearOf))];

  function table(rows){
    const host=el('div','','case-table'),table=el('table');
    const [labels,...data]=rows;
    const header=table.createTHead().insertRow();
    for(const label of labels){
      const th=el('th',label);
      th.scope='col';
      header.append(th);
    }
    const body=table.createTBody();
    for(const fields of data){
      const row=body.insertRow();
      fields.forEach((text,i)=>{
        const cell=row.insertCell();
        cell.dataset.label=labels[i];
        cell.textContent=text;
      });
    }
    if(labels.length>2)table.classList.add('wide');
    host.append(table);
    return host;
  }

  function block(b){
    if(typeof b==='string')return line('p',b);
    if(b.rows)return table(b.rows);
    if(b.code){
      const pre=el('pre');
      pre.append(el('code',b.code));
      return pre;
    }
    if(b.image){
      const figure=el('figure');
      figure.append(picture(b),el('figcaption',b.alt+' · 点击放大'));
      return figure;
    }
    if(b.shared){
      const details=el('details','','shared');
      details.append(el('summary',b.label),...b.shared.map(block));
      return details;
    }
    if(b.heading)return el('h3',b.heading);
    if(b.label){
      const p=el('p');
      p.append(el('b',b.label),b.text);
      return p;
    }
    const p=line('p',b.context);
    p.className='context';
    return p;
  }

  function references(card){
    const title=el('p','第 '+card.chapter+' 章　'+CASE_BANK.chapters[card.chapter],'chapter-title');
    const reading=el('details','','reading');
    reading.append(el('summary','主册要点 · '+Object.keys(card.refs).join('、')));
    for(const [section,lines] of Object.entries(card.refs)){
      reading.append(el('h3',section+'　'+CASE_BANK.sections[section]),...lines.map(s=>line('p',s)));
    }
    const source=el('div','','case-source');
    for(const [label,text] of [['题目',card.source],['解答',card.cite]]){
      const p=el('p');
      p.append(el('b',label),text);
      source.append(p);
    }
    return [title,reading,source];
  }

  function render(card,shown){
    const material=$('material');
    if(material.dataset.id!==card.id){
      const year=yearOf(card);
      $('name').textContent=card.question;
      $('chapter').textContent='第 '+card.chapter+' 章';
      $('years').textContent=year==='2026'?'2026 课堂示例':year+' 年 · 自测 '+card.number;
      material.replaceChildren(...card.material.map(block));
      material.dataset.id=card.id;
    }
    $('answer').hidden=!shown;
    $('answer').replaceChildren(...(shown?[el('h3','参考解答','answer-title'),...card.answer.map(block)]:[]));
    $('references').replaceChildren(...(shown?references(card):[]));
  }

  function formatTable(rows){
    const [header,...body]=rows;
    const row=cols=>'| '+cols.map(c=>String(c).replace(/\|/g,'\\|').replace(/\n/g,' ')).join(' | ')+' |';
    return [row(header),'| '+header.map(()=>'---').join(' | ')+' |',...body.map(row)].join('\n');
  }

  function formatBlock(b,formatImage){
    if(typeof b==='string')return b.replaceAll('**','');
    if(b.rows)return formatTable(b.rows);
    if(b.code)return '```\n'+b.code+'\n```';
    if(b.image)return formatImage(b);
    if(b.shared)return ['【'+b.label+'】',...b.shared.map(part=>formatBlock(part,formatImage))].join('\n');
    if(b.heading)return b.heading;
    if(b.label)return b.label+'：'+b.text;
    return b.context.replaceAll('**','');
  }

  function format(card,formatImage){
    const body=card.material.map(b=>formatBlock(b,formatImage)).filter(Boolean);
    return [`【软件工程 · 综合题】\n${card.question}`,...body].join('\n\n');
  }

  return {kind:'cases',label:'综合题',yearLabel:'2026 课堂示例',questions,years,render,format,afterToggle};
})();
