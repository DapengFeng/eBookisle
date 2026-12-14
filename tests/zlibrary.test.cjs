'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {searchUrl,fileName,record}=require('../extension/zlibrary.js');

const book={title:'纸星图',authors:['示例作者'],url:'/book/12/name',format:'PDF'};

test('the complete search term stays in one encoded path segment',()=>{
  const term='纸星图 C++ & A/B #1?';
  const url=new URL(searchUrl(term));
  assert.equal(url.origin,'https://z-library.sk');
  assert.equal(url.pathname,'/s/'+encodeURIComponent(term));
  assert.equal(url.hash,'');
});

test('PDF names preserve book titles and add the extension only once',()=>{
  assert.equal(fileName('纸星图 Paper Stars'),'纸星图 Paper Stars.pdf');
  assert.match(fileName('Paper Stars.PDF'),/^Paper Stars\.pdf$/i);
});

test('PDF names are valid Windows filenames even for unusual titles',()=>{
  const name=fileName('纸星图: <A>|"B"/C\\D?*\x00\x1f');
  assert.ok(name.includes('纸星图'));
  assert.doesNotMatch(name,/[<>:"/\\|?*\x00-\x1f]/);
  for(const title of ['CON','nul.pdf','COM1','LPT9','***','纸星图'.repeat(150)]){
    const saved=fileName(title);
    assert.match(saved,/^.+\.pdf$/i);
    assert.doesNotMatch(saved,/^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i);
    assert.ok(saved.length<=255);
  }
});

test('a PDF record keeps its book page and explicit download link separate',()=>{
  const result=record({...book,download:'/dl/12/abc'});
  assert.equal(result.key,'zlib');
  assert.equal(result.title,book.title);
  assert.deepEqual(result.authors,book.authors);
  assert.equal(result.url,'https://z-library.sk/book/12/name');
  assert.equal(result.pdf,'https://z-library.sk/dl/12/abc');
});

test('a format label, a different edition format or a login URL cannot become a PDF link',()=>{
  assert.ok(!record(book)?.pdf);
  assert.ok(!record({...book,format:'EPUB',download:'/dl/12/abc'})?.pdf);
  for(const download of ['/login','/book/12/name','/other/12/abc','http://z-library.sk/dl/12/abc',
    'https://example.org/dl/12/abc','//example.org/dl/12/abc']){
    assert.ok(!record({...book,download})?.pdf,download);
  }
});

test('a title by itself is not a usable result',()=>{
  assert.equal(record({title:book.title}),null);
});

test('merging editions keeps the link only on the matching PDF edition',()=>{
  const {group}=require('../search.js');
  const pdf=record({...book,download:'/dl/12/abc'});
  const other=record({...book,url:'/book/13/another',format:'epub'});
  const [merged]=group([pdf,other]);
  assert.equal(merged.links[0].pdf,pdf.pdf);
  assert.equal(merged.links[0].title,book.title);
  assert.equal(merged.links[1].pdf,undefined);
});
