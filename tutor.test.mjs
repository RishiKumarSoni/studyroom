import test from 'node:test'
import assert from 'node:assert/strict'
import {tutorPrompt,parseLesson} from './public/tutor.js'
import {freeLesson} from './tutor.mjs'
const data={topic:'Geometry',lesson:'A triangle has three sides.',questions:[{question:'How many sides does a triangle have?',options:['1','2','3','4'],answer:2,explanation:'Three, see page 2.'}]}
const reply=JSON.stringify(data)
test('tutoring uses selected pages and rejects invalid answers',()=>{
  assert.match(tutorPrompt('Explain',[[2,'Triangles']],5),/PDF page 2/)
  assert.throws(()=>tutorPrompt('Explain',[[1,' ']],5))
  assert.throws(()=>parseLesson(reply.replace('"answer":2','"answer":7')))
  assert.throws(()=>parseLesson(reply.replace('"1"','"2"')))
  assert.equal(parseLesson(reply)[0].lesson,data.lesson)
})
test('FreeAI service requires a separate code and keeps the token server-side',async()=>{
  const config={FREEAI_API_KEY:'test-token',TUTOR_KEY:'study'}
  await assert.rejects(freeLesson({prompt:'hello'},config),/access code/)
  const result=await freeLesson({prompt:'hello',key:'study'},config,async(url,request)=>{
    assert.equal(url,'https://www.freeai.com/api/v1/chat/completions')
    assert.equal(request.headers.Authorization,'Bearer test-token')
    assert.equal(JSON.parse(request.body).messages[0].content,'hello')
    return {ok:true,json:async()=>({choices:[{message:{content:reply}}]})}
  })
  assert.deepEqual(result,{reply})
})
