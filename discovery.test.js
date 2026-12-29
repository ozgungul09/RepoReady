const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const {profileHints,username,ranked}=require('./discovery')
global.repoName=require('./scanner').repoName
const {projectFromTab}=require('./extension/popup')
test('public username inputs reject non-profile links',()=>{
  for(const s of ['jan-doe','@jan-doe','https://github.com/jan-doe/'])assert.equal(username(s),'jan-doe')
  for(const s of ['a--b','x/y','../x','https://github.com.evil/foo','a'.repeat(40)])assert.throws(()=>username(s))
})
test('unavailable README is distinct from missing and forks are excluded',()=>{
  const user={type:'User',public_repos:2}
  const r=profileHints(user,null,[{fork:true},{archived:true},{name:'a',topics:['demo']}])
  assert.equal(r.originals.length,1)
  assert.equal(r.checks.find(c=>c[0]==='Profile README')[1],null)
  assert.equal(profileHints(user,false,null).checks.at(-1)[1],false)
  assert.equal(profileHints({type:'Organization'},null,[]).checks.length,4)
})
test('rank ties, reject unavailable results and include zero',()=>{
  const scores=[0,83,100,100,null].map((score,i)=>({score,name:String(i)}))
  assert.deepEqual(ranked(scores).map(r=>r.rank),[1,1,3,4])
})
test('popup strips branch, query and fragment and rejects non-project tabs',()=>{
  assert.equal(projectFromTab('https://github.com/org/repo/tree/main?foo=x#top'),'org/repo')
  for(const s of ['https://github.com/settings/profile','https://github.com/foo','https://github.com.evil/a/b','http://github.com/a/b','chrome://extensions','https://github.com/a/%2F'])assert.throws(()=>projectFromTab(s))
})
test('popup permissions stay narrowly scoped',()=>{
  const m=require('./extension/manifest.json')
  assert.deepEqual(m.permissions,['activeTab'])
  assert.deepEqual(m.host_permissions,['https://api.github.com/*'])
  assert.equal(m.manifest_version,3)
})
test('local static references resolve and ids are unique',()=>{
  for(const file of fs.readdirSync('.').filter(s=>s.endsWith('.html'))){
    const html=fs.readFileSync(file,'utf8')
    const ids=[...html.matchAll(/ id="([^"]+)"/g)].map(m=>m[1])
    assert.equal(ids.length,new Set(ids).size,file)
    for(const [,target] of html.matchAll(/(?:href|src)="([^"]+)"/g)){
      if(/^(https?:|#|\?)/.test(target))continue
      assert.ok(fs.existsSync(target.split(/[?#]/)[0]),file+' → '+target)
    }
  }
})

test('popup waits for a click, scans the public repo and renders six results',async()=>{
  const vm=require('node:vm'),nodes={},calls=[]
  const context={
    URL,AbortSignal,TextEncoder,
    chrome:{tabs:{query:async()=>[{url:'https://github.com/acme/notes/issues/34?secret=1'}]}},
    document:{
      querySelector:key=>nodes[key]??={children:[],append(el){this.children.push(el)},replaceChildren(){this.children=[]}},
      createElement:()=>({})
    },
    fetch:async(url,options)=>{
      calls.push([url,options.credentials])
      return {ok:true,json:async()=>({tree:[{type:'blob',path:'LICENSE'}]})}
    }
  }
  for(const file of ['scanner.js','popup.js'])await vm.runInNewContext(fs.readFileSync('extension/'+file,'utf8'),context)
  await new Promise(resolve=>setImmediate(resolve))
  assert.equal(calls.length,0)
  await nodes['#run'].onclick()
  assert.deepEqual(calls,[['https://api.github.com/repos/acme/notes/git/trees/HEAD?recursive=1','omit']])
  assert.equal(nodes['#results'].children.length,7)
  assert.match(nodes['#state'].textContent,/2 of 6/)
  assert.equal(nodes['#report'].href,'https://ozgungul09.github.io/RepoReady/?repo=acme%2Fnotes')
})

test('extension uses the same setup status as the website',()=>{
  const main=require('./scanner').readmeReview, extension=require('./extension/scanner').readmeReview
  for(const text of ['## Setup','## Setup\n[Guide](docs/setup.md)','## Setup\nRun npm install.','## Kurulum\nNode.js yükleyin.']){
    assert.deepEqual(extension(text), main(text))
  }
})

test('extension renders a partial setup guide without following its link',async()=>{
  const vm=require('node:vm'),nodes={},calls=[]
  const context={URL,AbortSignal,TextEncoder,
    chrome:{tabs:{query:async()=>[{url:'https://github.com/acme/notes'}]}},
    document:{querySelector:key=>nodes[key]??={children:[],append(el){this.children.push(el)},replaceChildren(){this.children=[]}},createElement:()=>({})},
    fetch:async(url,options)=>{
      calls.push([url,options.credentials]);return url.includes('/trees/')?{ok:true,json:async()=>({tree:[{type:'blob',path:'README.md',sha:'a'.repeat(40)}]})}:{ok:true,text:async()=>'## Setup\n[Guide](https://example.com/setup)'}
    }
  }
  for(const file of ['scanner.js','popup.js'])await vm.runInNewContext(fs.readFileSync('extension/'+file,'utf8'),context)
  await new Promise(resolve=>setImmediate(resolve));await nodes['#run'].onclick()
  assert.equal(calls.length,2);assert.ok(calls.every(([url,credentials])=>url.startsWith('https://api.github.com/')&&credentials==='omit'))
  assert.ok(nodes['#results'].children.some(r=>r.textContent.includes('Partial: links to separate setup docs') && r.textContent.includes('Setup heading (line 1), link on line 2')))
})
