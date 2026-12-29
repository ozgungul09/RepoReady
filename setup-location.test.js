const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const vm=require('node:vm')
const main=require('./scanner').readmeReview
const extension=require('./extension/scanner').readmeReview
const {reportFor}=require('./action')

function setup(text){
  const hint=main(text)[1]
  assert.deepEqual(extension(text)[1],hint)
  return hint
}
test('source lines refer to the original README including CRLF, blank lines, comments and fences',()=>{
  const text='\r\n<!--\r\n## Setup\r\n-->\r\n~~~md\r\n## Setup\r\n~~~\r\n## Quick Start\r\n\r\n~~~sh\r\nnpm ci\r\n~~~'
  const hint=setup(text)
  assert.equal(hint.status,'instructions')
  assert.deepEqual(hint.source,{kind:'heading',heading:'Quick Start',line:8,evidenceLine:11})
  assert.match(hint.message,/Quick Start heading \(line 8\), matched content on line 11/)
})
test('Setext headings, nested steps, empty headings and docs links retain their locations',()=>{
  assert.deepEqual(setup('Setup\n-----\n### Dependencies\nNode.js 24').source,{kind:'heading',heading:'Setup',line:1,evidenceLine:4})
  assert.deepEqual(setup('# Project\n\n## Setup').source,{kind:'heading',heading:'Setup',line:3,evidenceLine:null})
  const docs=setup('## Setup\n\n[Guide](docs/setup.md)')
  assert.equal(docs.status,'docs')
  assert.deepEqual(docs.source,{kind:'heading',heading:'Setup',line:1,evidenceLine:3})
  assert.match(docs.message,/link on line 3/)
})
test('winning hint points to the winning section and does not elevate demo headings',()=>{
  const a=setup('## Setup\n[Guide](docs/setup.md)\n## Installation\nRun npm ci.')
  assert.equal(a.status,'instructions')
  assert.deepEqual(a.source,{kind:'heading',heading:'Installation',line:3,evidenceLine:4})
  const demo=setup('## Try it\n~~~sh\nnpm ci\n~~~')
  assert.equal(demo.status,'missing')
  assert.equal(demo.source,null)
  assert.equal(setup('No installation required.\n## Setup').source.line,2)
})
test('fallback text and contributor guide links are separately attributed without echoing content',()=>{
  const fallback=setup('# Project\n\nNo installation required. PRIVATE-TEST-TEXT')
  assert.deepEqual(fallback.source,{kind:'fallback',line:3})
  assert.match(fallback.message,/fallback setup-related text \(line 3\)/)
  assert.doesNotMatch(fallback.message,/PRIVATE-TEST-TEXT/)
  const guide=setup('# Project\nSee [the guide][help].\n\n[help]: CONTRIBUTING.md#setup')
  assert.equal(guide.status,'guide')
  assert.deepEqual(guide.source,{kind:'contributing-link',line:2})
  assert.match(guide.message,/CONTRIBUTING.md link \(line 2\)/)
})
test('Action summary gives source lines without untrusted commands or changing the path score',()=>{
  const report=text=>reportFor(args=>args[0]==='ls-tree'?'100644 blob abc    50\tREADME.md\0':text)
  const demo=report('## Try it\n~~~sh\nSECRET-EXAMPLE\n~~~')
  const result=report('## Setup\n~~~sh\nSECRET-EXAMPLE\n~~~')
  assert.equal(result.score,demo.score)
  assert.equal(result.missing,demo.missing)
  assert.match(result.summary,/Setup heading \(line 1\), matched content on line 3/)
  assert.doesNotMatch(result.summary,/SECRET-EXAMPLE/)
})
test('draft checker displays actual source line numbers including leading blank lines',()=>{
  const nodes={}
  for(const key of ['source','matches','suggestions','example','erase','lab','draftNext']) nodes['#'+key]={value:'',hidden:true,focus(){},replaceChildren(...els){this.children=els}}
  const context=vm.createContext({document:{querySelector:key=>nodes[key],createElement:()=>({})},location:{hash:''},TextEncoder})
  vm.runInContext(fs.readFileSync('scanner.js','utf8'),context)
  vm.runInContext(fs.readFileSync('draft.js','utf8'),context)
  nodes['#source'].value='\n\n## Setup\nRun npm ci.'
  nodes['#source'].oninput()
  assert.match(nodes['#suggestions'].children[1].textContent,/Setup heading \(line 3\), matched content on line 4/)
  nodes['#source'].value='  \n  '
  nodes['#source'].oninput()
  assert.equal(nodes['#suggestions'].children.length,0)
})
