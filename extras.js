'use strict'
const steps=document.querySelector('.steps')
if(steps){
  function updateProgress(){
    const count=steps.querySelectorAll(':checked').length
    steps.querySelector('progress').value=count
    steps.querySelector('#progress').textContent=count+' of 6 reviewed'
  }
  steps.onchange=updateProgress
  updateProgress()
}
const paths=document.querySelector('#paths')
if(paths){
  const details=document.querySelector('#warnings'),message=document.querySelector('#fileStatus')
  function reset(){
    details.replaceChildren()
    message.textContent='This check runs locally. No files are uploaded.'
  }
  function check(){
    reset()
    const lines=paths.value.split(/\r?\n/).filter(Boolean).map(s=>s.replaceAll('\\','/'))
    if(!lines.length){message.textContent='Add at least one relative path.';return}
    if(lines.some(s=>s.length>2048||s.split('/').length>128)){message.textContent='Use up to 2,048 characters and 128 components per path.';return}
    const issues=portability(lines)
    for(const issue of issues){
      const li=document.createElement('li')
      li.textContent=issue
      details.append(li)
    }
    message.textContent=lines.length+(lines.length===1?' path checked. ':' paths checked. ')+(issues.length?'Review the warnings below.':'No common conflicts detected.')
    window.rrCount?.('paths_check')
  }
  const sample='docs/Guide.md\ndocs/guide.md'
  const load=document.querySelector('#loadPaths')
  const windows=document.querySelector('#windowsPaths')
  const fix=document.querySelector('#fixPaths')
  function syncExamples(){
    load.disabled=windows.disabled=paths.value.length>0
    fix.hidden=paths.value!==sample
  }
  function showExample(value){
    if(paths.value) return
    paths.value=value
    syncExamples()
    check()
  }
  paths.oninput=()=>{reset();syncExamples()}
  document.querySelector('#testPaths').onclick=check
  document.querySelector('#clearPaths').onclick=()=>{paths.value='';reset();syncExamples();paths.focus()}
  load.onclick=()=>showExample(sample)
  windows.onclick=()=>showExample('assets/CON.txt')
  fix.onclick=()=>{
    if(paths.value!==sample) return
    paths.value='docs/Guide.md\ndocs/setup.md'
    syncExamples()
    check()
    paths.focus()
  }
  syncExamples()
}
