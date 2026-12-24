'use strict'
function projectFromTab(url){
  const page=new URL(url)
  const [,owner,project]=page.pathname.split('/')
  const reserved=['settings','marketplace','orgs','users','topics','features','search','collections','sponsors','login','notifications','explore','enterprise','security','account','codespaces','issues','pulls','apps','organizations','discussions','new','dashboard']
  if(page.origin!=='https://github.com'||page.username||page.password||!project||reserved.includes(owner.toLowerCase()))throw Error('Not a repository')
  return repoName(owner+'/'+project)
}
async function initPopup(){
  const run=document.querySelector('#run'),state=document.querySelector('#state')
  const results=document.querySelector('#results'),report=document.querySelector('#report')
  let name
  try{
    const [tab]=await chrome.tabs.query({active:true,currentWindow:true})
    name=projectFromTab(tab.url)
  }catch{return}
  document.querySelector('#project').textContent=name
  run.disabled=false
  run.onclick=async()=>{
    run.disabled=true
    results.replaceChildren()
    report.hidden=true
    state.textContent='Reading public files…'
    try{
      const rows=await scan(name)
      const passed=rows.filter(row=>row.ok).length
      state.textContent=passed+' of '+rows.length+' path checks passed · '+Math.round(100*passed/rows.length)+'/100'
      for(const row of rows){
        const li=document.createElement('li')
        li.textContent=(row.ok?'Pass · ':'Review · ')+row.label
        results.append(li)
      }
      const li=document.createElement('li')
      li.textContent=rows.review?rows.review.filter(r=>r.ok).length+' of 4 README hints matched'+(rows.review.some(r=>r.status==='docs')?' · setup docs linked (partial)':''):rows.note
      results.append(li)
      const setup=rows.review?.find(r=>r.label==='Setup')
      if(setup && setup.status!=='instructions'){
        const detail=document.createElement('li')
        detail.textContent=setup.message
        results.append(detail)
      }
      report.href='https://ozgungul09.github.io/RepoReady/?repo='+encodeURIComponent(name)
      report.hidden=false
    }catch(error){state.textContent=error.message||'Unable to scan. Try again later.'}
    finally{run.disabled=false}
  }
}
if(typeof module!=='undefined')module.exports={projectFromTab}
else initPopup()
