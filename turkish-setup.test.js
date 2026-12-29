const {test}=require('node:test')
const assert=require('node:assert/strict')
const main=require('./scanner').readmeReview
const extension=require('./extension/scanner').readmeReview
const {reportFor}=require('./action')

function setup(text){
  const hint=main(text)[1]
  assert.deepEqual(extension(text)[1],hint)
  return hint
}
test('combined Turkish installation and usage headings recognise instructions, preserve source lines and do not change other hints',()=>{
  const headings=['Kurulum Ve Kullanım','kurulum ve kullanım','KURULUM VE KULLANIM','Kurulum ve Kullanim','Kurulum & Kullanım','KURULUM VE KULLANİM','Kurulum ve KullanI\u0307m']
  const body='Node.js yükleyin.'
  const baseline=main('## Kurulum\n'+body)
  for(const heading of headings){
    const input='\n## '+heading+'\n'+body
    const hint=setup(input)
    assert.equal(hint.status,'instructions',heading)
    assert.deepEqual(hint.source,{kind:'heading',heading,line:2,evidenceLine:3})
    assert.deepEqual(main(input).filter(row=>row.label!=='Setup'),baseline.filter(row=>row.label!=='Setup'))
  }
  assert.equal(setup('Kurulum Ve Kullanım\r\n---\r\n'+body).status,'instructions')
})
test('combined Turkish heading alone, docs link or misleading example is not complete setup',()=>{
  for(const text of ['# Kurulum Ve Kullanım','# Kurulum Ve Kullanım\n\n# Örnek\nNode.js yükleyin.']){
    assert.equal(setup(text).status,'empty',text)
  }
  assert.equal(setup('# Kurulum Ve Kullanım\n[Rehber](docs/kurulum.md)').status,'docs')
  for(const text of ['# Kullanım\nNode.js yükleyin.','# Kurulum Ve Kullanım Notları\nNode.js yükleyin.',
    '~~~md\n# Kurulum Ve Kullanım\nNode.js yükleyin.\n~~~','<!--\n# Kurulum Ve Kullanım\nNode.js yükleyin.\n-->']){
    assert.equal(setup(text).status,'missing',text)
  }
})
test('Action reports the combined heading evidence without altering the file score or copying commands',()=>{
  const report=text=>reportFor(args=>args[0]==='ls-tree'?'100644 blob abc    50\tREADME.md\0':text)
  const plain=report('# Kurulum\nNode.js yükleyin.')
  const combined=report('# Kurulum Ve Kullanım\nNode.js yükleyin.')
  assert.equal(combined.score,plain.score)
  assert.equal(combined.missing,plain.missing)
  assert.match(combined.summary,/Kurulum Ve Kullanım heading \(line 1\), matched content on line 2/)
  assert.doesNotMatch(combined.summary,/Node\.js yükleyin/)
})
test('browser draft renders the original combined heading and line numbers',()=>{
  const fs=require('node:fs'),vm=require('node:vm')
  const nodes={}
  for(const key of ['source','matches','suggestions','example','erase','lab','draftNext']) nodes['#'+key]={value:'',hidden:true,focus(){},replaceChildren(...els){this.children=els}}
  const context=vm.createContext({document:{querySelector:key=>nodes[key],createElement:()=>({})},location:{hash:''},TextEncoder})
  vm.runInContext(fs.readFileSync('scanner.js','utf8'),context)
  vm.runInContext(fs.readFileSync('draft.js','utf8'),context)
  nodes['#source'].value='\n# Kurulum Ve Kullanım\nNode.js yükleyin.'
  nodes['#source'].oninput()
  assert.match(nodes['#suggestions'].children[1].textContent,/Kurulum Ve Kullanım heading \(line 2\), matched content on line 3/)
})
