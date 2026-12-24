;(function(){
  const endpoint='' // Optional HTTPS counter URL. See ANALYTICS.md before enabling.
  const consentKey='repoready.aggregate.v1'
  const events=['home','readme','profile','board','checklist','chrome','paths','repo_scan','profile_check','board_refresh','paths_check','download']
  const labels=['Home views','README checker views','Profile views','Leaderboard views','Checklist views','Extension page views','Filename checker views','Successful repository scans','Profile checks','Leaderboard refreshes','Filename checks','Extension download clicks']
  const pages={'':'home','index.html':'home','readme-checker.html':'readme','profile.html':'profile','leaderboard.html':'board','open-source-checklist.html':'checklist','chrome-extension.html':'chrome','filename-checker.html':'paths'}
  const day=86400000,key='repoready.activity.v1',permission=key+'.optin'
  const today=()=>Math.floor(Date.now()/day)
  const enabled=()=>localStorage.getItem(permission)==='yes'
  function read(){
    const values=JSON.parse(localStorage.getItem(key)||'{}')
    return Object.fromEntries(Object.entries(values).filter(([d])=>Number(d)>today()-7&&Number(d)<=today()))
  }
  window.rrCount=function(event){
    try{
      if(!events.includes(event))return
      if(endpoint && localStorage.getItem(consentKey)===endpoint && navigator.globalPrivacyControl!==true && navigator.doNotTrack!=='1'){
        fetch(endpoint,{method:'POST',headers:{'Content-Type':'text/plain'},body:event,credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',keepalive:true}).catch(()=>{})
      }
      if(!enabled())return
      const values=read(),d=today()
      const bucket=values[d]||={}
      bucket[event]=(bucket[event]||0)+1
      localStorage.setItem(key,JSON.stringify(values))
    }catch{}
  }
  const page=pages[location.pathname.split('/').pop()]
  if(page)window.rrCount(page)
  document.querySelector('[download]')?.addEventListener('click',()=>window.rrCount('download'))
  const toggle=document.querySelector('#toggleCount')
  if(!toggle)return
  const share=document.querySelector('#aggregate')
  if(endpoint){
    share.hidden=false
    const explain=document.querySelector('#aggregateInfo')
    explain.textContent='Optional anonymous totals send only the event category to '+new URL(endpoint).origin+'. The service receives network requests and retains daily totals for 30 days. No URL, name, draft or identifier is included. Browser privacy signals override this choice.'
    const label=()=>{share.textContent=localStorage.getItem(consentKey)===endpoint?'Stop sharing counts':'Allow aggregate event counts'}
    share.onclick=()=>safe(()=>{
      if(localStorage.getItem(consentKey)===endpoint)localStorage.removeItem(consentKey)
      else localStorage.setItem(consentKey,endpoint)
      label()
    })
    try{label()}catch{share.disabled=true}
  }
  const status=document.querySelector('#countStatus')
  document.querySelector('#privacyInfo').textContent='Optional local totals for the last seven UTC days. No names, paths, drafts or links are counted. Local counts stay on this device. These totals do not measure visitors across devices. Repository scan history is separate.'
  function render(){
    const counts=document.querySelector('#counts')
    counts.replaceChildren()
    toggle.textContent=enabled()?'Turn off and erase local counts':'Enable local counts'
    if(!enabled()){status.textContent='Local counting is off.';return}
    status.textContent='Local counting is on.'
    const entries=Object.values(read())
    localStorage.setItem(key,JSON.stringify(read()))
    events.forEach((event,i)=>{
      const p=document.createElement('p')
      p.textContent=labels[i]+' · '+entries.reduce((sum,row)=>sum+(row[event]||0),0)
      counts.append(p)
    })
  }
  function safe(work){
    try{work();render()}catch{status.textContent='Browser storage is unavailable. No counts are being recorded.'}
  }
  toggle.onclick=()=>safe(()=>{
    if(enabled()){localStorage.removeItem(permission);localStorage.removeItem(key)}
    else localStorage.setItem(permission,'yes')
  })
  document.querySelector('#resetCount').onclick=()=>safe(()=>localStorage.removeItem(key))
  safe(()=>{})
})()
