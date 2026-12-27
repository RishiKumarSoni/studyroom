import {openSources} from './sources.js'
import deck from './deck.mjs'
import {books,practice} from './ncert.js'
const $ = selector => document.querySelector(selector)
const icons = {
  add:'M15 21v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2 M12.5 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M19 7v6m-3-3h6',
  users:'M15 21v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2 M12.5 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M16 3q6 4 0 8m2 4q4 1 4 6',
  plus:'M12 4v16M4 12h16',
  book:'M12 6Q8 3 2 4v15q6-1 10 2 4-3 10-2V4q-6-1-10 2v15',
  chat:'M5 18Q2 16 2 12a10 9 0 1 1 7 8.5L3 22z'
}
for(const e of document.querySelectorAll('[data-icon]')) e.outerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[e.dataset.icon]+'"/></svg>'
const random = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), b=>b.toString(16).padStart(2,'0')).join('')
const params = new URLSearchParams(location.search)
const room = (/^[a-z0-9-]{4,32}$/i.test(params.get('room')||'') ? params.get('room') : random(4)).toUpperCase()
history.replaceState(null,'','?room='+room)
const token = sessionStorage.studyToken ||= random(20)
window.PEER_MODE = !window.API_URL && location.hostname.endsWith('.github.io')
$('#code').textContent=room
let state, timer, serial=0, applied=0, lastChat
const modal=$('#modal')
function toast(message){
  $('output').textContent=message
  $('output').hidden=false
  clearTimeout(timer)
  timer=setTimeout(()=>$('output').hidden=true,4000)
}
async function api(path,body={}){
  if(window.PEER_MODE){
    if(path==='/api/pdfs'){
      const result=await fetch('https://api.github.com/repos/RishiKumarSoni/studyroom/contents/public/pdfs')
      if(!result.ok) throw Error('Library unavailable. Choose a local PDF.')
      return (await result.json()).filter(f=>/\.pdf$/i.test(f.name)).map(f=>({name:f.name,url:new URL('pdfs/'+encodeURIComponent(f.name),location.href).href}))
    }
    return (await import('./peer.js')).peerApi(path,body)
  }
  const res=await fetch((window.API_URL||'')+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(path==='/api/room'?10000:60000)})
  const data=await res.json()
  if(!res.ok) throw Error(data.error||'Request failed')
  return data
}
async function send(action,extra={}){
  const id=++serial
  const data=await api('/api/room',{room,token,action,round:state?.round,...extra})
  if(id>applied){ applied=id; render(data) }
}
async function poll(){
  try{await send(state?'poll':'join')}
  catch(err){
    $('#status').textContent='Retrying'
    $('#room').classList.add('off')
    $('#hint').textContent=err.message
  }finally{setTimeout(poll,1400)}
}
function act(action,extra){return send(action,extra).catch(e=>toast(e.message))}
function el(tag,text,container){
  const item=document.createElement(tag)
  item.textContent=text
  container.append(item)
  return item
}
function initial(name){return name.split(/\s+/).slice(0,2).map(w=>Array.from(w)[0]).join('').toUpperCase()}
function host(){return state && state.host===state.me}
function render(data){
  const previous=state
  state=data
  const {players,question:q,mine,revealed,mode,chat}=data
  $('#room').classList.remove('off')
  $('#status').textContent='Room'
  $('#hint').textContent=(revealed ? (host()?'Review the solution together, then continue.':'Waiting for the host to continue.') : 'Answer reveals when '+(mode==='all'?'everyone has':'a majority have')+' voted.')+(window.PEER_MODE && host()?' Keep this host tab open.':'')
  if(JSON.stringify(previous)===JSON.stringify(data))return
  const me=players.find(p=>p.id===data.me)
  $('#profile').textContent=initial(me.name)
  $('#profile').title=me.name+' · Edit name'
  $('#subject').textContent=q.topic
  $('#question').textContent=q.question
  $('#progress').textContent='Question '+data.position+' of '+data.total
  const progress=el('progress','',$('#progress'))
  progress.max=data.total
  progress.value=data.position
  $('#answers').replaceChildren()
  q.options.forEach((value,index)=>{
    const b=el('button','',$('#answers'))
    el('b','ABCD'[index],b)
    el('span',value,b)
    b.disabled=revealed || mine!==null
    b.onclick=()=>act('vote',{index})
    if(index===mine)b.className='picked'
    if(revealed){
      if(index===q.answer)b.className='good'
      else if(index===mine)b.className='bad'
      el('small',(index===q.answer?'✓ ':'')+data.counts[index],b)
    }
  })
  $('#solution').textContent=revealed ? (mine===null?'Answer':mine===q.answer?'Correct':'Correct answer')+' · '+'ABCD'[q.answer]+'. '+(q.explanation||q.options[q.answer]) : ''
  $('#people').replaceChildren()
  for(const p of players.slice(0,3))el('span',initial(p.name),$('#people')).title=p.name
  if(players.length>3)el('span','+'+(players.length-3),$('#people'))
  $('#votes').textContent=players.filter(p=>p.voted).length+' of '+players.length+' voted'
  $('#rule').textContent=mode==='all'?'Everyone':'Majority'
  $('#mode').hidden=revealed
  $('#next').hidden=!revealed || !host()
  $('#next').textContent=data.position===data.total?'Restart ↻':'Next →'
  const area=$('aside section')
  const bottom=area.scrollHeight-area.scrollTop-area.clientHeight<40
  area.replaceChildren()
  for(const msg of chat){
    const p=el('p','',area)
    el('b',msg.name,p)
    p.append(msg.text)
  }
  if(bottom)area.scrollTop=area.scrollHeight
  if(chat.length && lastChat!==chat.at(-1).id && $('aside').hidden)$('#toggle b').hidden=false
  lastChat=chat.at(-1)?.id
  $('#toggle b').textContent='•'
  if(!chat.length)$('#toggle b').hidden=true
}
function show(title,html){
  $('#modal h2').textContent=title
  $('#content').innerHTML=html
  modal.showModal()
}
$('#dismiss').onclick=()=>modal.close()
const library=el('button','NCERT',$('nav'))
library.id='ncert'
$('#create').before(library)
library.onclick=()=>{
  show('NCERT library',`<small>Class 10 · English medium</small>
    <select id="book" aria-label="Textbook"></select>
    <select id="chapter" aria-label="Chapter"></select>
    <div id="concept"></div>
    <a id="read" target="_blank" rel="noopener">Read chapter on NCERT ↗</a>
    <button class="primary" id="practice">Start 4 practice questions</button>
    <small id="author">Original Studyroom questions with explanations.</small>
    <a href="https://ncert.nic.in/textbook.php" target="_blank" rel="noopener">Browse all NCERT textbooks ↗</a>`)
  const book=$('#book'),chapter=$('#chapter')
  const current=()=>books[book.value][chapter.selectedIndex]
  const topic=state?.question.topic
  for(const [name,chapters] of Object.entries(books)){
    book.add(new Option(name,name,false,chapters.some(c=>c[1]===topic)))
  }
  chapter.onchange=()=>{
    const [id,,concept]=current()
    $('#concept').textContent=concept
    $('#read').href='https://ncert.nic.in/textbook/pdf/'+id+'.pdf'
  }
  book.onchange=()=>{
    chapter.replaceChildren()
    for(const [id,title] of books[book.value]){
      chapter.add(new Option(Number(id.slice(-2))+'. '+title,id,false,title===topic))
    }
    chapter.onchange()
  }
  book.onchange()
  if(!host()){
    $('#practice').hidden=true
    $('#author').textContent='The host can start a four-question quiz for the room.'
  }
  $('#practice').onclick=async e=>{
    const button=e.currentTarget
    button.disabled=true
    try{await send('start',{questions:practice(current())});modal.close()}
    catch(error){$('#author').textContent=error.message;button.disabled=false}
  }
}
$('#profile').onclick=()=>{
  if(!state)return
  show('Your display name','<form><input required maxlength="28" aria-label="Display name"><button>Save name</button></form>')
  const input=$('#content input')
  input.value=state.players.find(p=>p.id===state.me).name
  input.select()
  $('#content form').onsubmit=e=>{e.preventDefault();modal.close();act('name',{name:input.value})}
}
$('#invite').onclick=async()=>{
  try{await navigator.clipboard.writeText(location.href);toast('Room link copied')}
  catch{show('Share this link','<input readonly>');$('#content input').value=location.href;$('#content input').select()}
}
$('#room').onclick=()=>{
  show('Study room','<form><input name="room" placeholder="Enter room code" required pattern="[A-Za-z0-9\\-]{4,32}"><button>Join room</button></form><button class="primary">Start a separate room</button>')
  $('#content .primary').onclick=()=>location.search='?room='+random(4)
}
$('#people').onclick=()=>{
  if(!state)return
  show('In this room','')
  for(const p of state.players)el('div',p.name+(p.id===state.me?' (you)':'')+(p.id===state.host?' · Host':'')+(p.voted?' · Voted':''),$('#content'))
}
$('#mode').onclick=()=>{
  if(!host())return toast('Only the host can set the reveal rule.')
  show('Reveal answers','<button id="all">After everyone votes</button><button id="majority">After more than half vote</button>')
  for(const b of document.querySelectorAll('#content button'))b.onclick=()=>{modal.close();act('mode',{mode:b.id})}
}
$('#next').onclick=()=>act('next')
$('#topic').onclick=$('#create').onclick=()=>host()?openSources(questions=>send('start',{questions}),api):toast('The room host can start a quiz.')
$('#toggle').onclick=()=>{
  $('aside').hidden=false
  $('#toggle b').hidden=true
  const area=$('aside section')
  area.scrollTop=area.scrollHeight
  $('aside input').focus()
}
$('#close').onclick=()=>$('aside').hidden=true
$('aside form').onsubmit=async e=>{
  e.preventDefault()
  const input=$('aside input'),text=input.value
  input.value=''
  try{await send('chat',{text})}catch(err){input.value=text;toast(err.message)}
}
$('#question').textContent=deck[0].question
$('#progress').textContent='Connecting to the room…'
deck[0].options.forEach((value,index)=>{
  const b=el('button','',$('#answers'))
  b.disabled=true
  el('b','ABCD'[index],b)
  el('span',value,b)
})
poll()
