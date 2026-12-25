// One progress file per bank. Never ship a credential with the site.
(()=>{
 const quiz=!!document.querySelector('#nav');
 const kind=quiz?'quiz':typeof practiceKind==='undefined'?'terms':practiceKind;
 const writtenBank=kind==='short'||kind==='cases';
 const key='sdu.se.'+kind+'.v1',auth='sdu.se.sync.token',baseKey=key+'.synced';
 const endpoint='https://api.github.com/repos/Lv117/se-progress/contents/'+kind+'.json';
 const current=()=>quiz?db:state;
 const btn=document.createElement('button');
 btn.id='syncButton';btn.textContent='云同步';
 document.querySelector('#reset').before(btn);
 const dlg=document.createElement('dialog');
 dlg.id='syncBox';
 dlg.innerHTML=`<h2>刷题进度同步</h2>
 <p id="syncInfo"></p>
 <section><p>使用 Lv117 的私有仓库分别同步选择判断、名词解释、简答题和综合题。每台设备连接一次即可。</p>
 <p>在 GitHub <a target="_blank" rel="noopener noreferrer" href="https://github.com/settings/personal-access-tokens/new?name=SE-practice&target_name=Lv117&contents=write&expires_in=90">创建精细权限令牌</a>，选择 Only select repositories，仅勾选 <b>se-progress</b>，将 Contents 设为 Read and write。</p>
 <input type="password" autocomplete="off" aria-label="同步令牌" placeholder="粘贴 github_pat_ 开头的令牌">
 <p>令牌会保存在此浏览器，仅用于访问 GitHub。请在个人设备上使用，到期后重新连接。</p></section>
 <form method="dialog"><button>关闭</button><button type="button" id="unlink">断开</button><button type="button" class="primary" id="linkSync">连接同步</button></form>`;
 const backups=document.querySelector('details.backups');
 if(backups){
   dlg.querySelector('form').before(backups);
   backups.hidden=false;
 }
 document.body.append(dlg);
 const input=dlg.querySelector('input'),info=dlg.querySelector('p'),link=dlg.querySelector('#linkSync');
 let token,base,busy=false,timer,previous=JSON.stringify(current());
 try{token=localStorage.getItem(auth);base=JSON.parse(localStorage.getItem(baseKey))}catch{}
 function status(label,msg){
   btn.textContent=label;info.textContent=msg;
   dlg.querySelector('section').hidden=!!token;
   dlg.querySelector('#unlink').hidden=!token;
   link.textContent=token?'立即同步':'连接同步';
 }
 status('云同步','当前仅保存在本机。');
 btn.onclick=()=>dlg.showModal();
 dlg.onclose=()=>input.value='';
 dlg.querySelector('#unlink').onclick=()=>{
   token=null;localStorage.removeItem(auth);status('云同步','已断开本机同步，本地和云端记录均已保留。');
 };
 link.onclick=()=>{
   if(!token&&!/^github_pat_[a-zA-Z0-9_]+$/.test(input.value.trim())){info.textContent='请填写精细权限令牌。';return}
   sync(token||input.value.trim());
 };
 const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const dict=x=>x&&typeof x==='object'&&!Array.isArray(x);
 // Three-way merge keeps edits to different questions, including offline changes.
 function merge(old,a,b,k=''){
   if(same(a,b)||same(old,b))return a;
   if(same(old,a))return b;
   if(k==='seen'&&Array.isArray(a)&&Array.isArray(b))return [...new Set([...b,...a])];
   if(dict(a)&&dict(b)){
     const out={};
     for(const name of new Set([...Object.keys(b),...Object.keys(a)])){
       if(['__proto__','prototype','constructor'].includes(name))continue;
       const v=merge(old?.[name],a[name],b[name],name);
       if(v!==undefined)out[name]=v;
     }
     return out;
   }
   if(typeof a==='string'&&typeof b==='string'&&a&&b.startsWith(a))return b;
   return a;
 }
 async function sync(t=token){
   if(!t||busy)return;
   const connecting=!token;
   busy=true;link.disabled=true;
   const request=async body=>{
     const r=await fetch(endpoint,{headers:{Authorization:'Bearer '+t,Accept:'application/vnd.github+json'},cache:'no-store',redirect:'error',signal:AbortSignal.timeout(15000),
       ...(body?{method:'PUT',body:JSON.stringify(body)}:{})});
     // On first use a written bank may not have a progress file yet. Creation without a SHA cannot
     // overwrite an existing file. Never recreate a previously synced file.
     if(!body&&writtenBank&&!base&&r.status===404)return null;
     if(!r.ok)throw Error(String(r.status));
     return r.json();
   };
   try{
     const file=await request();
     if(connecting ? (!dlg.open||token) : token!==t)return;
     const creating=writtenBank&&!base&&file===null;
     const remote=creating?{rounds:{}}:JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(file.content),c=>c.charCodeAt(0))));
     if(!dict(remote.rounds)||!creating&&!file.sha||quiz&&!dict(remote.stars))throw Error();
     if(!token&&!creating){localStorage.setItem(auth,t);token=t;input.value=''}
     const local=JSON.parse(JSON.stringify(current()));
     if(!base)localStorage.setItem(key+'.beforeSync',JSON.stringify(local));
     const combined=base?merge(base,local,remote):merge({},local,remote);
     if(!base){
       // Prefer cloud navigation on a new device. Retain local answers and favorites.
       for(const k of ['year','type','mode','random'])if(k in remote)combined[k]=remote[k];
       for(const [id,r] of Object.entries(remote.rounds)){
         combined.rounds[id].order=r.order;combined.rounds[id].pos=r.pos;
       }
     }
     if(!same(combined,remote)){
       const content=btoa(Array.from(new TextEncoder().encode(JSON.stringify(combined)),n=>String.fromCharCode(n)).join(''));
       await request({message:'Sync '+kind,sha:file?.sha,content});
     }
     if(creating&&connecting&&!token&&dlg.open){localStorage.setItem(auth,t);token=t;input.value=''}
     if(token!==t)return;
     base=structuredClone(combined);localStorage.setItem(baseKey,JSON.stringify(base));
     const next=merge(local,current(),combined);
     if(!same(next,current())){
       previous=JSON.stringify(next);
       if(quiz){db=next;loadRound()}else{state=next;load()}
     }
     status('已同步','上次同步 '+new Date().toLocaleTimeString()+'。联网时自动同步，断开后保留记录。');
     if(!same(current(),base))schedule();
   }catch(e){
     if(writtenBank&&e.message==='404')status('待同步','无法访问'+writtenPractice.label+'进度。请检查私有仓库权限和 '+kind+'.json。本机进度与其他板块的连接均已保留。');
     else if(['401','404'].includes(e.message)){token=null;localStorage.removeItem(auth);status('重新连接','请检查令牌有效期和 se-progress 仓库权限。')}
     else if(e.message==='403')status('权限不足','请检查 Contents 读写权限或稍后重试。');
     else{status('待同步','本机记录已保留，联网后自动重试。');if(e.message==='409'||e.message==='422'&&writtenBank&&!base)schedule()}
   }finally{busy=false;link.disabled=false}
 }
 function schedule(){
   clearTimeout(timer);
   if(token){btn.textContent='待同步';timer=setTimeout(()=>sync(),1200)}
 }
 window.addEventListener('quiz-saved',()=>{
   const value=JSON.stringify(current());
   if(value!==previous){previous=value;schedule()}
 });
 window.addEventListener('online',()=>sync());
 window.addEventListener('storage',e=>{if(e.key===auth){token=e.newValue;if(token)sync();else status('云同步','已断开同步。')}});
 document.addEventListener('visibilitychange',()=>sync());
 setInterval(()=>{if(!document.hidden)sync()},20000);
 if(token)sync();
})();

