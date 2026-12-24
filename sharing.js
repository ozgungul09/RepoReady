'use strict'
function badgeMarkdown(name){
  return '[![RepoReady checks](https://github.com/'+name+'/actions/workflows/repoready.yml/badge.svg?event=push)](https://github.com/'+name+'/actions/workflows/repoready.yml)'
}

function drawCard(canvas,report){
  canvas.width=1200
  canvas.height=630
  const c=canvas.getContext('2d')
  const ink='#15162c',paper='#f5f5ff',accent='#bcb6ff'
  function write(text,x,y,size,color=paper,weight=500,width=1050){
    c.fillStyle=color
    c.font=weight+' '+size+'px Arial, sans-serif'
    c.fillText(text,x,y,width)
  }
  c.fillStyle=ink
  c.fillRect(0,0,1200,630)
  write('RepoReady',64,83,36,accent,700)
  write((report.sample?'SAMPLE   /   ':'')+report.date.slice(0,10)+' UTC',820,79,24,accent,600,318)
  const parts=report.name.split('/')
  write(parts[0]+' /',64,154,30,'#c1c7de')
  write(parts[1],64,220,56,paper,700)
  write(String(report.score),64,406,145,paper,700)
  write('out of 100  ·  path checks',70,462,29,accent)
  report.rows.forEach((row,i)=>{
    const x=540,y=286+42*i
    c.fillStyle=row.ok?'#74eac3':'#ffca87'
    c.fillRect(x,y-18,6,22)
    write(row.label,x+22,y,25,paper,500,360)
    write(row.ok?'PASS':'REVIEW',1000,y,20,row.ok?'#74eac3':'#ffca87',700)
  })
  c.fillStyle='#393952'
  c.fillRect(64,546,1072,2)
  write('ozgungul09.github.io/RepoReady',64,596,24,accent,600)
  write('Filename checks only',892,596,22,'#c1c7de')
}
if(typeof module!=='undefined')module.exports={badgeMarkdown,drawCard}
