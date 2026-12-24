'use strict'
const form=document.querySelector('#lookup'), output=document.querySelector('#output')
const note=document.querySelector('#message'), field=document.querySelector('#handle')
function item(tag,text,cls){
  const el=document.createElement(tag)
  el.textContent=text
  if(cls)el.className=cls
  return el
}
async function get(path,optional=false){
  const response=await fetch('https://api.github.com/'+path,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(15000)})
  if(optional && response.status===404)return false
  if(!response.ok)throw Error(response.status===404?'Profile unavailable. Check the username.':[403,429].includes(response.status)?'GitHub limited requests. Try again later.':'GitHub could not finish the check.')
  return response.json()
}
form.onsubmit=async e=>{
  e.preventDefault()
  output.replaceChildren()
  const button=form.querySelector('button')
  try{
    const name=username(field.value)
    button.disabled=true
    note.textContent='Checking public GitHub data…'
    const user=await get('users/'+name)
    const login=username(user.login)
    const [repos,readme]=await Promise.all([
      get('users/'+login+'/repos?type=owner&sort=updated&per_page=30').catch(()=>null),
      user.type==='User'?get('repos/'+login+'/'+login+'/readme',true).then(r=>r&&r.size>0).catch(()=>null):null
    ])
    const {checks,originals}=profileHints(user,readme,repos)
    const known=checks.filter(c=>c[1]!=null)
    const head=item('section','','panel')
    head.append(item('div',user.type==='User'?'PUBLIC PROFILE':'PUBLIC ORGANISATION','eyebrow'),item('h2','@'+login),item('p',known.filter(c=>c[1]).length+' of '+known.length+' available signals found · '+user.public_repos+' public repositories'))
    const link=item('a','Share this profile check ↗')
    link.href='profile.html?user='+encodeURIComponent(login)
    head.append(link,item('small',' Copy the link to share. The recipient chooses when to check.'))
    output.append(head)
    const grid=item('div','','tiles')
    for(const [label,state,tip] of checks){
      const card=item('section','','panel')
      card.append(item('div',state==null?'UNAVAILABLE':state?'FOUND':'SUGGESTION',state?'positive':'eyebrow'),item('h3',label),item('p',state==null?'GitHub could not return this check.':state?'Present in the public data.':tip))
      grid.append(card)
    }
    output.append(grid)
    if(originals?.length){
      const list=item('section','','panel')
      list.append(item('h2','Projects to review'),item('p','Showing up to six recently updated original projects. Select one to prepare a repository scan.'))
      for(const r of originals.slice(0,6)){
        const a=item('a',r.name,'project')
        a.href='./?repo='+encodeURIComponent(r.full_name)
        list.append(a,item('p',r.description||'No description yet.'))
      }
      output.append(list)
    }
    note.textContent=repos?'Project hints cover '+originals.length+' non-fork, non-archived projects among '+repos.length+' recent repositories.':'Project details unavailable. Only profile signals are shown.'
    window.rrCount?.('profile_check')
  }catch(err){note.textContent=err.name==='TypeError'||err.name==='TimeoutError'?'Could not reach GitHub. Check your connection and retry.':err.message}
  finally{button.disabled=false}
}
const supplied=new URLSearchParams(location.search).get('user')
if(supplied)try{field.value=username(supplied)}catch{}
