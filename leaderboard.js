'use strict'
// Only add public repositories after their maintainer opts in.
const entrants=['ozgungul09/RepoReady']
const body=document.querySelector('#ranks'),statusLine=document.querySelector('#notice')
const refresh=document.querySelector('#refresh')
function display(rows){
  body.replaceChildren()
  const ordered=ranked(rows)
  for(const result of [...ordered,...rows.filter(row=>row.score==null)]){
    const tr=body.insertRow()
    tr.insertCell().textContent=result.rank?'#'+result.rank:'—'
    const a=document.createElement('a')
    a.href='./?repo='+encodeURIComponent(result.name)
    a.textContent=result.name
    tr.insertCell().append(a)
    tr.insertCell().textContent=result.score==null?'Unranked':result.score+'/100'
    tr.insertCell().textContent=result.detail
  }
}
display(entrants.map(name=>({name,detail:'Select Refresh scores'})))
refresh.onclick=async()=>{
  refresh.disabled=true
  const rows=[]
  try{
    for(const name of entrants){
      statusLine.textContent='Checking '+(rows.length+1)+' of '+entrants.length+'…'
      try{
        const res=await fetch('https://api.github.com/repos/'+name+'/git/trees/HEAD?recursive=1',{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(15000)})
        if(!res.ok)throw Error()
        const tree=await res.json()
        if(tree.truncated)throw Error()
        const checks=inspect(tree.tree.filter(e=>e.type==='blob').map(e=>e.path))
        const passes=checks.filter(c=>c.ok).length
        rows.push({name,score:Math.round(100*passes/checks.length),detail:passes+' of '+checks.length+' passed'})
      }catch{rows.push({name,detail:'Incomplete or unavailable'})}
    }
    display(rows)
    statusLine.textContent=ranked(rows).length+' ranked · checked '+new Date().toLocaleString()
    window.rrCount?.('board_refresh')
  }finally{refresh.disabled=false}
}
