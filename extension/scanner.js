function repoName(input) {
  const match = input.trim().match(/^(?:https:\/\/github\.com\/)?([a-z\d-]+)\/([\w.-]+)\/?$/i)
  if (!match || /^\.+$/.test(match[2].replace(/\.git$/i,'')) || /^\.git$/i.test(match[2]))
    throw Error('Enter a public GitHub link or owner/repository. Remove any branch or file path.')
  return match[1]+'/'+match[2].replace(/\.git$/i,'')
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

function hasTurkishSetupHeading(text){
  let fence=''
  let inComment=false
  for(let line of text.split(/\r?\n/)){
    const marker=/^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line)
    if(fence){
      if(marker && marker[1][0]===fence[0] && marker[1].length>=fence.length && !marker[2].trim()) fence=''
      continue
    }
    if(!inComment && marker && (marker[1][0]==='~' || !marker[2].includes('`'))){
      fence=marker[1]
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
    if(/^ {0,3}#{1,6}[ \t]+(?:kurulum|başlarken)(?:[ \t]+#+)?[ \t]*$/iu.test(line)) return true
  }
  return false
}

function readmeReview(text){
  const prose=text.replace(/^(?:```|~~~)[\s\S]*?^(?:```|~~~).*$/gm,'').replace(/<!--[\s\S]*?-->/g,'')
  return [
    ['Project purpose',prose.split('\n').some(line=>/^[\p{L}\d]/u.test(line.trim()) && line.trim().length>=40),'Describe who it helps and what problem it solves in a sentence.'],
    ['Setup',/\b(install\w*|getting started|quick ?start|prerequisites|run locally|setup|no installation)\b/i.test(prose) || hasTurkishSetupHeading(text),'Explain how to install or open the project. Include prerequisites.'],
    ['Usage',/\b(usage|examples?|how to use|try (it|a|the)|tutorial|demo)\b/i.test(prose),'Give one example input and the expected result.'],
    ['Contributing',/\b(contribut\w*|pull requests?|report a bug)\b/i.test(prose),'Link to the contribution guide or issue tracker.']
  ].map(([label,ok,tip])=>({label,ok,tip}))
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
