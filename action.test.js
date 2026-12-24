const test=require('node:test')
const assert=require('node:assert/strict')
const {reportFor}=require('./action')
const blob=(name,size=40,mode='100644')=>mode+' blob abc    '+size+'\t'+name+'\0'
test('six path checks pass independently of README hints',()=>{
  const files=['README.md','LICENSE','CONTRIBUTING.md','test/a.js','.github/workflows/check.yml']
  const r=reportFor(args=>args[0]==='ls-tree'?files.map(name=>blob(name)).join(''):'## Kurulum')
  assert.equal(r.score,100)
  assert.equal(r.missing,0)
  assert.match(r.summary,/Setup\*\* — Likely match/)
  assert.match(r.summary,/Usage\*\* — Give/)
})
test('symlinks and oversized README blobs are never read',()=>{
  for(const entry of [blob('README.md',5,'120000'),blob('README.md',512001),'']){
    const r=reportFor(args=>{assert.equal(args[0],'ls-tree');return entry})
    assert.match(r.summary,/No eligible README/)
  }
})
test('untrusted names and text stay out of the summary',()=>{
  const r=reportFor(args=>args[0]==='ls-tree'?blob('README.md')+blob('CON/secret\nname'):'secret')
  assert.doesNotMatch(r.summary,/secret/)
  assert.equal(r.missing,5)
  assert.equal(r.score,17)
})
