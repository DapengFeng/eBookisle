'use strict';
// Each search lives only in the current page. No third-party requests on page load.
window.LibrarySearch=(()=>{
  const sites={
    pg:{name:'古登堡计划',domain:'www.gutenberg.org',link:q=>'https://www.gutenberg.org/ebooks/search/?query='+q},
    shuge:{name:'书格',domain:'www.shuge.org',link:q=>'https://www.shuge.org/?s='+q},
    wiki:{name:'中文维基文库',domain:'zh.wikisource.org',link:q=>'https://zh.wikisource.org/w/index.php?title=Special:Search&fulltext=1&search='+q},
    libgen:{name:'LibGen',domain:'libgen.vc',link:q=>'https://libgen.vc/index.php?req='+q+'&curtab=e'},
    pdfdrive:{name:'PDF Drive',domain:'pdfdrive.com',placeholder:'输入书名或书名关键词'},
    standard:{name:'Standard Ebooks',domain:'standardebooks.org',link:q=>'https://standardebooks.org/ebooks?query='+q},
    stax:{name:'OpenStax',domain:'openstax.org'},
    obp:{name:'Open Book Publishers',domain:'openbookpublishers.com'},
    oapen:{name:'OAPEN',domain:'library.oapen.org',link:q=>'https://library.oapen.org/discover?query='+q}
  };
  const clean=v=>String(v||'').replace(/\s+/g,' ').trim().slice(0,500);
  function entry(key,path,title,author){
    const domain=key==='obp'?'doi.org':sites[key].domain;
    if(!path||!title)return null;
    const url=new URL(path,'https://'+domain);
    if(url.protocol!=='https:'||url.hostname!==domain||url.username||url.password)return null;
    return {key,url:url.href,title:clean(title),author:clean(author)};
  }
  async function get(url,signal,type='json'){
    const r=await fetch(url,{signal,credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store'});
    if(!r.ok)throw new Error('HTTP '+r.status);
    if(type==='json')return r.json();
    const text=await r.text();
    if(type==='xml')return new DOMParser().parseFromString(text,'application/xml');
    // Use an inert template to extract titles and validated links. Never attach remote HTML.
    const node=document.createElement('template');
    node.innerHTML=text;
    return node.content;
  }
  const providers={
    async pdfdrive(q,s){
      const api='https://pdfdrive.com/wp-json/wp/v2/pages?search_columns%5B%5D=post_title&_fields=title,link&per_page=50&search=';
      const pages=await get(api+q,s);
      const title=document.createElement('template');
      // Only book pages, excluding author, locale and download links from the page index.
      return pages.map(page=>{
        if(!/^https:\/\/pdfdrive\.com\/[^/?#]+-e\d+(?:\.html)?\/?$/.test(page?.link)||!page.title?.rendered)return null;
        title.innerHTML=page.title.rendered;
        return entry('pdfdrive',page.link,title.content.textContent);
      });
    },
    async pg(q,s){
      const feed=await get('https://www.gutenberg.org/ebooks/search.opds/?query='+q,s,'xml');
      if(!feed.querySelector('feed'))throw new Error('Invalid OPDS');
      return [...feed.querySelectorAll('entry')].map(e=>{
        const match=e.querySelector('id')?.textContent.trim().match(/\/ebooks\/(\d+)\.opds$/);
        return match?entry('pg','/ebooks/'+match[1],e.querySelector('title')?.textContent,e.querySelector('content')?.textContent):null;
      });
    },
    async wiki(q,s){
      const api='https://zh.wikisource.org/w/api.php?action=query&list=search&srnamespace=0&srprop=&srlimit=20&format=json&origin=*&srsearch=';
      const data=await get(api+q,s);
      return data.query.search.filter(x=>!/判决书|判決書|裁定书|裁定書/.test(x.title)||/判决书|判決書|裁定书|裁定書/.test(decodeURIComponent(q)))
        .sort((a,b)=>a.title.length-b.title.length)
        .map(x=>entry('wiki','/wiki/'+encodeURIComponent(x.title.replaceAll(' ','_')),x.title));
    },
    async stax(q,s){
      const data=await get('https://openstax.org/apps/cms/api/v2/pages/?type=books.Book&limit=20&search='+q,s);
      return data.items.map(x=>entry('stax',x.meta.html_url,x.title));
    },
    async shuge(q,s){
      const doc=await get(sites.shuge.link(q),s,'html');
      const links=[...doc.querySelectorAll('.portfolio-grid-title a[href],h2.entry-title a[href],a.grid-image[title]')];
      if(!links.length&&!doc.querySelector('.search-no-results,.template-search,.main-title'))throw new Error('Unrecognized page');
      return links.filter(a=>a.getAttribute('href').includes('/view/')).map(a=>entry('shuge',a.getAttribute('href'),a.textContent.trim()||a.title));
    },
    async standard(q,s){
      const doc=await get(sites.standard.link(q),s,'html');
      if(!doc.querySelector('main'))throw new Error('Unrecognized page');
      return [...doc.querySelectorAll('li[typeof="schema:Book"][about]')].map(li=>entry('standard',li.getAttribute('about'),li.querySelector('p:not(.author) [property="schema:name"]')?.textContent,li.querySelector('p.author')?.textContent));
    },
    async oapen(q,s){
      // OpenAlex also lists other editions. Return only canonical OAPEN handles.
      const api='https://api.openalex.org/works?filter=locations.source.id:S4306402535,type:book&select=title,authorships,locations&per_page=40&search=';
      const data=await get(api+q,s);
      return data.results.map(work=>{
        for(const location of work.locations||[]){
          const m=location.landing_page_url?.match(/^https?:\/\/library\.oapen\.org\/handle\/(20\.500\.12657\/\d+)\/?$/i);
          if(!m)continue;
          const by=(work.authorships||[]).slice(0,3).map(a=>a.author?.display_name).filter(Boolean).join(', ');
          return entry('oapen','/handle/'+m[1],work.title,by);
        }
        return null;
      });
    },
    async obp(q,s){
      const api='https://api.crossref.org/works?filter=prefix:10.11647,type:monograph,type:edited-book&rows=20&select=title,publisher,author,editor,DOI&query.bibliographic=';
      const data=await get(api+q,s);
      return data.message.items.filter(x=>/^10\.11647\/obp\./i.test(x.DOI)&&/open book publishers/i.test(x.publisher)).map(x=>{
        const authors=(x.author||x.editor||[]).slice(0,3).map(a=>[a.given,a.family].filter(Boolean).join(' ')).join(', ');
        return entry('obp','/'+x.DOI,x.title?.[0]?.replace(/<[^>]*>/g,''),authors);
      });
    }
  };
  let pending=[];
  function cancel(){
    for(const c of pending)c.abort();
    pending=[];
  }
  function run(term,keys,notify){
    cancel();
    const batch=pending;
    for(const key of keys){
      const work=new AbortController();
      batch.push(work);
      const timer=setTimeout(()=>work.abort(),14000);
      providers[key](encodeURIComponent(term),work.signal).then(items=>{
        const good=items.filter(e=>e?.title);
        return [...new Map(good.map(e=>[e.url,e])).values()];
      }).catch(()=>null).then(rows=>{
        clearTimeout(timer);
        if(batch===pending)notify(key,rows);
      });
    }
  }
  return {sites,keys:Object.keys(providers),run,cancel};
})();
