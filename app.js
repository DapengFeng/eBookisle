'use strict';
const $=id=>document.getElementById(id);
const lib=window.LibrarySearch;
const icons={
  moon:'<path d="M20.8 14A9 9 0 0 1 10 3.2 9 9 0 1 0 20.8 14Z"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
  search:'<circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5 5"/>',
  x:'<path d="m6 6 12 12M6 18 18 6"/>',
  external:'<path d="M6 18 18 6M7 6h11v11"/>',
};
const svg=name=>`<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${icons[name]}</svg>`;
document.querySelectorAll('[data-icon]').forEach(el=>el.outerHTML=svg(el.dataset.icon));
function theme(){
  const dark=document.documentElement.dataset.theme==='dark';
  $('theme').innerHTML=svg(dark?'sun':'moon')+(dark?'浅色模式':'深色模式');
}
theme();
$('theme').onclick=()=>{
  const next=document.documentElement.dataset.theme==='dark'?'light':'dark';
  document.documentElement.dataset.theme=next;
  try{localStorage.setItem('eBookisle.theme',next)}catch{}
  theme();
};

const query=$('query');
const groups=new Map();
let term='',reference,checking=false;

function clear(){
  lib.cancel();
  groups.clear();
  term='';
  reference=null;
  $('catalog').hidden=true;
  $('results').replaceChildren();
}
function update(){
  query.setCustomValidity('');
  $('clear-query').hidden=!query.value;
  $('shortcut').hidden=!!query.value;
  if(term&&term!==query.value.trim())clear();
  if(!query.value)document.body.classList.remove('searched');
}
$('clear-query').onclick=()=>{query.value='';update();query.focus()};
query.addEventListener('input',update);
query.addEventListener('invalid',()=>query.setCustomValidity('请输入完整书名或作者全名'));
$('search-form').onsubmit=event=>{
  event.preventDefault();
  const match=BookMatch.create(query.value);
  if(!match.term){query.setCustomValidity('请输入完整书名或作者全名');query.reportValidity();return}
  clear();
  term=query.value.trim();
  checking=true;
  document.body.classList.add('searched');
  $('catalog').hidden=false;
  render();
  lib.run(match,(key,items)=>{
    groups.set(key,items);
    render();
  },item=>{
    reference=item;
    checking=false;
    if(groups.size===lib.keys.length&&!$('results').querySelector('.result'))render();
  });
};
function make(tag,cls,content){
  const node=document.createElement(tag);
  if(cls)node.className=cls;
  if(content)node.textContent=content;
  return node;
}
function external(cls,url,label){
  const a=make('a',cls,label);
  a.href=url;a.target='_blank';a.rel='noopener noreferrer';
  return a;
}
function emptyState(failed){
  const box=make('div','empty');
  const message=failed?'未能连接检索网站，请重试。':reference?
    '仅找到同名书目，未找到匹配的电子书。':
    '未找到完全匹配的电子书，请核对完整书名或作者全名。';
  box.append(make('p','',message));
  if(reference){
    const card=external('reference',reference.url);
    const title=make('strong','',reference.title);title.dir='auto';
    const info=make('span','',[reference.author,reference.year].filter(Boolean).join(' · '));
    const label=make('span','ref-label','查看同名书目');
    label.insertAdjacentHTML('beforeend',svg('external'));
    card.append(title,info,label);
    box.append(card);
  }
  return box;
}
function bookRow(book){
  const row=make('article','result');
  const text=make('div','result-book');
  const title=make('strong','',book.title);title.dir='auto';
  text.append(title);
  if(book.author)text.append(make('span','by',book.author));
  const links=make('div','editions');
  const counts=new Map();
  for(const {key,url} of book.links){
    const n=(counts.get(key)||0)+1;
    counts.set(key,n);
    const repeated=book.links.some(link=>link.key===key&&link.url!==url);
    const suffix=repeated?' · '+(key==='pg'?'#'+url.split('/').pop():n):'';
    const name=lib.sites[key].name+suffix;
    const link=external('edition',url,name);
    link.setAttribute('aria-label',book.title+' · '+name);
    link.insertAdjacentHTML('beforeend',svg('external'));
    links.append(link);
  }
  row.append(text,links);
  return row;
}
function render(){
  const pending=groups.size<lib.keys.length;
  const errors=lib.keys.filter(k=>groups.get(k)===null);
  const failed=errors.length===lib.keys.length;
  const books=BookMatch.group(lib.keys.flatMap(k=>groups.get(k)||[]));
  const verifying=!pending&&!books.length&&checking;
  $('progress').textContent=pending?'正在搜索…':verifying?'正在核对同名书目…':`精确匹配 ${books.length} 本`;
  $('failed').hidden=pending||!errors.length;
  if(!$('failed').hidden){
    $('failed').textContent=failed?'搜索未完成。':'部分网站暂未连接。';
    const retry=make('button','retry','重新查询');
    retry.onclick=()=>$('search-form').requestSubmit();
    $('failed').append(retry);
  }
  $('results').hidden=!books.length&&(pending||verifying);
  if(!$('results').hidden)$('results').replaceChildren(...(books.length?books.map(bookRow):[emptyState(failed)]));
}
document.addEventListener('keydown',e=>{
  if(e.key==='/'&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&e.target!==query){
    e.preventDefault();query.focus();
  }
});
