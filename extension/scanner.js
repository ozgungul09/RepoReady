function repoName(input) {
  const match = input.trim().match(/^(?:https:\/\/github\.com\/([a-z\d-]+)\/([\w.-]+)\/?(?:[?#].*)?|([a-z\d-]+)\/([\w.-]+)\/?)$/i)
  const owner = match && (match[1] || match[3])
  const repo = match && (match[2] || match[4])
  if (!match || /^\.+$/.test(repo.replace(/\.git$/i,'')) || /^\.git$/i.test(repo))
    throw Error('Enter a public GitHub link or owner/repository. Remove any branch or file path.')
  return owner+'/'+repo.replace(/\.git$/i,'')
}

function inspect(files) {
  const checks = [
    ['Project overview', /^(?:docs\/|\.github\/)?readme(?:\.\w+)?$/i, 'Add README.md explaining what the project does and how to run it.'],
    ['License file', /^(license|licence|copying)(?:[.-].+)?$/i, 'Choose a license you understand and include its terms in LICENSE.'],
    ['Contribution guide', /^(?:docs\/|\.github\/)?contributing(?:\.\w+)?$/i, 'Add CONTRIBUTING.md with steps to set up and submit a change.'],
    ['Test files', /(^|\/)(__tests__|tests?|spec)\/|(^|\/)test_[^/]+$|[._](test|spec)\.\w+$/i, 'Add a test for the main feature, for example app.test.js.'],
    ['GitHub workflows', /^\.github\/workflows\/[^/]+\.ya?ml$/i, 'Consider running tests on each pull request using GitHub Actions.']
  ]
  const rows = checks.map(([label,pattern,tip])=>{
    const path = files.find(file=>pattern.test(file))
    return {label,ok:!!path,detail:path || tip}
  })
  const conflicts=portability(files)
  rows.push({label:'Cross-platform paths',ok:!conflicts.length,detail:conflicts.join('\n') || 'No common Windows name, length, case or Unicode conflicts detected.'})
  return rows
}

function portability(files){
  const seen=new Map(), issues=new Set()
  for(const file of files){
    let path=''
    for(const part of file.split('/')){
      path=path?path+'/'+part:part
      if(/[<>:"\\|?*\x00-\x1f]|[ .]$|^(con|prn|aux|nul|com[1-9¹²³]|lpt[1-9¹²³])(\.|$)/i.test(part))
        issues.add('Windows name — '+path)
      if(part.length>255 || new TextEncoder().encode(part).length>255)
        issues.add('Long component — '+path)
      const key=path.normalize('NFC').toLowerCase()
      if(seen.has(key) && seen.get(key)!==path)
        issues.add('Case or Unicode collision — '+seen.get(key)+' ↔ '+path)
      else seen.set(key,path)
      if(issues.size>=10) return [...issues,'Showing the first ten warnings.']
    }
    if(file.length>=260) issues.add('Legacy Windows path length — '+file)
  }
  return [...issues]
}

// Retain code inside a real setup section, but never interpret its contents as headings.
function setupLines(text){
  const result=[]
  let fence=''
  let example=false
  let inComment=false
  for(const [index,original] of text.split(/\r?\n/).entries()){
    let line=original
    const lineNumber=index+1
    const marker=/^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line)
    if(fence){
      if(marker && marker[1][0]===fence[0] && marker[1].length>=fence.length && !marker[2].trim()) fence=''
      else if(!example) result.push({line,code:true,lineNumber})
      continue
    }
    if(!inComment && marker && (marker[1][0]==='~' || !marker[2].includes('`'))){
      fence=marker[1]
      example=/^(md|markdown)\b/i.test(marker[2].trim())
      continue
    }
    if(inComment){
      const end=line.indexOf('-->')
      if(end<0) continue
      line=line.slice(end+3)
      inComment=false
    }
    line=line.replace(/<!--.*?-->/g,'')
    const comment=line.indexOf('<!--')
    if(comment>=0){
      line=line.slice(0,comment)
      inComment=true
    }
    result.push({line,code:false,lineNumber})
  }
  return result
}

const setupHeading=/^(?:(?:install(?:ation|ing)?|getting started|quick[ -]?start|prerequisites?|run locally|set[ -]?up)(?:\s+(?:guide|instructions|steps))?|kurulum(?:[ \t]+(?:ve|&)[ \t]+kullan[ıiİ]m)?|başlarken)$/iu
const setupWords=/\b(install\w*|getting started|quick ?start|prerequisites|run locally|setup|no installation)\b/i
const setupLink=/(?:\[[^\[\]\n]{1,500}\]\((?:[^()\n]|\([^()\n]*\)){1,2048}\)|\[[^\[\]\n]{1,500}\]\[[^\[\]\n]{1,500}\]|<https?:\/\/[^>\s]+>|https?:\/\/[^\s<>]+)/gi
const pointerWords=new Set('for full more further detailed complete external separate official setup installation install instructions instruction steps documentation docs doc details information guide manual reference page see read refer to follow visit check go click open the a our this below here at on in are is available found please kurulum için bakın belgelere belgeler rehber burada'.split(' '))
function isDocsPointer(value){
  const words=value.toLowerCase().match(/[\p{L}\d]+/gu)||[]
  return words.every(word=>pointerWords.has(word))
}

function setupContent(lines){
  let linkLine=null
  for(const {line,code,lineNumber} of lines){
    let value=line.trim().replace(/^(?:[-+*]|\d+[.)])\s+/, '').trim()
    if(!value || /^(?:[-*_]{3,}|(?:todo|tbd)\b.*|coming soon[.!:]?|placeholder[.!:]?|add setup instructions here[.!:]?|\[[^\[\]]+\]|\[[^\]]+\]:\s*.+)$/i.test(value)) continue
    if(code || /^(?: {4}|\t)\S/.test(line)){
      if(!/^(?:#|\/\/|<!--|\.{3}$)/.test(value)) return {state:'instructions',line:lineNumber}
      continue
    }
    // Badges and images are not an installation guide. Do not fetch or validate links.
    value=value.replace(/!?\[!\[[^\]]*\]\([^)]*\)\]\([^)]*\)|!\[[^\]]*\]\([^)]*\)/g,'').trim()
    const links=value.match(setupLink)
    if(links){
      linkLine??=lineNumber
      value=value.replace(setupLink,' ').trim()
      // A short pointer to separate documentation should be partial, not a full match.
      if(isDocsPointer(value)) continue
    }
    // Recognise content conservatively: a command, a sentence or a short instruction.
    if(!isDocsPointer(value) && /[\p{L}\d]/u.test(value) && (/\s/.test(value.trim()) || /^`[^`]+`$/.test(value))) return {state:'instructions',line:lineNumber}
  }
  return linkLine!==null?{state:'docs',line:linkLine}:{state:'empty',line:null}
}

// A link suggests where to look next. Do not fetch it or assume it contains setup steps.
function linksContributorGuide(tokens){
  const references=new Map(), guides=new Set()
  function isGuide(target){
    const path=target.replace(/^<|>$/g,'').split(/[?#]/,1)[0]
    return /(?:^|\/)contributing\.md$/i.test(path)
  }
  for(const token of tokens){
    if(token.code || /^(?: {4}|\t)/.test(token.line)) continue
    const line=token.line.replace(/`+[^`]*`+/g,'')
    const definition=/^ {0,3}\[([^\]]+)\]:\s*(\S+)/.exec(line)
    if(definition){
      if(isGuide(definition[2])) guides.add(definition[1].toLowerCase())
      continue
    }
    for(const match of line.matchAll(setupLink)){
      const link=match[0]
      if(link[0]!=='[') continue
      const offset=match.index
      if(offset>0 && line[offset-1]==='!') continue
      const target=/^\[[^\]]+\]\(\s*(\S+?)\s*(?:["'][^"']*["'])?\)$/.exec(link)
      if(target && isGuide(target[1])) return token.lineNumber
      const reference=/\]\[([^\]]+)\]$/.exec(link)
      if(reference && !references.has(reference[1].toLowerCase())) references.set(reference[1].toLowerCase(),token.lineNumber)
    }
  }
  for(const [ref,lineNumber] of references) if(guides.has(ref)) return lineNumber
  return null
}

function reviewSetup(text){
  const sections=[], outside=[]
  let active=null
  const tokens=setupLines(text)
  for(let i=0;i<tokens.length;i++){
    const token=tokens[i]
    let heading=!token.code && /^ {0,3}(#{1,6})[ \t]+(.+?)\s*$/.exec(token.line)
    const next=tokens[i+1]
    if(!heading && !token.code && token.line.trim() && next && !next.code && next.lineNumber===token.lineNumber+1){
      const underline=/^ {0,3}(=+|-+)[ \t]*$/.exec(next.line)
      if(underline){ heading=[null,underline[1][0]==='='?'#':'##',token.line.trim()]; i++ }
    }
    if(heading){
      const label=heading[2].replace(/[ \t]+#+[ \t]*$/, '').trim()
      if(active && heading[1].length<=active.level) active=null
      if(setupHeading.test(label.normalize('NFC'))){
        active={level:heading[1].length,label,line:token.lineNumber,lines:[]}
        sections.push(active)
      }
      continue
    }
    if(active) active.lines.push(token)
    else if(!token.code && setupWords.test(token.line)) outside.push(token)
  }
  const candidates=sections.map(s=>{
    const match=setupContent(s.lines)
    return {state:match.state,source:{kind:'heading',heading:s.label,line:s.line,evidenceLine:match.line}}
  })
  // Do not let a casual keyword elsewhere override an explicitly empty or link-only heading.
  if(!sections.length){
    const match=setupContent(outside)
    if(match.state!=='empty') candidates.push({state:match.state,source:{kind:'fallback',line:match.line}})
  }
  const guideLine=linksContributorGuide(tokens)
  const winner=candidates.find(s=>s.state==='instructions')||candidates.find(s=>s.state==='docs')||candidates[0]||
    (guideLine!==null?{state:'guide',source:{kind:'contributing-link',line:guideLine}}:{state:'missing',source:null})
  const {state,source}=winner
  const tips={
    instructions:'Likely setup instructions found. Test them from a fresh checkout.',
    docs:'Partial: links to separate setup docs. Check that the link works and the instructions are complete.',
    empty:'Heading found, no instructions yet. Add the requirements and steps to run the project.',
    guide:'No setup steps detected in this README. Check the linked CONTRIBUTING.md for prerequisites and local instructions.',
    missing:'Explain how to install or open the project. Include prerequisites.'
  }
  // Only recognised heading labels and line numbers are included; never copy arbitrary README prose or commands.
  let location=''
  if(source?.kind==='heading') location=' Source: '+source.heading+' heading (line '+source.line+')'+
    (source.evidenceLine!==null?', '+(state==='docs'?'link':'matched content')+' on line '+source.evidenceLine:'')+'.'
  else if(source?.kind==='fallback') location=' Source: fallback setup-related text (line '+source.line+').'
  else if(source?.kind==='contributing-link') location=' Source: CONTRIBUTING.md link (line '+source.line+').'
  return {label:'Setup',ok:state==='instructions',tip:tips[state],status:state,source,message:tips[state]+location}
}

function readmeReview(text){
  const prose=text.replace(/^(?:```|~~~)[\s\S]*?^(?:```|~~~).*$/gm,'').replace(/<!--[\s\S]*?-->/g,'')
  return [
    ['Project purpose',prose.split('\n').some(line=>/^[\p{L}\d]/u.test(line.trim()) && line.trim().length>=40),'Describe who it helps and what problem it solves in a sentence.'],
    ['Setup',false,''],
    ['Usage',/\b(usage|examples?|how to use|try (it|a|the)|tutorial|demo)\b/i.test(prose),'Give one example input and the expected result.'],
    ['Contributing',/\b(contribut\w*|pull requests?|report a bug)\b/i.test(prose),'Link to the contribution guide or issue tracker.']
  ].map(([label,ok,tip])=>label==='Setup'?reviewSetup(text):({label,ok,tip}))
}

async function scan(name) {
  const res = await fetch('https://api.github.com/repos/'+name+'/git/trees/HEAD?recursive=1',{credentials:'omit',signal:AbortSignal.timeout(20000)})
  if(res.status===404) throw Error('Repository unavailable. Check the spelling and make sure it is public.')
  if([403,429].includes(res.status)) throw Error('GitHub limited access. Try again later or use the sample.')
  if(!res.ok) throw Error('GitHub could not read this project. Check that it contains committed files.')
  const data=await res.json()
  if(data.truncated) throw Error('This project is too large for a complete scan. Try a smaller repository.')
  const blobs=data.tree.filter(item=>item.type==='blob')
  const rows=inspect(blobs.map(item=>item.path))
  if(rows[0].ok){
    const file=blobs.find(entry=>entry.path===rows[0].detail)
    rows.note='README content unavailable. No content rating was assigned.'
    if(file.size>512000 || file.mode==='120000') rows.note='Content review skips symbolic links and READMEs over 500 KB.'
    else if(/^[a-f0-9]{40}$/.test(file.sha)){
      try{
        const response=await fetch('https://api.github.com/repos/'+name+'/git/blobs/'+file.sha,{
          credentials:'omit',headers:{Accept:'application/vnd.github.raw+json'},signal:AbortSignal.timeout(10000)
        })
        if(response.ok){
          rows.review=readmeReview(await response.text())
          rows.note=''
        }
      }catch{ /* Preserve the path results if the second request fails. */ }
    }
  }else rows.note='No README detected. Start with the generated template.'
  return rows
}
if(typeof module!=='undefined') module.exports={repoName,inspect,scan,readmeReview,portability}
