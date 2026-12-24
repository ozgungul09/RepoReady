// Optional self-hosted counter. Run outside any public web directory with Node 24.
'use strict'
const http=require('node:http')
const {DatabaseSync}=require('node:sqlite')
const origin='https://ozgungul09.github.io'
const allowed=new Set(['home','readme','profile','board','checklist','chrome','paths','repo_scan','profile_check','board_refresh','paths_check','download'])
function createCounter(db){
  db.exec('CREATE TABLE IF NOT EXISTS totals (day TEXT,event TEXT,hits INTEGER,PRIMARY KEY(day,event))')
  const add=db.prepare("INSERT INTO totals VALUES(date('now'),?,1) ON CONFLICT(day,event) DO UPDATE SET hits=hits+1")
  const prune=db.prepare("DELETE FROM totals WHERE day<date('now','-29 days')")
  prune.run()
  return http.createServer((req,res)=>{
    const finish=code=>{res.writeHead(code);res.end()}
    if(req.method!=='POST'||req.url!=='/count'||req.headers.origin!==origin)return finish(403)
    res.setHeader('Access-Control-Allow-Origin',origin)
    if(req.headers['content-type']!=='text/plain'||!(Number(req.headers['content-length'])<=32))return finish(400)
    let event=''
    req.setEncoding('utf8')
    req.on('data',part=>{event+=part})
    req.on('end',()=>{
      if(!allowed.has(event))return finish(400)
      try{prune.run();add.run(event);finish(204)}catch{finish(503)}
    })
  })
}
if(require.main===module){
  if(!process.env.RR_DATABASE)throw Error('Set RR_DATABASE to a private SQLite file outside the website')
  const db=new DatabaseSync(process.env.RR_DATABASE)
  const server=createCounter(db)
  if(process.argv.includes('--report')){
    console.table(db.prepare('SELECT * FROM totals ORDER BY day DESC,event').all())
    db.close()
  }else server.listen(Number(process.env.PORT||8787),'127.0.0.1')
}
module.exports={createCounter}
