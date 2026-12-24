'use strict'
const {execFileSync}=require('node:child_process')
const {appendFileSync}=require('node:fs')
const {inspect,readmeReview}=require('./scanner')

function reportFor(run){
  const entries=run(['ls-tree','-rlz','HEAD']).split('\0').filter(Boolean).map(record=>{
    const tab=record.indexOf('\t')
    const [mode,type,id,size]=record.slice(0,tab).split(/ +/)
    return {mode,type,id,size:Number(size),path:record.slice(tab+1)}
  }).filter(e=>e.type==='blob')
  const rows=inspect(entries.map(e=>e.path))
  const missing=rows.filter(r=>!r.ok).length
  const score=Math.round(100*(rows.length-missing)/rows.length)
  const lines=['## RepoReady · '+score+'/100','','Path checks only. README hints are separate.','']
  for(const row of rows){
    // Never interpolate untrusted paths or Markdown into the job summary.
    const advice=row.label==='Cross-platform paths'
      ? 'Review case, Unicode, reserved names and path lengths with RepoReady.'
      : row.detail
    lines.push('- '+(row.ok?'Pass':'Review')+' · **'+row.label+'**'+(row.ok?'':' — '+advice))
  }
  const doc=entries.find(e=>/^(?:docs\/|\.github\/)?readme(?:\.\w+)?$/i.test(e.path))
  lines.push('','### README hints','')
  if(doc && /^100(644|755)$/.test(doc.mode) && doc.size<=512000){
    for(const hint of readmeReview(run(['cat-file','blob',doc.id])))
      lines.push('- **'+hint.label+'** — '+(hint.message || (hint.ok?'Likely match':hint.tip)))
  }else lines.push('No eligible README. Symlinks and files above 512,000 bytes are skipped.')
  lines.push('','[Check a README draft in your browser](https://ozgungul09.github.io/RepoReady/readme-checker.html)','')
  return {score,missing,summary:lines.join('\n')}
}
if(require.main===module){
  const result=reportFor(args=>execFileSync('git',args,{encoding:'utf8',maxBuffer:64*1024*1024}))
  console.log(result.summary)
  if(process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY,result.summary)
  if(process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT,
    'score='+result.score+'\nmissing='+result.missing+'\n')
}
module.exports={reportFor}
