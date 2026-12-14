'use strict';
// Shared by the static page and the optional browser extension.
const ZLibrary=(()=>{
  const origin='https://z-library.sk';
  const clean=value=>typeof value==='string'?value.trim().replace(/\s+/g,' ').slice(0,500):'';
  function searchUrl(term){
    const text=clean(term);
    if(!text||/^\.+$/.test(text))return origin+'/s/';
    return origin+'/s/'+encodeURIComponent(text);
  }
  function link(raw,kind){
    if(typeof raw!=='string'||!raw.trim()||/[\\\x00-\x1f]/.test(raw))return '';
    try{
      const u=new URL(raw,origin);
      if(u.origin!==origin||u.username||u.password||/%2f|%5c/i.test(u.pathname))return '';
      if(kind==='book'?!/^\/book\/\d+(?:\/|$)/i.test(u.pathname):
        !/^\/(?:dl|download)\/[a-z\d_-]+(?:\/|$)/i.test(u.pathname)&&!/^\/(?!book\/|login\/).+\.pdf$/i.test(u.pathname))return '';
      return u.href;
    }catch{return ''}
  }
  function record(data){
    if(!data)return null;
    const title=clean(data.title);
    const format=clean(data.format).toLowerCase();
    const url=link(data.url,'book');
    const direct=link(data.download,'pdf');
    // A format label on its own is not a download URL.
    const pdf=direct&&(format==='pdf'||(!format&&new URL(direct).pathname.toLowerCase().endsWith('.pdf')))?direct:'';
    if(!title||(!url&&!pdf))return null;
    const authors=Array.isArray(data.authors)?data.authors.map(clean).filter(Boolean):[];
    return {key:'zlib',title,authors,url:url||pdf,...(pdf?{pdf}:{})};
  }
  function parse(root){
    const cards=[...root.querySelectorAll('z-bookcard')];
    if(!cards.length&&!root.querySelector('#searchResultBox, .searchResultBox, .no-books-found'))return null;
    return cards.map(card=>{
      const attr=k=>card.getAttribute(k);
      const title=card.querySelector('[slot="title"]')?.textContent||attr('title');
      const by=[...card.querySelectorAll('[slot="author"], [slot="authors"]')];
      const authors=by.flatMap(node=>{
        const names=[...node.querySelectorAll('a')];
        return names.length?names.map(a=>a.textContent):[node.textContent];
      });
      const href=card.querySelector('a[href^="/book/"]')?.getAttribute('href');
      const download=card.querySelector('a[href^="/dl/"],a[href^="/download/"],a[href$=".pdf" i]')?.getAttribute('href');
      return record({title,authors:authors.length?authors:[attr('author')],url:attr('href')||href,
        format:attr('extension')||attr('format'),download:attr('download')||download});
    }).filter(Boolean);
  }
  function fileName(title){
    let base=clean(title).normalize('NFC').replace(/[<>:"/\\|?*\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/g,' ')
      .replace(/\s+/g,' ').trim().replace(/[. ]+$/,'').replace(/(?:\.pdf)+$/i,'').trim();
    if(/^(?:con|prn|aux|nul|com[1-9¹²³]|lpt[1-9¹²³])(?:\.|$)/i.test(base))base='_'+base;
    let name='',bytes=0;
    const encoder=new TextEncoder();
    for(const ch of base){
      bytes+=encoder.encode(ch).length;
      if(bytes>220)break;
      name+=ch;
    }
    return (name.replace(/[. ]+$/,'')||'电子书')+'.pdf';
  }
  async function save(item){
    const url=link(item.pdf,'pdf');
    if(!url)throw new Error('Missing PDF link');
    const response=await fetch(url,{credentials:'same-origin',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(120000)});
    if(!response.ok||response.status===206||/text\/html|application\/json/i.test(response.headers.get('content-type')||'')){
      throw new Error('PDF unavailable');
    }
    const file=await response.blob();
    if(await file.slice(0,5).text()!=='%PDF-')throw new Error('Not a PDF');
    const a=document.createElement('a');
    a.href=URL.createObjectURL(file.slice(0,file.size,'application/pdf'));
    a.download=fileName(item.title);
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(()=>URL.revokeObjectURL(a.href),60000);
  }
  return {searchUrl,record,parse,fileName,save};
})();
if(typeof module!=='undefined')module.exports=ZLibrary;
