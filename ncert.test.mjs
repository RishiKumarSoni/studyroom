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
