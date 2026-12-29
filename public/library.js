import {catalog} from './catalog.js'
import {books,practice} from './ncert.js'
import {openSources} from './sources.js'

const sets=new Map(Object.values(books).flat().map(row=>[row[0],row]))
let selected='jemh101', lastTopic
const $=s=>document.querySelector(s)
export function openLibrary(show,topic,host,start,api){
  if(topic!==lastTopic){
    selected=[...sets.values()].find(row=>row[1]===topic)?.[0]||selected
    lastTopic=topic
  }
  show('NCERT library',`<small>English medium · Classes 6–12</small>
    <select id="grade" aria-label="Class"></select>
    <select id="book" aria-label="Textbook"></select>
    <select id="chapter" aria-label="Chapter"></select>
    <div id="concept"></div>
    <a id="read" target="_blank" rel="noopener">Read chapter PDF ↗</a>
    <a id="volume" target="_blank" rel="noopener">Open full book on NCERT ↗</a>
    <button class="primary" id="practice">Start 4 practice questions</button>
    <small id="author"></small>
    <label id="local">Quiz from a downloaded chapter<input type="file" accept=".pdf,application/pdf"></label>
    <a href="https://ncert.nic.in/textbook.php" target="_blank" rel="noopener">All NCERT textbooks ↗</a>`)
  const grade=$('#grade'),book=$('#book'),chapter=$('#chapter'),local=$('#local')
  const current=()=>catalog.find(b=>b.id===book.value)
  const initial=catalog.find(b=>selected.startsWith(b.id))
  for(let i=6;i<=12;i++)grade.add(new Option('Class '+i,i,false,i===initial.grade))
  grade.onchange=()=>{
    book.replaceChildren()
    for(const b of catalog.filter(b=>b.grade===Number(grade.value))){
      book.add(new Option(b.name,b.id,false,selected.startsWith(b.id)))
    }
    book.onchange()
  }
  book.onchange=()=>{
    const {id,chapters}=current()
    $('#volume').href='https://ncert.nic.in/textbook.php?'+id+'=0-'+chapters.length
    chapter.replaceChildren()
    for(const c of chapters){
      chapter.add(new Option(c.number+'. '+c.title,c.id,false,c.id===selected))
    }
    chapter.onchange()
  }
  chapter.onchange=()=>{
    selected=chapter.value
    const set=sets.get(selected)
    const c=current().chapters[chapter.selectedIndex]
    $('#concept').textContent=set?.[2]||c.title
    $('#read').href='https://ncert.nic.in/textbook/pdf/'+selected+'.pdf'
    $('#practice').hidden=!host||!set
    local.hidden=!host
    $('#author').textContent=!host?'The room host can start a quiz.':set?
      'Original Studyroom questions with explanations.':
      'Save the PDF, then choose '+selected+'.pdf below to generate missing-word questions from its text. The file stays on this device.'
  }
  grade.onchange()
  $('#practice').onclick=async e=>{
    const button=e.currentTarget
    button.disabled=true
    try{await start(practice(sets.get(selected)));$('#modal').close()}
    catch(error){$('#author').textContent=error.message;button.disabled=false}
  }
  $('#local input').onchange=e=>{
    const file=e.target.files[0]
    if(!file)return
    const title=current().chapters[chapter.selectedIndex].title
    $('#modal').close()
    openSources(start,api,{file,title})
  }
}
