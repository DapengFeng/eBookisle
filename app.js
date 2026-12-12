'use strict';
const $=id=>document.getElementById(id);
const lib=window.LibrarySearch;
const icons={
  moon:'<path d="M20.8 14A9 9 0 0 1 10 3.2 9 9 0 1 0 20.8 14Z"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
  search:'<circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5 5"/>',
  x:'<path d="m6 6 12 12M6 18 18 6"/>',
  external:'<path d="M6 18 18 6M7 6h11v11"/>',
  pg:'<path d="m2 8 10-5 10 5H2ZM5 11v7m5-7v7m4-7v7m5-7v7M2 21h20"/>',
  shuge:'<rect x="4" y="3" width="16" height="18" rx="1"/><path d="M8 3v18m-5-14h3m-3 5h3m-3 5h3m9-11v7h-3V6z"/>',
  wiki:'<path d="M12 7v14c-3-3-6-3-10-3V4c4 0 7 0 10 3 3-3 6-3 10-3v14c-4 0-7 0-10 3Z"/>',
  libgen:'<path d="M3 4h4v16H3zm4 2h4v14H7zm6-1 4-1 4 15-4 1zM3 16h8m4-3 4-1"/>',
  pdfdrive:'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Zm0 0v6h6m-8 3v7m-3-3 3 3 3-3"/>',
  standard:'<path d="m4 3 4 15 5-12m7-3-4 15-4-11M2 3h6m8 0h6M7 21h10"/>',
  stax:'<path d="M2 8 12 3l10 5-10 5L2 8Zm0 4 10 5 10-5M2 16l10 5 10-5"/>',
  obp:'<path d="M4 19c1-4 2-7 5-11 3-4 8-5 13-6-1 8-5 15-13 15M2 22 16 8m-5 5h6"/>',
  oapen:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M9 10V7a5 5 0 0 1 10 0M12 15v2"/>'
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
const defaultPlaceholder=query.placeholder;
let selected='',term='',requested=[];
const groups=new Map();
const buttons=new Map();
for(const [key,site] of Object.entries(lib.sites)){
  const btn=document.createElement('button');
  const inline=lib.keys.includes(key);
  btn.className='site '+key;
  btn.dataset.key=key;
  btn.innerHTML=`<span class="symbol">${svg(key)}</span><span class="site-name">${site.name}</span><small></small>${svg(inline?'search':'external')}`;
  btn.title=inline?'只搜索 '+site.name:'查看 '+site.name+' 原站搜索入口';
  btn.onclick=()=>{
    const q=query.value.trim();
    if(!q){choose(key);query.focus();return}
    run(key,q);
  };
  $('sites').append(btn);
  buttons.set(key,btn);
}
function choose(key){
  selected=key;
  query.placeholder=lib.sites[key]?.placeholder||defaultPlaceholder;
  $('scope').hidden=!key;
  $('chosen').textContent=key?lib.sites[key].name:'';
  $('submit').textContent=key?'搜索':'跨站搜索';
  buttons.forEach((btn,k)=>btn.setAttribute('aria-pressed',String(k===key)));
}
function clear(){
  lib.cancel();
  term='';groups.clear();requested=[];
  $('catalog').hidden=true;
  $('visit').removeAttribute('href');
  $('network').classList.remove('compact');
  $('hint').textContent='选择一个网站单独搜索';
  $('results').replaceChildren();
  for(const btn of buttons.values())btn.querySelector('small').textContent='';
}
function update(){
  $('clear-query').hidden=!query.value;
  $('shortcut').hidden=!!query.value;
  if(term&&query.value.trim()!==term)clear();
}
$('all').onclick=()=>{choose('');clear();query.focus()};
$('clear-query').onclick=()=>{query.value='';choose('');update();query.focus()};
query.addEventListener('input',update);
query.addEventListener('invalid',()=>query.setCustomValidity('请输入书名、作者或关键词'));
query.addEventListener('input',()=>query.setCustomValidity(''));
$('search-form').onsubmit=event=>{
  event.preventDefault();
  const q=query.value.trim();
  if(!q){query.value='';query.reportValidity();return}
  run(selected,q);
};
function run(key,q){
  clear();
  choose(key);
  term=q;
  // A site can have both a live search adapter and an optional original-site link.
  requested=key?lib.keys.filter(k=>k===key):lib.keys;
  $('network').classList.add('compact');
  $('hint').textContent='点击站点继续搜索';
  $('catalog').hidden=false;
  $('filter').replaceChildren(new Option('全部网站',''));
  for(const k of requested)$('filter').add(new Option(lib.sites[k].name,k));
  $('filter').hidden=!!key;
  render();
  if(requested.length)lib.run(term,requested,(k,items)=>{groups.set(k,items);render()});
  if($('network').getBoundingClientRect().top>innerHeight*.54)$('network').scrollIntoView();
}
function make(tag,cls,content){
  const node=document.createElement(tag);
  if(cls)node.className=cls;
  if(content)node.textContent=content;
  return node;
}
function render(){
  const pick=$('filter').value;
  const site=lib.sites[selected||pick];
  const direct=site?.link?.(encodeURIComponent(term));
  $('visit').hidden=!direct||!requested.length;
  if(direct)$('visit').href=direct;
  else $('visit').removeAttribute('href');
  $('failed').hidden=true;
  if(!requested.length){
    $('progress').textContent='';
    const box=make('div','handoff');
    const go=make('a','primary',`在 ${site.name} 搜索`);
    go.href=direct;go.target='_blank';go.rel='noopener noreferrer';
    go.insertAdjacentHTML('beforeend',svg('external'));
    box.append(make('p','',`${site.name} 的结果需在原站查看。`),go);
    $('results').replaceChildren(box);
    return;
  }
  const pending=requested.length-groups.size;
  const errors=requested.filter(k=>groups.get(k)===null);
  for(const k of requested){
    const items=groups.get(k);
    buttons.get(k).querySelector('small').textContent=items===undefined?'…':items===null?'未连接':String(items.length);
  }
  const used=pick?[pick]:requested;
  const rows=used.flatMap(k=>groups.get(k)||[]);
  const norm=t=>t.normalize('NFKC').toLowerCase().replace(/\s+/g,'');
  const target=norm(term);
  function relevance(e){
    const t=norm(e.title),a=norm(e.author);
    return t===target?0:a===target?1:t.startsWith(target)?2:t.includes(target)?3:a.includes(target)?4:5;
  }
  rows.sort((a,b)=>relevance(a)-relevance(b));
  $('progress').textContent=(pending?`正在查询 ${pending} 个网站 · `:'')+`已返回 ${rows.length} 条`;
  $('failed').hidden=!errors.length;
  if(errors.length){
    $('failed').textContent=errors.map(k=>lib.sites[k].name).join('、')+' 暂未连接。';
    const retry=make('button','retry','重新查询');
    retry.onclick=()=>run(selected,term);
    $('failed').append(retry);
  }
  const list=document.createDocumentFragment();
  for(const e of rows){
    const link=make('a','result');
    link.href=e.url;link.target='_blank';link.rel='noopener noreferrer';
    const badge=make('span','symbol '+e.key);
    badge.innerHTML=svg(e.key);
    const text=make('span','result-book');
    const title=make('strong','',e.title);title.dir='auto';
    text.append(title);
    if(e.author)text.append(make('span','by',e.author));
    const arrow=make('span','arrow');
    arrow.innerHTML=svg('external');
    link.append(badge,text,make('span','origin',lib.sites[e.key].name),arrow);
    list.append(link);
  }
  if(!rows.length){
    const waiting=used.some(k=>!groups.has(k));
    const failed=used.some(k=>groups.get(k)===null);
    const message=failed?'部分结果未能加载，请重试。':'暂未找到匹配的结果，请尝试其他关键词。';
    list.append(make('p','empty',waiting?'正在查询…':message));
  }
  $('results').replaceChildren(list);
}
$('filter').onchange=render;
document.addEventListener('keydown',e=>{
  if(e.key==='/'&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&!e.target.matches('input,select')){
    e.preventDefault();query.focus();
  }
});
