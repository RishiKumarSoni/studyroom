import {requireValue} from './public/sessions.js'
import {parseLesson} from './public/tutor.js'

export async function freeLesson({prompt,key},config=process.env,request=fetch){
  requireValue(config.FREEAI_API_KEY && config.TUTOR_KEY,'Automatic tutoring is not configured. Use the copy option.',503)
  requireValue(key===config.TUTOR_KEY,'Incorrect tutor access code.',403)
  requireValue(typeof prompt==='string' && prompt.trim() && prompt.length<=65000,'Check the lesson prompt.')
  try{
    const r=await request('https://www.freeai.com/api/v1/chat/completions',{
      method:'POST',redirect:'error',signal:AbortSignal.timeout(55000),
      headers:{Authorization:'Bearer '+config.FREEAI_API_KEY,'Content-Type':'application/json'},
      body:JSON.stringify({model:'auto/chat:free',messages:[{role:'user',content:prompt}],response_format:{type:'json_object'},max_tokens:8000})
    })
    if(!r.ok)throw Error()
    const reply=(await r.json()).choices[0].message.content
    parseLesson(reply)
    return {reply}
  }catch{requireValue(false,'FreeAI did not return a usable lesson. Try fewer pages or the copy option.',502)}
}
