'use strict';
(()=>{
  const action=document.getElementById('z-search');
  if(!action)return;
  let source,lookup,rows=[];
  const notify=(type,data)=>document.dispatchEvent(new CustomEvent('ebookisle:'+type,{detail:JSON.stringify(data)}));
  chrome.runtime.onMessage.addListener((msg,sender,reply)=>{
    if(msg.type!=='results'||msg.id!==action.dataset.id||!Array.isArray(msg.rows))return;
    source=msg.source;
    lookup=msg.id;
    rows=msg.rows;
    notify('results',{id:msg.id,rows});
    reply(true);
  });
  document.addEventListener('click',async event=>{
    if(!event.isTrusted||event.button||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
    const link=event.target.closest('a');
    const id=action.dataset.id;
    if(!link||!id)return;
    if(link===action){
      event.preventDefault();
      const url=link.href;
      const opened=await chrome.runtime.sendMessage({type:'open',id,url}).catch(()=>false);
      if(!opened)window.open(url,'_blank','noopener,noreferrer');
      return;
    }
    if(!link.matches('a.edition.pdf')||id!==lookup||!rows.some(row=>row.pdf===link.href))return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if(link.ariaBusy==='true')return;
    link.ariaBusy='true';
    notify('download',{id,status:'pending'});
    const ok=await chrome.runtime.sendMessage({type:'save',id,source,pdf:link.href}).catch(()=>false);
    link.ariaBusy='false';
    notify('download',{id,status:ok?'saved':'failed'});
  },true);
})();
