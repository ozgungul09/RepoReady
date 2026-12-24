'use strict'
function username(value){
  const s=value.trim().replace(/^https:\/\/github\.com\/([^/?#]+)\/?$/i,'$1').replace(/^@/,'')
  if(!/^[a-z0-9](?:[a-z0-9-]{0,37}[a-z0-9])?$/i.test(s)||s.includes('--'))
    throw Error('Enter a GitHub username or a link to a profile.')
  return s
}
function profileHints(user,readme,repos){
  const personal=user.type==='User'
  const checks=[
    ['Display name',!!user.name?.trim(),'Consider a display name or a public alias.'],
    ['Bio',!!user.bio?.trim(),'In a sentence, explain what you build and who uses it.'],
    ['Website',!!user.blog?.trim(),'Link a portfolio, demo or project page if you have one.'],
    ['Public work',user.public_repos>0,'Consider sharing a small public example. Keep sensitive projects private.']
  ]
  if(personal)checks.push(['Profile README',readme,'Add a README to a public repository named after your username.'])
  const originals=repos?.filter(r=>!r.fork&&!r.archived)
  if(originals?.length){
    checks.push(['Project descriptions',originals.every(r=>!!r.description?.trim()),'Describe what each featured project does.'])
    checks.push(['Project topics',originals.every(r=>r.topics?.length>0),'Add relevant topics to help people find your work.'])
  }
  return {checks,originals}
}
function ranked(rows){
  const sorted=rows.filter(r=>Number.isFinite(r.score)).sort((a,b)=>b.score-a.score||a.name.localeCompare(b.name))
  let rank=0
  return sorted.map((row,i)=>{
    if(i===0||row.score!==sorted[i-1].score)rank=i+1
    return {...row,rank}
  })
}
if(typeof module!=='undefined')module.exports={username,profileHints,ranked}
