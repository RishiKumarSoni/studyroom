import {tutorPrompt,reviewTutor} from './tutor.js'
const random = n => Math.floor(Math.random() * n)
const pick = arr => arr[random(arr.length)]
function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = random(i + 1)
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

const topics = {
  'Profit and loss'() {
    const cost = 100 * (random(29) + 2), p = pick([5,10,15,20,25,30,35,40])
    const sign = pick([-1,1]), kind = sign > 0 ? 'profit' : 'loss'
    const sale = cost + sign * cost * p / 100
    if (random(2)) return [
      'A shop buys a bag for ₹' + cost + ' and sells it for ₹' + sale + '. What is the ' + kind + ' percentage?',
      p, 5, '%', 'The ' + kind + ' is ₹' + Math.abs(cost-sale) + '. Divide it by ₹' + cost + ' and multiply by 100 to get ' + p + '%.'
    ]
    return ['An item costs ₹' + cost + '. At a ' + p + '% ' + kind + ', what is its selling price?', sale, cost/20, '₹',
      'Multiply ₹' + cost + ' by ' + (100+sign*p) + '% to get ₹' + sale + '.']
  },
  Percentages() {
    const p = 5 * (1 + random(19)), n = 20 * (3 + random(90))
    return ['What is ' + p + '% of ' + n + '?', p*n/100, n/20, '', p + ' × ' + n + ' ÷ 100 = ' + p*n/100]
  },
  'Simple interest'() {
    const n = 500 * (1+random(40)), p = 2+random(12), t = 2+random(6)
    return ['How much simple interest does ₹' + n + ' earn at ' + p + '% per year in ' + t + ' years?', n*p*t/100, n*p/100, '₹',
      'Principal × annual rate × years = ₹' + n + ' × ' + p + '% × ' + t + ' = ₹' + n*p*t/100]
  },
  'Speed and distance'() {
    const v = 5 * (5 + random(16)), t = 2+random(11)
    return ['A train travels ' + v*t + ' km in ' + t + ' hours. What is its average speed?', v, 5, ' km/h',
      'Divide ' + v*t + ' km by ' + t + ' hours to get ' + v + ' km/h.']
  },
  'Linear equations'() {
    const x = 3+random(25), a = 2+random(12), b = 1+random(31)
    return ['Solve for x.  ' + a + 'x + ' + b + ' = ' + (a*x+b), x, 1, '',
      'Subtract ' + b + ' on both sides, then divide ' + a*x + ' by ' + a + ' to get x = ' + x + '.']
  },
  'Ratios'() {
    const a = 2+random(7), b = a+1+random(5), n = 3+random(19)
    return ['There are ' + (a+b)*n + ' red and blue beads in a ratio of ' + a + ' to ' + b + '. How many are red?', n*a, n, '',
      'Each part contains ' + (a+b)*n + ' ÷ ' + (a+b) + ' = ' + n + ' beads. Red accounts for ' + a + ' parts, or ' + n*a + ' beads.']
  }
}

function makeQuiz(topic, count) {
  const result = new Map()
  for (let i = 0; i < 300 && result.size < count; i++) {
    const [question, value, step, unit, explanation] = topics[topic]()
    const format = n => unit === '₹' ? unit + n : n + unit
    const offset = Math.min(random(4), Math.floor((value-1)/step))
    const options = shuffle(Array.from({length:4}, (_,j) => format(value + step*(j-offset))))
    result.set(question, {question, options, answer:options.indexOf(format(value)), topic, explanation})
  }
  return [...result.values()]
}

function makeCloze(pages, topic, count) {
  const lines = []
  const vocabulary = new Map()
  const common = new Set('which these those between would could there other about their through because during where being might should while first under above before after following therefore chapter'.split(' '))
  for (const [page, text] of pages) {
    for (const sentence of text.replace(/\s+/g,' ').split(/(?<=[.!?।])\s+/u)) {
      if (sentence.length < 40 || sentence.length > 360) continue
      const words = sentence.match(/\p{L}[\p{L}\p{M}]{4,}/gu) || []
      const terms = words.map(w => w.toLowerCase()).filter(w => !common.has(w))
      if (!terms.length) continue
      terms.forEach(t => vocabulary.set(t, (vocabulary.get(t)||0)+1))
      lines.push({page, sentence, terms})
    }
  }
  const quiz = new Map()
  for (const {page,sentence,terms} of shuffle(lines)) {
    const term = terms.filter(t => terms.indexOf(t) === terms.lastIndexOf(t))
      .sort((a,b) => vocabulary.get(b)-vocabulary.get(a) || b.length-a.length)[0]
    if (!term) continue
    const distractors = shuffle([...vocabulary.keys()].filter(w => !terms.includes(w))).slice(0,3)
    if (distractors.length !== 3) continue
    const options = shuffle([term, ...distractors])
    const question = sentence.replace(/\p{L}[\p{L}\p{M}]{4,}/gu, w => w.toLowerCase() === term ? '_____' : w)
    quiz.set(question,{topic, question, options, answer:options.indexOf(term), explanation:'Page ' + page + ' · ' + sentence})
    if (quiz.size === count) break
  }
  if (!quiz.size) throw Error('No suitable sentences found. Choose more pages or a PDF with selectable text. Scanned pages need OCR.')
  return [...quiz.values()]
}

async function chapters(doc) {
  const result = []
  async function visit(items, depth) {
    for (const item of items || []) {
      if (result.length >= 500 || depth > 8) break
      try {
        const dest = typeof item.dest === 'string' ? await doc.getDestination(item.dest) : item.dest
        if (dest) {
          const index = Number.isInteger(dest[0]) ? dest[0] : await doc.getPageIndex(dest[0])
          result.push({title:item.title, start:index+1, depth})
        }
      } catch { /* Skip malformed bookmarks. */ }
      await visit(item.items, depth+1)
    }
  }
  await visit(await doc.getOutline().catch(() => []), 0)
  return result.map((c,i) => ({
    ...c, end:(result.slice(i+1).find(next => next.depth <= c.depth && next.start > c.start)?.start || doc.numPages+1)-1
  }))
}

export function openSources(onQuestions, api, localChapter) {
  const privatePdf=Boolean(localChapter || window.PEER_MODE)
  const dialog = document.createElement('dialog')
  dialog.className = 'study-sources'
  dialog.setAttribute('aria-labelledby','source-heading')
  dialog.innerHTML = `
    <div class="src-head"><h2 id="source-heading">New quiz</h2><button type="button" aria-label="Close">×</button></div>
    <div class="src-tabs"><button aria-pressed="true">Topic</button><button>Question</button><button>PDF</button></div>
    <form>
      <fieldset><label>Topic<select id="src-topic"></select></label>
        <p>Practice with a fresh set of multiple-choice questions.</p>
      </fieldset>
      <fieldset disabled hidden>
        <label>Question<textarea required maxlength="2000" rows="3" placeholder="Write your question"></textarea></label>
        <div>Options · select the correct answer</div>
        ${[...'ABCD'].map((letter,i) => `<div class="src-choice"><input type="radio" name="correct" value="${i}" required aria-label="Mark ${letter} correct"><input name="option" required maxlength="500" aria-label="Option ${letter}" placeholder="Option ${letter}"></div>`).join('')}
        <label>Explanation (optional)<textarea maxlength="2000" rows="2"></textarea></label>
      </fieldset>
      <fieldset disabled hidden>
        <label>PDF library<select id="src-library"><option value="">Upload a new PDF</option></select></label>
        <div id="src-upload">
          <label>Choose PDF · up to 10 MB<input type="file" accept=".pdf,application/pdf"></label>
          <label>Upload key (if configured)<input type="password" autocomplete="off"></label>
          <label class="src-consent"><input type="checkbox">I have permission to share this PDF. Starting the quiz saves it to the library and can publish it permanently on GitHub.</label>
        </div>
        <div id="src-pages" hidden>
          <label>Chapter<select id="src-chapter"><option value="">Custom page range</option></select></label>
          <div class="src-range"><label>First page<input type="number" value="1" required min="1"></label><label>Last page<input type="number" value="1" required min="1"></label></div>
          <label>What would you like to learn?<textarea id="goal" rows="2" maxlength="1000" placeholder="Teach me chapter 1, then quiz me on its main ideas."></textarea></label>
          <button id="src-ai" type="button">Prepare AI lesson &amp; quiz</button>
          <p>Check the page range first. For a local missing-word quiz, use Start quiz below. Text PDFs only, up to 100 pages.</p>
        </div>
      </fieldset>
      <label id="src-length">Questions<select><option>5</option><option selected>10</option><option>15</option><option>20</option></select></label>
      <p role="status"></p>
      <button type="submit">Start quiz</button>
    </form>`
  document.body.append(dialog)
  const $ = s => dialog.querySelector(s)
  const all = s => [...dialog.querySelectorAll(s)]
  const status = $('[role=status]'), library = $('#src-library'), chapter = $('#src-chapter')
  const file = $('input[type=file]'), consent = $('input[type=checkbox]'), submit = $('button[type=submit]')
  const [start,end] = all('input[type=number]')
  if (privatePdf) {
    $('input[type=password]').parentElement.hidden = true
    consent.parentElement.hidden = true
    const note = document.createElement('p')
    note.innerHTML = 'Your file stays on this device. Quiz questions are shared with the room. Repository editors can <a target="_blank" rel="noopener" href="https://github.com/RishiKumarSoni/studyroom/upload/main/public/pdfs">add a PDF to the public GitHub library</a>. Only publish files you have permission to share.'
    $('#src-upload').append(note)
  }
  Object.keys(topics).forEach(t => $('#src-topic').add(new Option(t,t)))
  let mode = 0, doc, book, ranges, loading, revision = 0, sending = false
  $('.src-head button').onclick = () => dialog.close()
  const tasks = new WeakMap()
  const release = pdf => tasks.get(pdf)?.destroy()
  dialog.onclose = () => { revision++; release(doc); dialog.remove() }
  all('.src-tabs button').forEach((btn,i) => btn.onclick = () => {
    if (sending) return
    mode = i
    status.textContent = ''
    all('fieldset').forEach((el,j) => { el.disabled = el.hidden = i !== j })
    all('.src-tabs button').forEach((el,j) => el.setAttribute('aria-pressed',String(i === j)))
    $('#src-length').hidden = i === 1
    submit.textContent = i === 1 ? 'Start question' : 'Start quiz'
    if (i === 2 && !loading && !localChapter) {
      loading = api('/api/pdfs',{}).then(items => {
        items.forEach(item => library.add(new Option(item.name,item.url)))
      }).catch(error => { loading = null; if (mode === 2) status.textContent = error.message })
    }
  })
  chapter.onchange = () => {
    const selected = ranges[chapter.value]
    if (selected) { start.value = selected.start; end.value = selected.end }
  }
  start.oninput = end.oninput = () => { chapter.value = '' }
  $('#goal').oninput=()=>{
    const match=$('#goal').value.match(/\b(?:chapter|ch\.?)\s*(\d+)\b/i)
    if(!match)return
    const index=ranges.findIndex(c=>Number(c.title.match(/^(?:chapter\s*)?(\d+)\b/i)?.[1])===Number(match[1]))
    if(index<0){
      status.textContent='No matching bookmark. Set the first and last pages manually.'
      return
    }
    chapter.value=String(index)
    chapter.onchange()
    status.textContent='Selected '+ranges[index].title+'. Check pages '+start.value+'–'+end.value+'.'
  }
  $('#src-ai').onclick=async e=>{
    const button=e.currentTarget,version=revision
    button.disabled=true
    try{
      const a=Number(start.value),b=Number(end.value)
      if(!doc||!start.checkValidity()||!end.checkValidity()||a>b||b-a>=100)throw Error('Choose 1–100 consecutive pages.')
      const pages=[]
      for(let i=a;i<=b;i++){
        const page=await doc.getPage(i)
        const {items}=await page.getTextContent()
        pages.push([i,items.map(item=>item.str).join(' ')])
        page.cleanup()
      }
      if(version!==revision||!dialog.open)return
      const prompt=tutorPrompt($('#goal').value||'Explain the selected pages, then quiz me.',pages,Number($('#src-length select').value))
      reviewTutor(prompt,api,async questions=>{await onQuestions(questions);dialog.close()})
    }catch(error){status.textContent=error.message}
    finally{button.disabled=false}
  }
  library.onchange = file.onchange = async () => {
    const version = ++revision
    release(doc)
    doc = null
    start.value = end.value = 1
    $('#src-pages').hidden = true
    $('#src-upload').hidden = !!library.value
    consent.checked = false
    status.textContent = ''
    const upload = localChapter?.file || file.files[0]
    if (!library.value && !upload) return
    status.textContent = 'Reading PDF…'
    let next
    try {
      if (library.value) {
        const response = await fetch(new URL(library.value, window.API_URL || location.origin))
        if (!response.ok) throw Error('Could not open this PDF. Try again shortly.')
        const blob = await response.blob()
        if (version !== revision) return
        book = new File([blob], library.selectedOptions[0].text)
      } else book = upload
      if (version !== revision) return
      if (!localChapter && book.size > 10485760) throw Error('Select a PDF smaller than 10 MB.')
      const base = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@6.5.438/legacy/build/'
      const pdf = await import(base + 'pdf.min.mjs')
      if (version !== revision) return
      pdf.GlobalWorkerOptions.workerSrc = base + 'pdf.worker.min.mjs'
      const task = pdf.getDocument({data:await book.arrayBuffer(), isEvalSupported:false})
      next = await task.promise
      tasks.set(next,task)
      const outline = await chapters(next)
      if (version !== revision) return release(next)
      doc = next
      ranges = outline
      chapter.length = 1
      ranges.forEach((c,i) => chapter.add(new Option(c.title + ' · pp. ' + c.start + '–' + c.end,String(i))))
      start.max = end.max = doc.numPages
      end.value = Math.min(doc.numPages,20)
      $('#src-pages').hidden = false
      if (mode === 2) status.textContent = doc.numPages + ' pages' + (ranges.length ? '' : ' · No bookmarks, choose a page range.')
    } catch (error) {
      release(next)
      if (version === revision && mode === 2) status.textContent = error.message
    }
  }
  $('form').onsubmit = async event => {
    event.preventDefault()
    if (sending) return
    sending = true
    const count = Number($('#src-length select').value)
    const controls = all('button,input,textarea,select')
    controls.forEach(el => el.disabled = true)
    dialog.oncancel = event => event.preventDefault()
    try {
      let quiz
      if (mode === 0) quiz = makeQuiz($('#src-topic').value,count)
      if (mode === 1) {
        const [question, explanation] = all('textarea').map(t => t.value.trim())
        const options = all('[name=option]').map(t => t.value.trim())
        if (!question || options.includes('') || new Set(options.map(s => s.toLowerCase())).size !== 4)
          throw Error('Enter a question and four different options.')
        quiz = [{question, options, explanation, answer:Number($('[name=correct]:checked').value), topic:'Custom question'}]
      }
      if (mode === 2) {
        if (!doc) throw Error('Choose a PDF and wait for the page range to appear.')
        if (!privatePdf && !library.value && !consent.checked) throw Error('Confirm you have permission to share this PDF.')
        const a = Number(start.value), b = Number(end.value)
        if (a > b || b-a >= 100) throw Error('Choose 1–100 consecutive pages.')
        const pages = []
        for (let i=a;i<=b;i++) {
          status.textContent = 'Reading page ' + i + ' of ' + b + '…'
          const page = await doc.getPage(i)
          const {items} = await page.getTextContent()
          pages.push([i,items.map(item => item.str).join(' ')])
          page.cleanup()
        }
        const title = localChapter?.title || ranges[chapter.value]?.title || book.name.replace(/\.pdf$/i,'') + ' · pp. ' + a + '–' + b
        quiz = makeCloze(pages,title.slice(0,120),count)
        if (!privatePdf && !library.value) {
          status.textContent = 'Saving PDF…'
          const data = await new Promise((resolve,reject) => {
            const reader = new FileReader()
            reader.onload = () => resolve(reader.result.split(',')[1])
            reader.onerror = () => reject(reader.error)
            reader.readAsDataURL(book)
          })
          const saved = await api('/api/pdf',{name:book.name,data,key:$('input[type=password]').value})
          library.add(new Option(saved.name,saved.url,true,true))
          $('#src-upload').hidden = true
        }
      }
      status.textContent = 'Starting…'
      await onQuestions(quiz)
      dialog.close()
    } catch (error) { status.textContent = error.message }
    finally {
      sending = false
      controls.forEach(el => el.disabled = false)
      dialog.oncancel = null
    }
  }
  dialog.showModal()
  if (localChapter) {
    $('.src-tabs button:last-child').click()
    $('.src-tabs').hidden = true
    $('#source-heading').textContent = localChapter.title
    library.parentElement.hidden = true
    $('#src-upload').style.display = 'none'
    file.onchange()
  }
}
