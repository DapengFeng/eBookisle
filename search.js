'use strict';
const BookMatch=(()=>{
  function unwrap(text){
    return text.normalize('NFKC').trim().replace(/\s+/g,' ')
      .replace(/^(?:"(.+)"|“(.+)”|《(.+)》)$/,'$1$2$3').trim();
  }
  // Normalize typography only. Keep words, accents, symbols, subtitles and edition numbers.
  function normalize(text){
    return unwrap(text).toLowerCase().replace(/[’ʼ]/g,"'").replace(/[“”]/g,'"')
      .replace(/[‐‑‒–—]/g,'-').replace(/(\p{Script=Han}) +(?=\p{Script=Han})/gu,'$1');
  }
  function create(input){
    const term=unwrap(input);
    const target=normalize(term);
    const same=value=>!!target&&normalize(value)===target;
    const titleMatches=item=>same(item.title)||!!item.variants?.some(same);
    const matches=item=>titleMatches(item)||!!item.authors?.some(same);
    return {term,titleMatches,matches};
  }
  function group(items){
    const books=new Map();
    for(const item of items){
      const key=JSON.stringify([normalize(item.title),...item.authors.map(normalize)]);
      if(!books.has(key))books.set(key,{title:item.title,author:item.authors.join(', '),links:[]});
      books.get(key).links.push({key:item.key,url:item.url,...(item.pdf?{pdf:item.pdf,title:item.title}:{})});
    }
    return [...books.values()];
  }
  return {create,group};
})();
if(typeof module!=='undefined')module.exports=BookMatch;
