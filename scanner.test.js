const {test}=require('node:test')
const assert=require('node:assert/strict')
const {repoName,inspect,scan}=require('./scanner')
test('link parsing',()=>assert.equal(repoName('https://github.com/a/b.git/'),'a/b'))
test('reject unrelated URLs and traversal',()=>{
  for(const s of ['https://example.org/a/b','a/..','a/b/tree/main']) assert.throws(()=>repoName(s))
})
test('all six checks',()=>assert.ok(inspect(['README.md','LICENSE','docs/contributing.md','src/a.test.js','.github/workflows/test.yml']).every(r=>r.ok)))
test('Windows conflicts in nested folders',()=>{
  for(const s of ['a/con.txt','a:b/c','end.']) assert.equal(inspect([s]).at(-1).ok,false)
})
test('incomplete results are never scored',async t=>{
  t.mock.method(global,'fetch',async()=>Response.json({truncated:true}))
  await assert.rejects(scan('a/b'),/too large/)
})
test('the offline example passes four checks',()=>assert.equal(inspect(['README.md','LICENSE','tests/notes.js']).filter(r=>r.ok).length,4))
test('GitHub limits have a useful explanation',async t=>{
  t.mock.method(global,'fetch',async()=>new Response(null,{status:403}))
  await assert.rejects(scan('a/b'),/limited access/)
})
test('tree folders cannot masquerade as file matches',async t=>{
  t.mock.method(global,'fetch',async()=>Response.json({tree:[{type:'tree',path:'LICENSE'},{type:'blob',path:'docs/README.md'}]}))
  const rows=await scan('a/b')
  assert.equal(rows[0].ok,true)
  assert.equal(rows[1].ok,false)
})

const {readmeReview,portability}=require('./scanner')
test('case, directories and canonical Unicode',()=>{
  for(const files of [['Src/a','src/b'],['A','a'],['café','cafe\u0301'],['a'.repeat(256)],['LPT².txt']]) assert.ok(portability(files).length)
  assert.deepEqual(portability(['src/a','src/b']),[])
})
test('common onboarding hints and comments',()=>{
  assert.equal(readmeReview('<!-- install -->')[1].ok,false)
  assert.ok(readmeReview('This is a helpful project that opens public GitHub projects.\n## Setup\n## Usage\n## Contributing').every(item=>item.ok))
})
test('read the matching README blob and handle failure',async t=>{
  for(const status of [200,403]){
    t.mock.method(global,'fetch',async url=>url.includes('blobs/')?new Response('## Installation',{status}):Response.json({tree:[{type:'blob',path:'README.md',sha:'a'.repeat(40)}]}))
    const rows=await scan('x/y')
    assert.equal(rows[0].ok,true)
    assert.equal(!!rows.review,status===200)
    t.mock.restoreAll()
  }
})

test('oversized README keeps file score without a second request',async t=>{
  const f=t.mock.method(global,'fetch',async()=>Response.json({tree:[{type:'blob',path:'README.md',size:512001,sha:'b'.repeat(40)}]}))
  const rows=await scan('org/project')
  assert.equal(f.mock.callCount(),1)
  assert.match(rows.note,/500 KB/)
})
test('skip example headings in code fences',()=>assert.equal(readmeReview('\x60\x60\x60md\n## Setup\n\x60\x60\x60')[1].ok,false))

test('Turkish setup headings with different casing affect only the setup hint',()=>{
  const baseline=readmeReview('')
  for(const heading of ['## Kurulum','## kurulum','## KURULUM','## Başlarken','## BAŞLARKEN','## başlarken','   ### Başlarken ##\r\n']){
    const review=readmeReview(heading)
    assert.equal(review[1].ok,true,heading)
    assert.deepEqual(review.filter(item=>item.label!=='Setup'),baseline.filter(item=>item.label!=='Setup'))
  }
})

test('Turkish setup words in prose, comments and fenced examples do not qualify',()=>{
  for(const text of [
    'Kurulum hakkında bilgi',
    '## Kurulum notları',
    '<!--\n## Başlarken\n-->',
    '\x60\x60\x60md\n## Kurulum\n\x60\x60\x60',
    '   ~~~~md\n   ## Başlarken\n   ~~~\n   ## Kurulum\n   ~~~~',
    '\x60\x60\x60md\n## Kurulum'
  ]) assert.equal(readmeReview(text)[1].ok,false,text)
})

test('a comment opener inside a code example does not hide a later real heading',()=>{
  const text='\x60\x60\x60text\n<!--\n\x60\x60\x60\n## Kurulum\n<!-- note -->'
  assert.equal(readmeReview(text)[1].ok,true)
})
