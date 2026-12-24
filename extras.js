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
    message.textContent=lines.length+' paths checked. '+(issues.length?'Review the warnings below.':'No common conflicts detected.')
    window.rrCount?.('paths_check')
  }
  paths.oninput=reset
  document.querySelector('#testPaths').onclick=check
  document.querySelector('#clearPaths').onclick=()=>{paths.value='';reset();paths.focus()}
  document.querySelector('#loadPaths').onclick=()=>{paths.value='docs/Guide.md\ndocs/guide.md\nassets/CON.txt';check()}
}
