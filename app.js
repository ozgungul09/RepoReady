const $ = selector => document.querySelector(selector)
const guides = [
  ['New visitors need a starting point.', 'Create README.md at the top of the project.', 'Explain who it helps and include a working example.', 'Try the instructions from a fresh copy.'],
  ['A license tells others how they can reuse your work.', 'Check ownership and any existing license terms.', 'Choose a compatible license with the rights holders.', 'Save the complete terms in LICENSE at the top level.'],
  ['Clear instructions help someone make their first change.', 'Create CONTRIBUTING.md.', 'Document setup and the test command.', 'Explain how to propose a change and request review.'],
  ['Examples that run automatically help catch mistakes.', 'Choose one important feature.', 'Add a test under tests/ for a normal input and an error.', 'Run the test and document the command in your README.'],
  ['A workflow can check changes before they are merged.', 'Open Actions in the GitHub project.', 'Select a test workflow for your language and review permissions.', 'Set the test command, commit the file and verify the run.'],
  ['Some filenames prevent Windows or macOS users from opening a project.', 'Find the path shown above on a system that can open it.', 'Give conflicting paths distinct short names and update references.', 'Commit the change and try a fresh checkout on Windows.']
]
let report
const tabs = [...document.querySelectorAll('.tabs button')]
function textElement(tag, text) {
  const element=document.createElement(tag)
  element.textContent=text
  return element
}
function render(mode='all') {
  const {rows}=report
  const filters={all:rows,todo:rows.filter(r=>!r.ok),ok:rows.filter(r=>r.ok)}
  tabs.forEach((tab,i)=>{
    const key=tab.dataset.mode
    tab.setAttribute('aria-pressed',String(key===mode))
    tab.textContent=['All checks','Needs work','Passed'][i]+' '+filters[key].length
  })
  $('#rows').replaceChildren()
  if(!filters[mode].length) $('#rows').append(textElement('p',mode==='todo'?'All checks passed.':'No checks passed yet. Review the suggestions under Needs work.'))
  for(const row of filters[mode]){
    const item=document.createElement('details')
    const head=document.createElement('summary')
    head.append(textElement('span',row.ok?'✓':'!'),textElement('b',row.label),textElement('small',row.ok?'Passed':'Review'))
    if(!row.ok) item.className='todo'
    const info=document.createElement('div')
    info.className='info'
    info.append(textElement('p',row.why),textElement('p',row.detail))
    if(!row.ok){
      const list=document.createElement('ol')
      row.steps.forEach(step=>list.append(textElement('li',step)))
      info.append(list)
    }
    item.append(head,info)
    $('#rows').append(item)
  }
}
function show(name,results,sample=false){
  const rows=results.map((r,i)=>({...r,why:guides[i][0],steps:guides[i].slice(1)})).sort((a,b)=>a.ok-b.ok)
  const count=rows.filter(r=>r.ok).length
  const score=Math.round(count/rows.length*100)
  report={name,rows,score,sample,review:results.review,note:results.note,date:new Date().toISOString()}
  $('#share').hidden=sample
  $('#share').textContent='Copy rescan link'
  $('#sharedLink').hidden=true
  $('#name').textContent=name
  $('#kind').textContent=sample?'Sample report':'GitHub report'
  $('#summary').textContent=count+' of '+rows.length+' checks passed'
  $('#next').textContent=count===rows.length?'Check the contents and run your tests.':'First up — '+rows[0].label+'.'
  $('#fix').hidden=count===rows.length
  $('#score').textContent=score
  $('#status').textContent=''
  $('#report').hidden=false
  const arc=$('#arc')
  arc.style.transition='none'
  arc.style.strokeDashoffset=100
  arc.getBoundingClientRect()
  arc.style.transition=''
  arc.style.strokeDashoffset=100-score
  updateTools()
  render()
}
function demo(){
  $('input').value=''
  const example=inspect(['README.md','LICENSE','tests/notes.js'])
  example.review=readmeReview('Pocket Notes helps students save and organize short notes offline.\n## Usage')
  show('sample / pocket-notes',example,true)
}
$('#download').onclick=()=>{
  const {name,rows,score,sample,date}=report
  const lines=['# RepoReady '+(sample?'sample':'report')+' — '+name,date,'','Score '+score+'/100. Equal weight per check. Filename evidence only.','']
  for(const r of rows){
    lines.push('## '+r.label+' — '+(r.ok?'Passed':'Review'),r.why,'','    '+r.detail.replace(/[\r\n]/g,' '),'')
    if(!r.ok) r.steps.forEach((s,i)=>lines.push((i+1)+'. '+s))
    lines.push('')
  }
  lines.push('## README review','',report.note||'English hints and Turkish setup headings, separate from the score. Linked setup docs are partial; links are not checked.')
  for(const r of report.review||[]) lines.push('- '+r.label+' — '+(r.message || (r.ok?'Likely match':r.tip)))
  const link=document.createElement('a')
  link.href=URL.createObjectURL(new Blob([lines.join('\n')],{type:'text/markdown'}))
  link.download='RepoReady-'+name.replace(/[^\w.-]+/g,'-')+'.md'
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),30000)
}
tabs.forEach(tab=>tab.onclick=()=>render(tab.dataset.mode))
$('#fix').onclick=()=>{
  render('todo')
  const first=$('#rows details')
  first.open=true
  first.querySelector('summary').focus()
  first.scrollIntoView({block:'center'})
}
function theme(dark){
  document.documentElement.classList.toggle('dark',dark)
  $('#theme').textContent=dark?'☀':'☾'
  $('#theme').setAttribute('aria-pressed',String(dark))
  try{localStorage.setItem('theme',dark?'dark':'light')}catch{}
}
let preferred=matchMedia('(prefers-color-scheme: dark)').matches
try{if(localStorage.theme) preferred=localStorage.theme==='dark'}catch{}
theme(preferred)
$('#theme').onclick=()=>theme(!document.documentElement.classList.contains('dark'))
$('#help').onclick=()=>$('dialog').showModal()
$('#close').onclick=()=>$('dialog').close()
$('#sample').onclick=demo
$('form').onsubmit=async event=>{
  event.preventDefault()
  $('#report').hidden=true
  $('#status').textContent='Reading GitHub paths and README…'
  $('#sample').disabled=$('form button').disabled=$('input').disabled=true
  try{
    const name=repoName($('input').value)
    show(name,await scan(name))
    window.rrCount?.('repo_scan')
    $('#name').tabIndex=-1
    $('#name').focus()
  }catch(error){
    $('#status').textContent=error instanceof TypeError || error.name==='TimeoutError'?'Cannot reach GitHub. Check your connection or try the sample.':error.message
  }finally{
    $('#sample').disabled=$('form button').disabled=$('input').disabled=false
    if($('#report').hidden) $('input').focus()
  }
}
const historyKey='repoready.v2.history'
let scans=[]
try{
  const saved=JSON.parse(localStorage.getItem(historyKey))
  if(Array.isArray(saved)) scans=saved.filter(s=>s && typeof s.name==='string' && Array.isArray(s.passed) && typeof s.date==='string').slice(0,12)
}catch{}
function snapshot(r){
  return {name:r.name,score:r.score,date:r.date,passed:r.rows.filter(x=>x.ok).map(x=>x.label),review:r.review?.filter(x=>x.ok).length}
}
function persist(){
  try{localStorage.setItem(historyKey,JSON.stringify(scans))}
  catch{$('#privacy').textContent='Storage unavailable. History may only last until this page closes.'}
}
function addOption(select,value,label){
  select.add(new Option(label,value))
}
function recent(){
  const select=$('#recent')
  select.replaceChildren()
  addOption(select,'','Recent scans ('+scans.length+')')
  scans.forEach((s,i)=>addOption(select,i,s.name+' · '+s.score+'/100 · '+new Date(s.date).toLocaleString()))
  select.disabled=!scans.length
  $('#clear').disabled=!scans.length
}
function compare(other){
  const pane=$('#results')
  pane.replaceChildren()
  if(!other)return
  const current=snapshot(report)
  const table=document.createElement('table')
  function row(cells,heading=false){
    const tr=table.insertRow()
    cells.forEach(c=>tr.append(textElement(heading?'th':'td',c)))
  }
  row(['Check',current.name,other.name],true)
  row(['Scanned',...[current,other].map(s=>new Date(s.date).toLocaleString())])
  row(['Score',current.score+'/100',other.score+'/100'])
  report.rows.forEach(r=>row([r.label,...[current,other].map(s=>s.passed.includes(r.label)?'Pass':'Review')]))
  row(['README hints',...[current,other].map(s=>s.review==null?'Unavailable':s.review+'/4')])
  pane.append(table)
}
let prior=[]
function updateTools(){
  prior=scans.slice()
  const pane=$('#review')
  pane.replaceChildren()
  if(report.review){
    for(const r of report.review){
      const line=document.createElement('div')
      line.append(textElement('b',(r.ok?'✓ ':r.status==='docs'?'◐ ':'○ ')+r.label),textElement('p',r.message || (r.ok?'Found a likely match.':r.tip)))
      pane.append(line)
    }
  }else pane.append(textElement('p',report.note))
  const old=$('#old')
  old.replaceChildren()
  addOption(old,'','Compare with a saved scan…')
  scans.forEach((s,i)=>addOption(old,i,s.name+' · '+new Date(s.date).toLocaleString()))
  old.disabled=!scans.length
  compare(null)
  if(!report.sample){
    scans.unshift(snapshot(report))
    scans.length=Math.min(12,scans.length)
    persist()
  }
  recent()
  $('#templates').value='readme'
  $('#badge').disabled=report.sample
  $('#liveBadge').disabled=report.sample
  $('#cardStatus').textContent=''
  $('#other').value=''
  $('#comparisonStatus').textContent=''
  fillTemplate()
}
function fillTemplate(){
  const name=report.name.replace(/ /g,'')
  const project=name.split('/')[1]
  const base='https://github.com/'+name
  const date=report.date.slice(0,10)
  const missing=report.review?.filter(r=>!r.ok).map(r=>r.label)??[]
  const setup=report.review?.find(r=>r.label==='Setup')
  const parts={
    'Project purpose':'[Describe what '+project+' does and who it helps.]',
    Setup:setup?.status==='guide'?'<!-- Check the linked CONTRIBUTING.md for setup steps before adding new instructions. -->':setup?.status==='docs'?'<!-- Review the existing setup documentation link and add a brief getting-started note if helpful. -->':setup?.status==='empty'?'<!-- Add the following under the existing setup heading. -->\n\n[Requirements and steps to run '+project+' locally.]':'## Setup\n\n[Requirements and steps to run '+project+' locally.]',
    Usage:'## Usage\n\n[Show one input and its expected output.]',
    Contributing:'## Contributing\n\nPlease [open an issue]('+base+'/issues) to discuss ideas.'
  }
  const templates={
    readme:report.review?'<!-- Suggested additions for '+project+' — review before appending -->\n\n'+(missing.length?missing.map(k=>parts[k]).join('\n\n'):'## Troubleshooting\n\n[Describe one common failure and how to recover.]'):'# '+project+'\n\n'+Object.values(parts).join('\n\n'),
    contributing:'# Contributing to '+project+'\n\n1. [Check existing issues]('+base+'/issues).\n2. Fork the repository and create a branch.\n3. [Describe local setup.]\n4. [Add the test command.]\n5. Submit a pull request with a summary and test results.',
    checklist:'# '+project+' follow-up\n\n'+[...report.rows.filter(r=>!r.ok).map(r=>'- [ ] '+r.label+' — '+r.steps[0]),...(report.review||[]).filter(r=>!r.ok).map(r=>'- [ ] '+r.tip),'- [ ] Ask a first-time contributor to try the setup.'].join('\n'),
    liveBadge:badgeMarkdown(name),
    badge:'[![RepoReady '+report.score+'/100 on '+date+'](https://img.shields.io/badge/RepoReady-'+report.score+'%2F100%20%C2%B7%20'+date.replaceAll('-','--')+'-5044db)](https://ozgungul09.github.io/RepoReady/?repo='+encodeURIComponent(name)+')'
  }
  $('#badgeHelp').hidden=$('#templates').value!=='liveBadge'
  $('#draft').value=templates[$('#templates').value]
  $('#copy').textContent='Copy Markdown'
}

$('#templates').onchange=fillTemplate
$('#copy').onclick=async()=>{
  try{
    await navigator.clipboard.writeText($('#draft').value)
    $('#copy').textContent='Copied ✓'
  }catch{
    $('#draft').select()
    $('#copy').textContent='Press Ctrl+C or ⌘C'
  }
}
$('#recent').onchange=event=>{
  if(!event.target.value)return
  $('input').value=scans[Number(event.target.value)].name
  event.target.value=''
  $('form').requestSubmit()
}
$('#clear').onclick=()=>{
  scans=[]
  prior=[]
  persist()
  recent()
  $('#old').replaceChildren(new Option('No saved scans',''))
  $('#old').disabled=true
  compare(null)
}
$('#old').onchange=event=>{
  compare(event.target.value===''?null:prior[Number(event.target.value)])
  $('#comparisonStatus').textContent=''
}
$('#compareForm').onsubmit=async event=>{
  event.preventDefault()
  const original=report
  const status=$('#comparisonStatus')
  compare(null)
  $('#old').value=''
  status.textContent='Scanning…'
  $('#compareButton').disabled=true
  try{
    const name=repoName($('#other').value)
    const rows=await scan(name)
    if(original!==report)return
    const score=Math.round(100*rows.filter(r=>r.ok).length/rows.length)
    compare(snapshot({name,rows,score,date:new Date().toISOString(),review:rows.review}))
    status.textContent=''
  }catch(error){
    if(original===report)status.textContent=error.message
  }finally{$('#compareButton').disabled=false}
}
demo()
const shared=new URLSearchParams(location.search).get('repo')
if(shared)try{
  $('input').value=repoName(shared)
  $('#status').textContent='Shared repository ready. Select Scan repository to check the current version.'
}catch{}

$('#share').onclick=async()=>{
  const current=report
  if(current.sample)return
  const url='https://ozgungul09.github.io/RepoReady/?repo='+encodeURIComponent(current.name)
  $('#sharedLink').hidden=true
  try{
    await navigator.clipboard.writeText(url)
    if(current===report) $('#share').textContent='Rescan link copied'
  }catch{
    if(current!==report)return
    $('#address').value=url
    $('#sharedLink').hidden=false
    $('#address').select()
  }
}

$('#card').onclick=()=>{
  const current=report
  const canvas=document.createElement('canvas')
  drawCard(canvas,current)
  canvas.toBlob(blob=>{
    if(current!==report)return
    if(!blob){$('#cardStatus').textContent='Could not create the image.';return}
    const link=document.createElement('a')
    link.download='RepoReady-'+current.name.replace(/[^a-z0-9_.-]+/gi,'-')+'.png'
    link.href=URL.createObjectURL(blob)
    link.click()
    setTimeout(()=>URL.revokeObjectURL(link.href),30000)
    $('#cardStatus').textContent='PNG created. It includes the repository name and check results.'
  },'image/png')
}
