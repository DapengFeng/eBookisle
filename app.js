'use strict';
const $ = id => document.getElementById(id);
const icons = {
  bookmark:'<path d="M6 4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17l-6-4-6 4Z"/>',
  dice:'<rect x="3" y="3" width="18" height="18" rx="4" transform="rotate(-10 12 12)"/><path d="M7.5 9h.1m4.4 3h.1m4.4 3h.1" stroke-width="3"/>',
  moon:'<path d="M20.8 14A9 9 0 0 1 10 3.2 9 9 0 1 0 20.8 14Z"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
  search:'<circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5 5"/>',
  x:'<path d="m6 6 12 12M6 18 18 6"/>',
  down:'<path d="m6 9 6 6 6-6"/>',
  grid:'<rect x="3" y="3" width="7" height="7" rx="1.2"/><rect x="14" y="3" width="7" height="7" rx="1.2"/><rect x="3" y="14" width="7" height="7" rx="1.2"/><rect x="14" y="14" width="7" height="7" rx="1.2"/>',
  list:'<path d="M8 5h13M8 12h13M8 19h13M3 5h.5M3 12h.5M3 19h.5" stroke-width="2"/>',
  left:'<path d="m15 6-6 6 6 6"/>',right:'<path d="m9 6 6 6-6 6"/>',
  external:'<path d="M7 17 19 5M8 5h11v11"/>',
  ornament:'<path d="m1 12 11-7 11 7-11 7Zm3 0 8-4 8 4-8 4Z" stroke-width=".6"/><circle cx="12" cy="12" r="2" fill="currentColor"/>'
};
const icon = name => `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${icons[name]}</svg>`;
document.querySelectorAll('[data-icon]').forEach(n=>n.outerHTML=icon(n.dataset.icon));
const esc = val => String(val).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt = n => n.toLocaleString('en-US');
const read = (key,fallback) => { try{return JSON.parse(localStorage.getItem('eBookisle.'+key))??fallback}catch{return fallback} };
const write = (key,val) => { try{localStorage.setItem('eBookisle.'+key,JSON.stringify(val));return true}catch{return false} };
const saved = new Set(read('shelf',[]));
const categories = {Fiction:'小说',Literature:'文学',Poetry:'诗歌',Drama:'戏剧',Children:'儿童文学',History:'历史',Biography:'传记',Philosophy:'哲学',Science:'科学',Society:'社会',Travel:'旅行',Art:'艺术',Religion:'宗教',Other:'其他'};
const languages = {zh:'中文',en:'英语',ja:'日语',fr:'法语',de:'德语',es:'西班牙语',it:'意大利语',ru:'俄语',ko:'韩语',pt:'葡萄牙语',nl:'荷兰语',la:'拉丁语',fi:'芬兰语',el:'希腊语',hu:'匈牙利语',sv:'瑞典语',eo:'世界语',ang:'古英语',enm:'中古英语',grc:'古希腊语'};
const intlNames = typeof Intl.DisplayNames!=='undefined' && new Intl.DisplayNames('zh-CN',{type:'language'});
const languageName = c=> languages[c] || (intlNames && intlNames.of(c)) || c;
const langLabel = book=>book[3].split(',').map(languageName).join('、');
const category = book => categories[book[4]] || book[4];
const simplify = s => s.replace(/[\u3400-\u9fff]/g,c=>window.PG_ZH?.[c]||c);
const normalize = s => simplify(s.normalize('NFKC').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')).replace(/[\s.,;:!?'"‘’“”·\-—_()《》，。、：！？/\\]+/g,'');
const names = {
  'Cao, Xueqin':'曹雪芹','Shi, Nai\'an':'施耐庵','Luo, Guanzhong':'罗贯中',"Wu, Cheng'en":'吴承恩','Lu, Xun':'鲁迅','Confucius':'孔子','Laozi':'老子','Sunzi':'孙子',
  'Sima, Qian':'司马迁','Hengtangtuishi':'蘅塘退士','Shen, Fu':'沈复','Wu, Jingzi':'吴敬梓','Shen, Kuo':'沈括','Li, Bai':'李白','Li, Qingzhao':'李清照','Li, He':'李贺','Li, Shangyin':'李商隐',
  'Pu, Songling':'蒲松龄','Liu, E':'刘鹗','Tang, Xianzu':'汤显祖','Mo, Di':'墨子','Song, Yingxing':'宋应星','Tao, Qian':'陶渊明','Wang, Guowei':'王国维',
  'Chen, Shou':'陈寿','Han, Fei':'韩非','Liu, An':'刘安','Ban, Gu':'班固','Lu, Yu':'陆羽','Gan, Bao':'干宝','Mengzi':'孟子','Mencius':'孟子','Zhuangzi':'庄子','Zhu, Xi':'朱熹',
  'Feng, Menglong':'冯梦龙','Bai, Juyi':'白居易','Cao, Zhi':'曹植','Anonymous':'佚名','Guiguzi':'鬼谷子','Ji, Yun':'纪昀','Xiaoxiaosheng':'兰陵笑笑生'
};
const authorKeys = {'Austen, Jane':'简奥斯汀 Jane Austen','Shakespeare, William':'莎士比亚','Dickens, Charles':'狄更斯','Doyle, Arthur Conan':'柯南道尔','Carroll, Lewis':'刘易斯卡罗尔','Twain, Mark':'马克吐温','Plato':'柏拉图','Tolstoy, Leo':'托尔斯泰','Melville, Herman':'梅尔维尔','Fitzgerald, F. Scott':'菲茨杰拉德','Kafka, Franz':'卡夫卡','Hugo, Victor':'雨果','Dostoyevsky, Fyodor':'陀思妥耶夫斯基'};
const aliases = {
  23950:'三国演义',1342:'傲慢与偏见',64317:'了不起的盖茨比 大亨小传',11:'爱丽丝梦游仙境 爱丽丝漫游奇境记',2701:'白鲸记 Moby Dick',84:'弗兰肯斯坦 科学怪人',1661:'福尔摩斯探案集',1260:'简爱',1497:'理想国',345:'德古拉 吸血鬼',98:'双城记',74:'汤姆索亚历险记',5200:'变形记',2554:'罪与罚',2591:'格林童话',1184:'基督山伯爵',120:'金银岛',174:'道林格雷的画像',768:'呼啸山庄',46:'圣诞颂歌',2600:'战争与和平',1232:'君主论',35:'时间机器',36:'世界大战',45:'绿山墙的安妮',161:'理智与情感',158:'爱玛',105:'劝导',1400:'远大前程',4300:'尤利西斯',996:'堂吉诃德',135:'悲惨世界',1727:'奥德赛',4363:'善恶的彼岸',1998:'查拉图斯特拉如是说',3207:'利维坦',2680:'沉思录',730:'雾都孤儿'
};
const featured = [24264,1342,64317,23962,11,2701,23950,84,1661,7337,1260,1497];
const popular = [52323,23863,23839,25297,23864,24226,25332,27166,51828,25288,25192,25273,23849,24032,7406,7317,24112,23873,98,345,174,768,2554,120,5200,2591,74,1184,46,2600,1232,35,36,45,161,158,105,1400,4300,996,135,1727,4363,1998,3207,2680,730];
const shortTitles = {23950:'三国演义',2701:'Moby Dick',84:'Frankenstein',1260:'Jane Eyre'};
const shortAuthors = {84:'Mary Shelley',64317:'F. Scott Fitzgerald'};
const extra = new Map((window.CURATED_BOOKS||[]).map(x=>[x.id,x]));
const library=window.LibrarySearch;
const online=new Map();
let submitted='';
const rowOf=e=>[e.id,e.title,e.author,e.language,e.subject,''];
const originKey=b=>pg(b)?'pg':extra.get(b[0]).provider||'open';
const pg = b=>typeof b[0]==='number';
const source = b=>pg(b)?'Project Gutenberg':extra.get(b[0]).source;
const title = b => shortTitles[b[0]] || (b[3].includes('zh')?simplify(b[1]):b[1]);
const firstName = b=>b[2].split(';')[0].replace(/\s*\[.*|,\s*(?:active|approximately|circa|ca\.|born|died|fl\.|\??-?\d).*$/i,'').trim();
function author(b){
  if(!pg(b))return b[2];
  if(shortAuthors[b[0]])return shortAuthors[b[0]];
  const name=firstName(b);
  if(b[3].includes('zh') && names[name])return names[name];
  if(!name || name==='Anonymous')return '佚名';
  if(name==='Various')return '多位作者';
  const [last,first] = name.split(', ');
  return first ? first.replace(/\s*\(.+?\)/g,'')+' '+last : last;
}
const fields=['language','category','source','sort'];
const pageSize=24;
const all=new Map();
let books=[],matches=[],view=read('view','grid')==='list'?'list':'grid';
let tab='home',page=1,ready=false,debounce,toastTimer;
const cachedKeys=new Map();
function searchKey(b){
  if(!cachedKeys.has(b[0])){
    const aux=pg(b)?authorKeys[firstName(b)] || '':extra.get(b[0]).keywords;
    const text=[b[1],title(b),aliases[b[0]],author(b),b[2],aux,category(b),b[4],source(b)].map(v=>v?normalize(v):'').join('|');
    cachedKeys.set(b[0],text);
  }
  return cachedKeys.get(b[0]);
}
function initialize(){
  const raw=window.PG_CATALOG?.books||[];
  for(const b of raw) all.set(String(b[0]),b);
  for(const e of extra.values())all.set(e.id,rowOf(e));
  const keys=new Set([...featured.map(String),...extra.keys(),...popular.map(String),...all.keys()]);
  books=Array.from(keys,k=>all.get(k)).filter(Boolean);
  const counts=new Map();
  for(const b of books)for(const c of b[3].split(','))counts.set(c,(counts.get(c)||0)+1);
  const codes=[...new Set(['zh','en',...[...counts.keys()].sort((a,b)=>counts.get(b)-counts.get(a))])];
  for(const c of codes)if(counts.has(c))$('language').add(new Option(languageName(c),c));
  for(const label of new Set([...Object.values(categories),...Array.from(extra.values(),b=>b.subject),'古籍','文献','教材','学术专著']))$('category').add(new Option(label,label));
  for(const k of library.keys)$('source').add(new Option(library.names[k],k));
  $('status').hidden=!!raw.length;
  if(!raw.length)$('status').innerHTML='古登堡书目未能载入，当前仅显示开放教材。<button id="retry">重新载入</button>';
  $('retry')?.addEventListener('click',()=>location.reload());
  $('random').disabled=!books.length;
  $('edition').textContent=raw.length?`古登堡书目更新于 ${window.PG_CATALOG.date}`:'';
  $('credits').innerHTML=`当前收录 <a href="https://www.gutenberg.org/ebooks/offline_catalogs.html" target="_blank" rel="noopener">Project Gutenberg 官方目录</a>中的 ${fmt(raw.length)} 条文本记录，以及 ${extra.size} 条精选教材与技术书。分类按书架和主题归纳，部分中文译名用于辅助检索。`;
  $('intro').dataset.summary='<span class="long-summary">搜索古登堡计划、书格、维基文库等书库的</span><span class="short-summary">跨站检索</span>免费电子书';
  for(const e of read('webShelf',[])){
    if(saved.has(e.id)&&library.valid(e)){extra.set(e.id,e);all.set(e.id,rowOf(e))}
  }
  for(const id of [...saved])if(!all.has(id)&&raw.length)saved.delete(id);
  ready=true;
  restore();
  // Populate lazily so first paint and shelf actions do not wait for the entire index.
  const idle=window.requestIdleCallback || (f=>setTimeout(()=>f({timeRemaining:()=>8}),35));
  let pos=0;
  function warm(deadline){
    const end=Math.min(books.length,pos+1400);
    while(pos<end && deadline.timeRemaining()>2)searchKey(books[pos++]);
    if(pos<books.length)idle(warm);
  }
  idle(warm);
}
function clearWeb(){
  library.cancel();
  submitted='';
  online.clear();
  $('network').hidden=true;
  for(const [id,e] of extra){
    if(e.provider&&!saved.has(id)){extra.delete(id);all.delete(id);cachedKeys.delete(id)}
  }
}
function webStatus(){
  const pending=library.keys.length-online.size;
  const errors=library.keys.filter(key=>online.get(key)===null);
  const returned=[...online.values()].reduce((n,rows)=>n+(rows?.length||0),0);
  $('web-state').textContent=pending?`正在查询 ${pending} 个来源…`:`外站返回 ${returned} 条 · 已合并到下方书目`;
  for(const k of library.keys){
    const group=online.get(k);
    $('n-'+k).textContent=group===null?'未连接':group===undefined?'…':group.length;
  }
  $('network-note').innerHTML=(errors.length?`${errors.map(k=>library.names[k]).join('、')} 暂未连接。<button id="try-again">重试</button> `:'')+'点击上方入口可继续搜索。OpenStax 和 Open Book Publishers 的外链使用必应限定站点检索。LibGen 含未经授权的副本，请核对作品许可。';
  if($('try-again'))$('try-again').onclick=searchWeb;
}
function searchWeb(){
  clearWeb();
  submitted=$('query').value.trim();
  if(!submitted){refresh();return}
  const q=encodeURIComponent(submitted);
  $('network').hidden=false;
  $('network-links').innerHTML=Object.entries(library.names).map(([k,name])=>{
    const url=library.urls[k](q);
    const tag=k==='pg'?'目录':library.keys.includes(k)?'…':'外部';
    return `<a data-site="${k}" href="${esc(url)}" target="_blank" rel="noopener noreferrer" title="${name} · 搜索 ${esc(submitted)}">${name}<small id="n-${k}">${tag}</small>${icon('external')}</a>`;
  }).join('');
  webStatus();
  refresh({push:true});
  if($('network').getBoundingClientRect().top>innerHeight*.56)$('network').scrollIntoView();
  library.run(submitted,(key,entries)=>{
    online.set(key,entries);
    for(const e of entries||[]){
      extra.set(e.id,e);all.set(e.id,rowOf(e));
    }
    webStatus();
    filter();
    renderPage();
  });
}
function filter(){
  const query=$('query').value.trim(), lang=$('language').value, sub=$('category').value, src=$('source').value;
  const pieces=query.split(/\s+/).map(normalize).filter(Boolean);
  const id=query.replace(/^#|^pg\s*/i,'');
  const base=tab==='shelf'?[...saved].reverse().map(k=>all.get(k)).filter(Boolean):books;
  matches=base.filter(b=>{
    if(lang&&!b[3].split(',').includes(lang))return false;
    if(sub&&category(b)!==sub)return false;
    if(src&&originKey(b)!==src)return false;
    if(!pieces.length||String(b[0])===id)return true;
    const key=searchKey(b);
    return pieces.every(p=>key.includes(p));
  });
  const remote=[];
  if(submitted===query&&query&&tab==='home'){
    const groups=library.keys.map(k=>online.get(k)||[]).filter(group=>group.length);
    for(let i=0;i<12;i++)for(const group of groups){
      const e=group[i];if(!e||(lang&&lang!==e.language)||(sub&&e.subject!==sub)||(src&&src!==e.provider))continue;
      remote.push(all.get(e.id));
    }
  }
  const sort=$('sort').value;
  if(sort)matches.push(...remote);
  if(sort==='recent')matches.sort((a,b)=>b[5].localeCompare(a[5]));
  else if(sort==='author'||sort==='name'){
    const by=sort==='author'?author:title;
    const cmp=new Intl.Collator('zh-CN',{numeric:true,sensitivity:'base'});
    matches=matches.map(b=>[by(b),b]).sort((a,b)=>cmp.compare(a[0],b[0])).map(item=>item[1]);
  }else if(pieces.length){
    const needle=pieces.join('');
    const rank=b=>{
      if(String(b[0])===id)return 0;
      const t=normalize(title(b));
      if(t===needle||normalize(author(b))===needle)return 1;
      if(t.startsWith(needle))return 2;
      if(t.includes(needle)||aliases[b[0]]?.includes(needle))return 3;
      return 4;
    };
    const order=matches.map(b=>[rank(b),b]).sort((a,b)=>a[0]-b[0]);
    const exact=order.filter(e=>e[0]<=1).map(e=>e[1]);
    const rest=order.filter(e=>e[0]>1).map(e=>e[1]);
    const local=[...exact,...rest];
    const top=exact.length||!remote.length?2:1;
    matches=[...local.slice(0,top),...remote.slice(0,5),...local.slice(top,8),...remote.slice(5),...local.slice(8)];
  }else{
    matches.push(...remote);
  }
}
const tints=['#f0e8dd','#e2ece6','#e5e9ef','#f3e6db','#e1ebef','#e1eae9','#f0e9d8','#e3e9e1','#f0e5dd','#ebe9df','#eee3e7','#e2e9f0'];
const cloth=['#793f3e','#325d53','#214a66','#974c2d','#4a6472','#39444a','#604959','#344835','#795225','#53685e','#682e3a','#2c4064'];
function tray(b){
  const i=featured.indexOf(b[0]);
  const n=i>=0?i:[...String(b[0])].reduce((a,c)=>(a*31+c.charCodeAt(0))%997,0);
  const k=n%tints.length;
  const style=`--tint:${tints[k]};--cloth:${cloth[k]};--pos:${(i%3)*50}% ${i%6>=3?100:0}%`;
  const label=i<0?`<span class="lettering"><small>${esc(category(b))}</small><span>${esc(title(b))}</span>${icon('ornament')}<b>${esc(author(b))}</b></span>`:'';
  return `<span class="tray" aria-hidden="true" style="${style}"><span class="cover ${i>=0?'art set'+(i<6?'1':'2'):'pattern'+n%3}">${label}</span></span>`;
}
function item(b){
  const id=String(b[0]),marked=saved.has(id),tip=marked?'移出书架':'加入书架';
  const name=esc(title(b)),by=esc(author(b));
  return `<article class="item" data-id="${id}"><button class="book" aria-label="查看《${name}》详情" title="${name} · ${by}">${tray(b)}<span class="info"><strong class="book-title" dir="auto">${name}</strong><span class="byline" dir="auto">${by}</span><span class="row-meta"><span>${esc(langLabel(b))}</span><span>${esc(category(b))}</span><span>${esc(source(b))}</span></span></span></button><button class="save iconbtn" aria-pressed="${marked}" title="${tip}" aria-label="${tip}《${name}》">${icon('bookmark')}</button></article>`;
}
function renderPage(){
  const pages=Math.max(1,Math.ceil(matches.length/pageSize));
  page=Math.max(1,Math.min(page,pages));
  const start=(page-1)*pageSize;
  const noShelf=tab==='shelf'&&!saved.size;
  $('count').textContent=fmt(matches.length)+(submitted?' 条':' 本');
  $('results').innerHTML=matches.slice(start,start+pageSize).map(item).join('')||`<div class="empty">${icon(noShelf?'bookmark':'search')}<h3>${noShelf?'书架还是空的':'没有找到匹配的图书'}</h3><p>${noShelf?'点击封面右上角的书签，把喜欢的书留在这里。':'试试更短的书名、作者名，或清除当前筛选。'}</p><button class="primary" id="again">${noShelf?'去发现图书':'清除筛选'}</button></div>`;
  $('results').querySelectorAll('.item').forEach(el=>{
    if(!submitted&&tab!=='shelf')return;
    const b=all.get(el.dataset.id);
    const badge=document.createElement('span');
    badge.className='origin';
    badge.textContent=source(b);
    if(!pg(b)&&author(b)===source(b))el.querySelector('.byline').hidden=true;
    el.querySelector('.info').append(badge);
  });
  if(submitted&&online.size<library.keys.length&&!matches.length){
    $('results').innerHTML='<div class="empty">正在查询外部书库…</div>';
  }
  $('again')?.addEventListener('click',()=>noShelf?navigate('home'):reset());
  let buttons='';
  if(pages>1){
    const btn=(p,caption,label)=>`<button data-page="${p}" aria-label="${label}" ${p===page?'aria-current="page"':''} ${p<1||p>pages?'disabled':''}>${caption}</button>`;
    buttons=btn(page-1,icon('left'),'上一页');
    let prior=0;
    for(const p of new Set([1,...[page-1,page,page+1].filter(i=>i>0&&i<=pages),pages])){
      if(p-prior>1)buttons+='<span>…</span>';
      buttons+=btn(p,p,`第 ${p} 页`);prior=p;
    }
    buttons+=btn(page+1,icon('right'),'下一页');
  }
  $('pages').innerHTML=buttons;
}
function updateURL(push=false){
  const p=new URLSearchParams();
  if(tab!=='home')p.set('tab',tab);
  if(tab!=='sources'){
    if($('query').value.trim())p.set('q',$('query').value.trim());
    for(const key of fields)if($(key).value)p.set(key,$(key).value);
    if(page>1)p.set('page',page);
  }
  const hash='#'+p.toString();
  if(hash!==(location.hash||'#')){
    try{history[push?'pushState':'replaceState'](null,'',hash)}catch{location.hash=hash}
  }
}
function header(){
  $('shelf-num').hidden=!saved.size;
  $('shelf-num').textContent=saved.size;
  const shelf=tab==='shelf';
  $('intro').innerHTML=shelf?'收藏保存在当前浏览器，仅自己可见。':$('intro').dataset.summary;
  $('hero-heading').innerHTML=shelf?'我的<span class="accent">书架</span>':'发现下一本<span class="accent">好书</span>';
  $('query').placeholder=shelf?'在书架中搜索':'搜索书名、作者或关键词';
  $('submit').textContent=shelf?'搜索':'跨站搜索';
  $('hot').hidden=shelf;
  $('banner').hidden=$('catalog').hidden=tab==='sources';
  $('sources').hidden=tab!=='sources';
  document.querySelectorAll('nav [data-tab]').forEach(a=>{
    if(a.dataset.tab===tab)a.setAttribute('aria-current','page');
    else a.removeAttribute('aria-current');
  });
}
function refresh({push=false,preserve=false}={}){
  if(!ready)return;
  clearTimeout(debounce);
  if(!preserve)page=1;
  header();
  if(submitted&&(tab!=='home'||$('query').value.trim()!==submitted))clearWeb();
  for(const opt of $('source').options){
    opt.hidden=tab==='home'&&!submitted&&library.keys.includes(opt.value);
    if(opt.hidden&&opt.selected)$('source').value='';
  }
  if(tab!=='sources'){
    const q=$('query').value.trim();
    const chosen=[];
    for(const field of fields){
      const select=$(field);
      const label=select.selectedOptions[0].text;
      $(field+'-value').textContent=label;
      select.parentElement.classList.toggle('active',!!select.value);
      if(field!=='sort'&&select.value)chosen.push(label);
    }
    $('filter-note').hidden=!q&&!chosen.length;
    $('filter-text').textContent=[...(q?[`“${q}”`]:[]),...chosen].join(' · ');
    $('result-title').textContent=q?(submitted?'检索结果':'站内匹配'):tab==='shelf'?'已收藏':chosen.length?'筛选结果':'书库浏览';
    inputState();
    filter();renderPage();
  }
  updateURL(push);
}
function restore(){
  if(!ready)return;
  const p=new URLSearchParams(location.hash.slice(1));
  tab=['shelf','sources'].includes(p.get('tab'))?p.get('tab'):'home';
  page=Math.max(1,parseInt(p.get('page'),10)||1);
  $('query').value=(p.get('q')||'').slice(0,120);
  for(const k of fields){
    $(k).value=p.get(k)||'';
    if($(k).selectedIndex<0)$(k).selectedIndex=0;
  }
  refresh({preserve:true});
}
function reset(){
  clearWeb();
  $('query').value='';
  for(const k of fields)$(k).value='';
  refresh({push:true});
}
function navigate(target){
  tab=target;reset();window.scrollTo(0,0);
}
function setView(type){
  view=type;
  $('results').className=view;
  for(const v of ['grid','list'])$(v).setAttribute('aria-pressed',String(view===v));
  write('view',view);
}
function applyTheme(){
  const dark=document.documentElement.dataset.theme==='dark';
  $('theme').innerHTML=icon(dark?'sun':'moon');
  $('theme').title=dark?'切换为浅色模式':'切换为深色模式';
  $('theme').setAttribute('aria-label',$('theme').title);
}
function inputState(){
  $('clear-query').hidden=!$('query').value;
  $('shortcut').hidden=!$('clear-query').hidden;
}
function reveal(){
  const box=$('catalog').getBoundingClientRect();
  if(box.top>window.innerHeight*.48||box.top<0)$('catalog').scrollIntoView({block:'start'});
}
function showToast(message){
  clearTimeout(toastTimer);
  $('toast').textContent=message;$('toast').hidden=false;
  toastTimer=setTimeout(()=>$('toast').hidden=true,2000);
}
function toggle(id){
  if(saved.has(id))saved.delete(id);else saved.add(id);
  const ok=write('shelf',[...saved])&&write('webShelf',[...saved].map(k=>extra.get(k)).filter(e=>e?.provider));
  if(tab==='shelf')refresh({preserve:true});
  else {header();renderPage()}
  if($('details').open){
    detail(id);
    $('detail-save').focus({preventScroll:true});
    if(!ok)$('detail-alert').textContent='当前浏览器关闭后，收藏可能丢失。';
  }else{
    const msg=saved.has(id)?'已加入我的书架':'已移出我的书架';
    showToast(msg+(ok?'':'（仅本次访问有效）'));
  }
}
function detail(id){
  const b=all.get(id);
  if(!b)return;
  const personal=extra.get(id),marked=saved.has(id);
  const url=pg(b)?`https://www.gutenberg.org/ebooks/${id}`:personal.url;
  const info=pg(b)?`古登堡编号 #${id} · ${b[5]} 上架`:personal.formats.join(' · ');
  const original=b[1]!==title(b)?`<p>原书名　${esc(b[1])}</p>`:'';
  const alt=aliases[id]&&b[3]==='en'?`<p>${esc(aliases[id].split(' ')[0])}</p>`:'';
  $('detail-body').innerHTML=`${tray(b)}<div>
    <h2 id="detail-title" dir="auto">${esc(title(b))}</h2>${alt}
    <p>${esc(author(b))}</p>
    <div class="tags"><span>${esc(langLabel(b))}</span><span>${esc(category(b))}</span></div>
    ${original}
    <p>来源　${esc(source(b))}</p><p>${esc(info)}</p>
    <p id="detail-alert">${pg(b)?'前往古登堡计划的书籍页，选择在线阅读或下载可用格式。':'请在原网站查看可用版本及使用许可。'}</p>
    <div class="detail-actions">
      <a class="primary" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${pg(b)?'阅读与下载':/\.pdf$/i.test(url)?'打开 PDF':'前往原站'}${icon('external')}</a>
      <button id="detail-save" class="${marked?'saved':''}" aria-pressed="${marked}">${icon('bookmark')}${marked?'移出书架':'加入书架'}</button>
    </div></div>`;
  $('detail-save').onclick=()=>toggle(id);
  if(!$('details').open)$('details').showModal();
}
const sources=[
  ['Project Gutenberg','中外经典和历史文献，可按书查看 EPUB、纯文本等版本。','https://www.gutenberg.org/'],
  ['古登堡中文书库','含中国古典小说、诗文和近代作品，可按作者浏览。','https://www.gutenberg.org/browse/languages/zh'],
  ['Standard Ebooks','经志愿者校对和排版的英文经典，支持多种阅读器。','https://standardebooks.org/'],
  ['书格','中国古籍、版画与典藏影印本，可浏览高清页面。','https://www.shuge.org/'],
  ['中文维基文库','可按朝代、作者与类型查找古籍、文学和历史文献。','https://zh.wikisource.org/'],
  ['OpenStax','免费的大学教材，涵盖数学、物理、生物和经济学等学科。','https://openstax.org/subjects'],
  ['Open Book Publishers','开放获取的学术专著，可在出版社网站阅读和下载。','https://www.openbookpublishers.com/'],
  ['OAPEN Library','学术开放书库，可按书名、作者和主题在原站搜索。','https://library.oapen.org/'],
  ['LibGen · 外部检索','仅在点击时前往外部网站，访问可能受限。部分书籍未经授权，请核对使用许可。','https://libgen.la/'],
  ['Hello 算法','按编程语言下载 PDF 或 EPUB。','https://github.com/krahets/hello-algo/releases'],
  ['动手学深度学习','在线教材、PDF 和配套代码。','https://zh.d2l.ai/'],
  ['古登堡批量书目与文本','官方提供的 CSV 目录和纯文本压缩包，适合离线研究。','https://www.gutenberg.org/ebooks/offline_catalogs.html'],
  ['哈佛大学公版书语料库','约百万册数字化图书。须申请，仅限非营利、教育和研究用途。','https://library.harvard.edu/services-tools/harvard-library-public-domain-corpus']
];
$('links').innerHTML=sources.map(([n,d,url])=>`<a href="${url}" target="_blank" rel="noopener noreferrer"><h3>${n}${icon('external')}</h3><p>${d}</p></a>`).join('');
$('theme').onclick=()=>{
  const theme=document.documentElement.dataset.theme==='dark'?'light':'dark';
  document.documentElement.dataset.theme=theme;
  try{localStorage.setItem('eBookisle.theme',theme)}catch{}
  applyTheme();
};
for(const v of ['grid','list'])$(v).onclick=()=>setView(v);
setView(view);applyTheme();
for(const a of document.querySelectorAll('[data-tab]'))a.onclick=event=>{
  if(!ready||event.ctrlKey||event.metaKey)return;
  event.preventDefault();navigate(a.dataset.tab);
};
for(const key of fields)$(key).onchange=()=>refresh({push:true});
$('query').oninput=event=>{
  inputState();clearTimeout(debounce);
  if(!event.isComposing)debounce=setTimeout(()=>refresh(),220);
};
$('search-form').onsubmit=event=>{
  event.preventDefault();
  if(!ready){window.addEventListener('DOMContentLoaded',()=>{if($('query').value)searchWeb()},{once:true});location.hash='q='+encodeURIComponent($('query').value);return}
  if(tab==='home'&&$('query').value.trim())searchWeb();
  else {refresh({push:true});reveal()}
};
$('clear-query').onclick=()=>{$('query').value='';refresh();$('query').focus()};
$('reset').onclick=reset;
$('hot').onclick=event=>{
  if(event.target.tagName!=='BUTTON')return;
  for(const k of fields)$(k).value='';
  $('query').value=event.target.textContent;
  $('search-form').requestSubmit();
};
$('results').addEventListener('click',event=>{
  const el=event.target.closest('.item');if(!el)return;
  if(event.target.closest('.save'))toggle(el.dataset.id);
  else detail(el.dataset.id);
});
$('pages').onclick=event=>{
  const button=event.target.closest('[data-page]');
  if(!button||button.disabled)return;
  page=Number(button.dataset.page);
  renderPage();updateURL(true);$('catalog').scrollIntoView();
};
$('random').onclick=()=>{
  const pool=matches.length&&tab!=='sources'?matches:books;
  detail(String(pool[Math.floor(Math.random()*pool.length)][0]));
};
$('close').onclick=()=>$('details').close();
$('details').onclick=e=>{
  if(e.target!==$('details'))return;
  const r=e.target.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)$('details').close();
};
document.addEventListener('keydown',event=>{
  if(event.key==='/'&&!event.ctrlKey&&!event.altKey&&!event.metaKey&&tab!=='sources'&&!$('details').open&&!event.target.matches('input,select,textarea')){
    event.preventDefault();$('query').focus();
  }
});
window.addEventListener('popstate',()=>{if($('details').open)$('details').close();restore()});
window.addEventListener('DOMContentLoaded',initialize,{once:true});
