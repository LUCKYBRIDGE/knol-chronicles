const fs=require('fs'),{execFileSync}=require('child_process')
process.chdir(__dirname)
const run=(s)=>execFileSync(process.execPath,[s+'.cjs'],{stdio:'inherit'})
for(let task of ['verify','render','pack','layout','check','export','view'])run(task)
