const test=require('node:test')
const assert=require('node:assert/strict')
const {drawCard,badgeMarkdown}=require('./sharing')
const {inspect}=require('./scanner')
test('badge uses the documented public workflow',()=>{
  const md=badgeMarkdown('example/project')
  assert.ok(md.includes('example/project/actions/workflows/repoready.yml/badge.svg?event=push'))
  assert.ok(md.endsWith('/actions/workflows/repoready.yml)'))
})
test('scorecard includes six checks but no raw path or draft text',()=>{
  const labels=[]
  const canvas={getContext:()=>({fillRect(){},fillText(t){labels.push(t)}})}
  drawCard(canvas,{name:'one/two',sample:true,date:'2026-12-24T00:00:00Z',score:17,
    rows:inspect(['secret/CON.txt','README.md']),review:[{tip:'private'}]})
  assert.deepEqual([canvas.width,canvas.height],[1200,630])
  assert.equal(labels.filter(t=>t==='PASS'||t==='REVIEW').length,6)
  assert.match(labels.join(' '),/SAMPLE.*2026-12-24.*one.*two.*17/)
  assert.doesNotMatch(labels.join(' '),/secret|private/)
})
