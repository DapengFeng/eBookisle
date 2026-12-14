'use strict';
// Read only result cards in a search explicitly opened from eBookisle.
(()=>{
  const id=location.hash.match(/^#ebookisle=([a-f0-9-]{36})$/)?.[1];
  if(!id)return;
  let rows=[],timer;
  const publish=()=>{
    const found=ZLibrary.parse(document);
    if(!found?.length||JSON.stringify(rows)===JSON.stringify(found))return;
    rows=found;
    chrome.runtime.sendMessage({type:'results',id,rows}).catch(()=>{});
  };
  const watch=new MutationObserver(()=>{
    clearTimeout(timer);
    timer=setTimeout(publish,300);
  });
  watch.observe(document.body,{childList:true,subtree:true});
  setTimeout(()=>watch.disconnect(),60000);
  publish();
  chrome.runtime.onMessage.addListener((msg,sender,reply)=>{
    if(msg.type!=='save'||msg.id!==id||!msg.pdf)return;
    const row=rows.find(item=>item.pdf===msg.pdf);
    if(!row?.pdf)return;
    ZLibrary.save(row).then(()=>reply(true),()=>reply(false));
    return true;
  });
})();
