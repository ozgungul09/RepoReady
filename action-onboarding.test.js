const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const read=file=>fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n')
const marketplace='https://github.com/marketplace/actions/repoready-repository-checklist'
const workflow=read('repoready-advisory.yml').trimEnd()

test('downloadable advisory Action workflow matches README copy',()=>{
  const section=read('README.md').split('## GitHub Action\n')[1].split('## Automatic badge\n')[0]
  const sample=section.match(/```yaml\n([\s\S]*?)\n```/)[1]
  assert.equal(sample,workflow)
  assert.ok(section.includes(marketplace))
  assert.ok(section.includes('https://raw.githubusercontent.com/ozgungul09/RepoReady/main/repoready-advisory.yml'))
})

test('advisory quickstart uses pinned actions and read-only permissions',()=>{
  assert.match(workflow,/^on: \[pull_request, workflow_dispatch\]$/m)
  assert.match(workflow,/^permissions:\n  contents: read$/m)
  assert.match(workflow,/uses: actions\/checkout@[a-f0-9]{40} # v\d+/)
  assert.match(workflow,/uses: ozgungul09\/RepoReady@[a-f0-9]{40} # v\d+\.\d+\.\d+/)
  assert.match(workflow,/persist-credentials: false/)
  assert.doesNotMatch(workflow,/pull_request_target|\bwrite\b|\brun:/)
})

test('site exposes Marketplace and workflow download entry points',()=>{
  const checklist=read('open-source-checklist.html')
  assert.ok(checklist.includes('href="repoready-advisory.yml" download'))
  assert.ok(checklist.includes(marketplace))
  assert.ok(read('index.html').includes(marketplace))
})
