const {test}=require('node:test')
const assert=require('node:assert/strict')
const {readmeReview}=require('./scanner')
const extension=require('./extension/scanner')
const {reportFor}=require('./action')

function setup(text){
  const result=readmeReview(text)[1]
  assert.deepEqual(extension.readmeReview(text)[1],result)
  return result
}

test('a contributor guide is a lead, never proof of setup instructions',()=>{
  for(const text of [
    '| Understand the rules | [CONTRIBUTING.md](CONTRIBUTING.md) |',
    'Read [our guide](./docs/contributing.md#local-checks).',
    '[Guide](https://github.com/org/repo/blob/main/.github/CONTRIBUTING.md?plain=1)',
    '[Guide](<CONTRIBUTING.md> "Contribute")',
    'See [the guide][help].\n\n[help]: CONTRIBUTING.md#setup'
  ]){
    const hint=setup(text)
    assert.equal(hint.status,'guide',text)
    assert.equal(hint.ok,false)
    assert.match(hint.message,/linked CONTRIBUTING.md/)
  }
})

test('ignore examples, images, unlinked mentions and unrelated targets',()=>{
  for(const text of ['CONTRIBUTING.md','[CONTRIBUTING.md](other.md)','[x](NOTCONTRIBUTING.md)',
    '![x](CONTRIBUTING.md)','[x](CONTRIBUTING.md.bak)','[x](other.md?file=CONTRIBUTING.md)',
    '<!-- [x](CONTRIBUTING.md) -->','~~~md\n[x](CONTRIBUTING.md)\n~~~',
    '    [x](CONTRIBUTING.md)','`[x](CONTRIBUTING.md)`','[unused]: CONTRIBUTING.md']){
    assert.equal(setup(text).status,'missing',text)
  }
})

test('explicit setup instructions, docs and empty headings take precedence',()=>{
  const suffix='\n## Contributing\n[Guide](CONTRIBUTING.md)'
  for(const [text,status] of [['## Setup\nRun npm ci.','instructions'],['## Setup','empty'],['## Setup\n[Guide](docs/setup.md)','docs'],['## Kurulum\nNode yükleyin.','instructions']]){
    assert.equal(setup(text+suffix).status,status)
  }
})

test('the Action summary suggests checking the guide without fetching it or changing the score',()=>{
  const report=text=>reportFor(args=>{
    if(args[0]==='ls-tree')return '100644 blob abc    50\tREADME.md\0'
    assert.deepEqual(args,['cat-file','blob','abc'])
    return text
  })
  const a=report('Read our guide'),b=report('[Read our guide](CONTRIBUTING.md)')
  assert.equal(a.score,b.score)
  assert.equal(a.missing,b.missing)
  assert.match(b.summary,/linked CONTRIBUTING.md/)
})
