'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {create,group}=require('../search.js');

test('only the full title matches, even when all words occur',()=>{
  const q=create('The Essentials of Coastal Navigation');
  for(const title of ['Coastal Navigation','Notes on The Essentials of Coastal Navigation',
      'The Essentials of Coastal Navigation: A Guide','The Coastal Essentials of Navigation']){
    assert.equal(q.matches({title}),false);
  }
  assert.ok(q.matches({title:'THE ESSENTIALS OF COASTAL NAVIGATION'}));
});

test('typesetting, quote wrappers and script variants do not hide exact hits',()=>{
  const query=create('“CAFÉ   Society”');
  assert.equal(query.term,'CAFÉ Society');
  assert.ok(query.matches({title:'Café Society'}));
  assert.ok(create('《红楼梦》').matches({title:'紅樓夢',variants:['红楼梦']}));
  assert.equal(create('红楼梦').matches({title:'紅樓夢/第一回',variants:['红楼梦/第一回']}),false);
});

test('symbols, accents and edition numbers are significant',()=>{
  for(const [q,title] of [['Art','Artificial Light'],['C','C++'],['C#','C++'],['AI','Train'],['12','120'],['Cafe','Café'],['Calculus','Calculus 2']]){
    assert.equal(create(q).matches({title}),false);
  }
  assert.ok(create('Ｃ＋＋').matches({title:'C++'}));
});

test('only a single complete author field or a complete title can match',()=>{
  const book={title:'Winter Moon',authors:['Kai Zhao','Iris Marín']};
  assert.ok(create('iris marín').matches(book));
  for(const q of ['Iris','Winter Iris','Kai Marín','Zhao Iris','Winter']){
    assert.equal(create(q).matches(book),false);
  }
  assert.equal(create('Kai Zhao').titleMatches(book),false);
});

test('group editions across providers without merging different authors',()=>{
  const item={title:'Winter Moon',authors:['Sam Dale'],key:'pg',url:'https://example.org/1'};
  const books=group([item,{...item,key:'standard',url:'https://example.org/2'},{...item,authors:['J. Dale']}]);
  assert.equal(books.length,2);
  assert.equal(books[0].links.length,2);
});
