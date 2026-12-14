'use strict';
// Pair only a user-opened search tab and the tab that requested it.
async function relay(msg,sender){
  if(!sender.tab||sender.frameId!==0||!/^[a-f0-9-]{36}$/.test(msg.id))return false;
  const tab=sender.tab.id;
  if(sender.url.startsWith('https://dapengfeng.github.io/eBookisle/')){
    if(msg.type==='open'){
      const url=new URL(msg.url);
      if(url.origin!=='https://z-library.sk'||url.username||url.password||!url.pathname.startsWith('/s/'))return false;
      url.hash='ebookisle='+msg.id;
      await chrome.tabs.create({url:url.href,openerTabId:tab,windowId:sender.tab.windowId});
      return true;
    }
    if(msg.type==='save'){
      const source=await chrome.tabs.get(msg.source);
      if(source.openerTabId!==tab)return false;
      return chrome.tabs.sendMessage(source.id,{type:'save',id:msg.id,pdf:msg.pdf},{frameId:0});
    }
  }
  if(sender.url.startsWith('https://z-library.sk/s/')&&msg.type==='results'&&sender.tab.openerTabId!=null){
    return chrome.tabs.sendMessage(sender.tab.openerTabId,
      {type:'results',id:msg.id,source:tab,rows:msg.rows},{frameId:0});
  }
  return false;
}
chrome.runtime.onMessage.addListener((msg,sender,reply)=>{
  relay(msg,sender).then(reply,()=>reply(false));
  return true;
});
