const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const vm=require('node:vm')
const {portability}=require('./scanner')

function checker(){
  const html=fs.readFileSync('filename-checker.html','utf8')
  const nodes={}
  for(const [,id] of html.matchAll(/id="([^"]+)"/g)){
    nodes['#'+id]={value:'',focus(){},children:[],replaceChildren(){this.children=[]},append(item){this.children.push(item.textContent)}}
  }
  const document={querySelector:key=>nodes[key],createElement:()=>({})}
  vm.runInNewContext(fs.readFileSync('extras.js','utf8'),{document,window:{},portability})
  return nodes
}
test('case demo shows one warning then resolves it without mixing in Windows names',()=>{
  const ui=checker()
  ui['#loadPaths'].onclick()
  assert.equal(ui['#warnings'].children.length,1)
  assert.match(ui['#warnings'].children[0],/collision/)
  assert.equal(ui['#fixPaths'].hidden,false)
  ui['#fixPaths'].onclick()
  assert.equal(ui['#warnings'].children.length,0)
  assert.match(ui['#paths'].value,/docs\/setup.md/)
  assert.equal(ui['#fixPaths'].hidden,true)
  ui['#clearPaths'].onclick()
  assert.equal(ui['#windowsPaths'].disabled,false)
  ui['#windowsPaths'].onclick()
  assert.match(ui['#warnings'].children[0],/Windows name/)
})
test('example controls preserve edits',()=>{
  const ui=checker()
  ui['#loadPaths'].onclick()
  ui['#paths'].value='my-file.md'
  ui['#paths'].oninput()
  assert.equal(ui['#fixPaths'].hidden,true)
  for(const id of ['#windowsPaths','#fixPaths','#loadPaths']) ui[id].onclick()
  assert.equal(ui['#paths'].value,'my-file.md')
})
