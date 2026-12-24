// Run with node package-action.js <new-directory> to stage an Action-only repository.
const fs=require('node:fs')
const path=require('node:path')
const dir=process.argv[2]
if(!dir) throw Error('Supply a new directory name')
fs.mkdirSync(dir)
for(const file of ['action.yml','action.js','scanner.js','LICENSE','action.test.js','scanner.test.js']){
  fs.copyFileSync(path.join(__dirname,file),path.join(dir,file))
}
const readme=fs.readFileSync(path.join(__dirname,'README.md'),'utf8')
const usage=readme.split('## GitHub Action')[1].split('## Automatic badge')[0]
fs.writeFileSync(path.join(dir,'README.md'),'# RepoReady repository checklist\n\n[Try the browser checker](https://ozgungul09.github.io/RepoReady/) · MIT\n\nThe example uses the existing public release of the action.\n'+usage)
