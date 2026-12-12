'use strict';
// Public searches run only on an explicit form submission. No cookies or private proxy.
window.LibrarySearch=(()=>{
  const urls={
    pg:q=>'https://www.gutenberg.org/ebooks/search/?query='+q,
    shuge:q=>'https://www.shuge.org/?s='+q,
    wiki:q=>'https://zh.wikisource.org/w/index.php?title=Special:Search&fulltext=1&search='+q,
    standard:q=>'https://standardebooks.org/ebooks?query='+q,
    stax:q=>'https://www.bing.com/search?q=site%3Aopenstax.org%2Fdetails%2Fbooks%2F%20'+q,
    obp:q=>'https://www.bing.com/search?q=site%3Aopenbookpublishers.com%2Fbooks%2F%20'+q,
    oapen:q=>'https://library.oapen.org/discover?query='+q,
    libgen:q=>'https://libgen.la/index.php?req='+q
  };
  const names={pg:'古登堡计划',shuge:'书格',wiki:'中文维基文库',standard:'Standard Ebooks',stax:'OpenStax',obp:'Open Book Publishers',oapen:'OAPEN',libgen:'LibGen'};
  const domains={shuge:'www.shuge.org',wiki:'zh.wikisource.org',standard:'standardebooks.org',stax:'openstax.org',obp:'doi.org'};
  const clean=s=>String(s||'').replace(/\s+/g,' ').trim().slice(0,450);
  function valid(e){
    try{
      const u=new URL(e.url);
      return e.title && u.protocol==='https:' && Object.hasOwn(domains,e.provider) && u.hostname===domains[e.provider] && /^web-[a-z]+-[a-z0-9]+$/.test(e.id);
    }catch{return false}
  }
  function row(provider,path,title,author,language,subject,formats){
    const url=new URL(path,'https://'+domains[provider]).href;
    let hash=2166136261;
    for(const ch of url)hash=Math.imul(hash^ch.charCodeAt(0),16777619);
    return {provider,id:'web-'+provider+'-'+(hash>>>0).toString(36),url,title:clean(title),author:clean(author)||names[provider],source:names[provider],language,subject,formats,keywords:''};
  }
  async function get(url,signal,html=false){
    const r=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',signal});
    if(!r.ok)throw new Error('HTTP '+r.status);
    if(!html)return r.json();
    // Extract text and validated URLs from an inert template. Never mount third-party markup.
    const node=document.createElement('template');
    node.innerHTML=await r.text();
    return node.content;
  }
  const providers={
    async wiki(q,s){
      const api='https://zh.wikisource.org/w/api.php?action=query&list=search&srnamespace=0&srprop=&srlimit=12&format=json&origin=*&srsearch=';
      const body=await get(api+q,s);
      const norm=t=>t.toLowerCase().normalize('NFKC').replace(/[\u3400-\u9fff]/g,c=>window.PG_ZH?.[c]||c).replace(/\s+/g,'');
      const term=norm(decodeURIComponent(q));
      return body.query.search.filter(x=>norm(x.title).includes(term)).sort((a,b)=>a.title.length-b.title.length).map(x=>row('wiki','/wiki/'+encodeURIComponent(x.title.replaceAll(' ','_')),x.title,'','zh','文献',['在线阅读','导出格式以原页为准']));
    },
    async stax(q,s){
      const api='https://openstax.org/apps/cms/api/v2/pages/?type=books.Book&limit=12&search=';
      const body=await get(api+q,s);
      return body.items.map(x=>row('stax',x.meta.html_url,x.title,'',x.meta.locale?.split('-')[0]||'en','教材',['在线阅读','PDF']));
    },
    async shuge(q,s){
      const doc=await get(urls.shuge(q),s,true);
      const links=[...doc.querySelectorAll('.portfolio-grid-title a[href],h2.entry-title a[href],a.grid-image[title]')];
      if(!links.length&&!doc.querySelector('body.search-no-results, .search-no-results, .template-search, .main-title'))throw new Error('Unrecognized page');
      return links.filter(a=>a.getAttribute('href').includes('/view/')).map(a=>row('shuge',a.getAttribute('href'),a.textContent.trim()||a.title,'','zh','古籍',['古籍影印','PDF']));
    },
    async standard(q,s){
      const doc=await get(urls.standard(q),s,true);
      if(!doc.querySelector('main'))throw new Error('Unrecognized page');
      return [...doc.querySelectorAll('li[typeof="schema:Book"][about]')].map(li=>row('standard',li.getAttribute('about'),li.querySelector('p:not(.author) [property="schema:name"]')?.textContent,li.querySelector('p.author')?.textContent,'en','文学',['在线阅读','EPUB']));
    },
    async obp(q,s){
      const api='https://api.crossref.org/works?filter=prefix:10.11647,type:monograph,type:edited-book&rows=12&select=title,publisher,author,editor,DOI&query.bibliographic=';
      const body=await get(api+q,s);
      return body.message.items.filter(x=>/^10\.11647\/obp\./i.test(x.DOI)&&/open book publishers/i.test(x.publisher)).map(x=>{
        const authors=(x.author||x.editor||[]).slice(0,3).map(a=>[a.given,a.family].filter(Boolean).join(' ')).join(', ');
        return row('obp','/'+x.DOI,x.title?.[0]?.replace(/<[^>]*>/g,''),authors,/^[a-z]{2}$/.test(x.language)?x.language:'und','学术专著',['开放获取','Crossref 书目']);
      });
    }
  };
  let controller;
  const memo=new Map();
  function cancel(){controller?.abort()}
  function run(query,notify){
    cancel();
    controller=new AbortController();
    const parent=controller.signal;
    const q=encodeURIComponent(query);
    for(const [key,fetchEntries] of Object.entries(providers)){
      const cacheKey=key+':'+q;
      if(memo.has(cacheKey)){notify(key,memo.get(cacheKey));continue}
      const work=new AbortController();
      const abort=()=>work.abort();
      parent.addEventListener('abort',abort,{once:true});
      const timer=setTimeout(abort,12000);
      fetchEntries(q,work.signal).then(items=>{
        if(parent.aborted)return;
        const rows=[...new Map(items.filter(valid).map(e=>[e.id,e])).values()].slice(0,12);
        if(memo.size>100)memo.delete(memo.keys().next().value);
        memo.set(cacheKey,rows);notify(key,rows);
      }).catch(()=>{if(!parent.aborted)notify(key,null)}).finally(()=>{
        clearTimeout(timer);parent.removeEventListener('abort',abort);
      });
    }
  }
  return {names,urls,valid,run,cancel,keys:Object.keys(providers)};
})();
