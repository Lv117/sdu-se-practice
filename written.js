'use strict';
// Shared presentation helpers for the short-answer and case-study pages.
const writtenUI=(()=>{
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

  function picture({image,alt,width,height}){
    const button=el('button','','picture'),img=el('img');
    img.src=image;
    img.alt=alt;
    if(width&&height){img.width=width;img.height=height}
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

  function afterToggle(shown){
    // On long cards the button moves far down the page. Keep the start in view.
    const target=shown?$('answer'):$('name');
    const top=target.getBoundingClientRect().top;
    if(top<0||top>innerHeight*.67)target.scrollIntoView({block:'start'});
  }
  return {el,line,picture,afterToggle};
})();
