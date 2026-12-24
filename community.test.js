const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const vm=require('node:vm')
const src=fs.readFileSync('community.js','utf8')
const site='https://ozgungul09.github.io/RepoReady/'
function simulate(writeText,url){
  const nodes={'[data-copy-tool]':{},'[data-link-fallback]':{hidden:true},'[data-link-input]':{focus(){this.focused=true},select(){this.selected=true}},'[data-share-status]':{}}
  const block={dataset:{shareUrl:url},querySelector(key){return nodes[key]}}
  vm.runInNewContext(src,{navigator:{clipboard:{writeText}},document:{querySelectorAll:()=>[block]}})
  return nodes
}
test('copy shares the fixed public tool URL, never draft input',async()=>{
  for(const suffix of ['','readme-checker.html','profile.html']){
    const copied=[],nodes=simulate(async value=>copied.push(value),site+suffix)
    await nodes['[data-copy-tool]'].onclick()
    assert.deepEqual(copied,[site+suffix])
    assert.equal(nodes['[data-link-fallback]'].hidden,true)
    assert.equal(nodes['[data-share-status]'].textContent,'Tool link copied.')
  }
})
test('clipboard rejection exposes a selectable public URL',async()=>{
  const nodes=simulate(async()=>{throw Error('unavailable')},site)
  await nodes['[data-copy-tool]'].onclick()
  assert.equal(nodes['[data-link-input]'].value,site)
  assert.equal(nodes['[data-link-input]'].selected,true)
  assert.equal(nodes['[data-link-fallback]'].hidden,false)
})
test('community options link to GitHub and share only their own public page',()=>{
  for(const [page,suffix] of [['index.html',''],['readme-checker.html','readme-checker.html'],['profile.html','profile.html']]){
    const html=fs.readFileSync(page,'utf8')
    assert.ok(html.includes('data-share-url="'+site+suffix+'"'))
    assert.ok(html.includes('Star on GitHub'))
    assert.ok(html.includes('Good first issues'))
    assert.ok(html.includes('script src="community.js"'))
  }
})
test('draft next steps only appear when the editor has input',()=>{
  const nodes={}
  for(const key of ['source','matches','suggestions','example','erase','lab','draftNext']) nodes['#'+key]={value:'',hidden:true,focus(){},replaceChildren(){}}
  const document={querySelector:key=>nodes[key],createElement:()=>({})}
  const context=vm.createContext({document,location:{hash:''},TextEncoder})
  vm.runInContext(fs.readFileSync('scanner.js','utf8'),context)
  vm.runInContext(fs.readFileSync('draft.js','utf8'),context)
  assert.equal(nodes['#draftNext'].hidden,true)
  nodes['#example'].onclick()
  assert.equal(nodes['#draftNext'].hidden,false)
  nodes['#erase'].onclick()
  assert.equal(nodes['#draftNext'].hidden,true)
})
