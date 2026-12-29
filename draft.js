;(function(){
const $=selector=>document.querySelector(selector)
function textElement(tag,text){
  const item=document.createElement(tag)
  item.textContent=text
  return item
}
const source=$('#source')
function reviewDraft(){
  const value=source.value
  const hasText=!!value.trim()
  const hints=hasText?readmeReview(value):[]
  $('#matches').textContent=hasText
    ? hints.filter(h=>h.ok).length+' of '+hints.length+' README hints matched'+(hints.some(h=>h.status==='docs')?' · 1 partial (setup docs linked)':'')
    : 'Start typing to see suggestions.'
  $('#suggestions').replaceChildren(...hints.map(h=>
    textElement('li',h.label+' — '+(h.message || (h.ok?'Likely match':h.tip)))))
  const next=$('#draftNext')
  if(next)next.hidden=!hasText
  $('#example').disabled=source.value.length>0
  $('#erase').disabled=!source.value
}
source.oninput=reviewDraft
$('#example').onclick=()=>{
  source.value='# Pocket Notes\n\nPocket Notes helps students organise revision notes offline.\n\n## Usage\n\nSelect New note, type a title and press Save.'
  reviewDraft()
  source.focus()
}
$('#erase').onclick=()=>{
  source.value=''
  reviewDraft()
  source.focus()
}
reviewDraft()
if(location.hash==='#lab') $('#lab').open=true

})()
