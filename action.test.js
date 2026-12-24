const test=require('node:test')
const assert=require('node:assert/strict')
const {reportFor}=require('./action')
const blob=(name,size=40,mode='100644')=>mode+' blob abc    '+size+'\t'+name+'\0'
test('six path checks pass independently of README hints',()=>{
  const files=['README.md','LICENSE','CONTRIBUTING.md','test/a.js','.github/workflows/check.yml']
  const r=reportFor(args=>args[0]==='ls-tree'?files.map(name=>blob(name)).join(''):'## Kurulum\nNode.js yükleyin.')
  assert.equal(r.score,100)
  assert.equal(r.missing,0)
  assert.match(r.summary,/Setup\*\* — Likely setup instructions found/)
  assert.match(r.summary,/Usage\*\* — Give/)
})
test('action distinguishes an empty heading and linked external guide without changing score',()=>{
  for(const [text,expected] of [['## Setup',/Heading found, no instructions yet/],['## Setup\n[Guide](docs/setup.md)',/Partial: links to separate setup docs/]]){
    const r=reportFor(args=>args[0]==='ls-tree'?blob('README.md'):text)
    assert.equal(r.score,33)
    assert.match(r.summary,expected)
  }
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
