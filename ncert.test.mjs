import {books,practice} from './public/ncert.js'
import test from 'node:test'
import assert from 'node:assert/strict'
test('NCERT practice preserves the answer through option shuffling',()=>{
  for(const chapter of Object.values(books).flat()){
    const deck=practice(chapter)
    assert.equal(deck.length,4)
    deck.forEach(({options,answer,explanation},i)=>{
      assert.equal(new Set(options).size,4)
      assert.equal(options[answer],chapter[3][i][1])
      assert.ok(explanation)
    })
  }
})
import {catalog} from './public/catalog.js'
test('NCERT catalogue covers 30 volumes and 285 unique chapters',()=>{
  assert.equal(catalog.length,30)
  const chapters=catalog.flatMap(b=>b.chapters)
  assert.equal(chapters.length,285)
  const ids=new Set(chapters.map(c=>c.id))
  assert.equal(ids.size,285)
  for(const c of chapters)assert.ok(c.title.trim() && /^[a-z]{4}[12]\d\d$/.test(c.id))
  for(const [id] of Object.values(books).flat())assert.ok(ids.has(id))
  assert.equal(catalog.find(b=>b.id==='iemh2').chapters[0].number,9)
})
