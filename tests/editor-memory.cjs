const {chromium}=require('playwright-core')
const {pathToFileURL}=require('node:url')
const {execFileSync}=require('node:child_process')
const assert=require('node:assert/strict')
const World=require('../engine/world/map.js')
const MiB=1048576
const map=structuredClone(World.sample)
map.zones=16
map.objects=[]
map.exit=[15200,400]
for(let i=0;i<1600;i++){
  map.objects.push({...World.sample.objects[1],id:'jar'+i,x:Math.floor(i/100)*960+32+i%10*96,y:48+Math.floor(i%100/10)*32})
}
;(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--disable-gpu']})
  try{
    const host=await browser.newBrowserCDPSession()
    const page=await browser.newPage({offline:true})
    const cdp=await page.context().newCDPSession(page)
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    await page.goto(pathToFileURL(process.argv[2]||'solnae-editor.html').href)
    const results=[]
    async function sample(stage){
      const memory=await page.evaluate(()=>Scene.memory())
      assert(memory.spriteBytes<=memory.spriteLimit&&memory.tiles<=4&&memory.inns<=6)
      const before=await cdp.send('Runtime.getHeapUsage')
      await cdp.send('HeapProfiler.collectGarbage')
      const after=await cdp.send('Runtime.getHeapUsage')
      const row={stage,graphics:Math.round(memory.bytes/MiB),heap:Math.round(before.usedSize/MiB),live:Math.round(after.usedSize/MiB)}
      if(process.platform==='win32'){
        const {processInfo}=await host.send('SystemInfo.getProcessInfo')
        const ids=processInfo.filter(p=>p.type==='renderer').map(p=>p.id).filter(Number.isSafeInteger)
        assert(ids.length)
        const output=execFileSync('powershell.exe',['-NoProfile','-Command',
          '$p=Get-Process -Id '+ids.join(',')+' -ErrorAction SilentlyContinue; ($p | Measure-Object -Sum WorkingSet64).Sum; ($p | Measure-Object -Sum PrivateMemorySize64).Sum'],{encoding:'utf8',windowsHide:true})
        ;[row.workingSet,row.privateCommit]=output.trim().split(/\s+/).map(n=>Math.round(Number(n)/MiB))
      }
      results.push(row);console.log(row)
    }
    await sample('open')
    await page.setInputFiles('#file',{name:'large.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(map))})
    await page.waitForFunction(()=>document.querySelector('#objects').length===1601)
    await page.selectOption('#objects','jar1')
    for(let pass=1;pass<=3;pass++){
      await page.evaluate(async pass=>{
        const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve))
        const hp=document.querySelector('#hp')
        for(let i=0;i<20;i++){
          hp.value=10+pass*20+i;hp.dispatchEvent(new Event('change'));await frame()
        }
        for(const id of ['next','prev'])for(let i=0;i<15;i++){
          document.getElementById(id).click();await frame()
        }
        await frame()
      },pass)
      await sample('round '+pass)
    }
    console.log('MiB · sampled after forced GC except heap')
    console.log(await page.textContent('#memory'))
    assert(results.at(-1).live<=results[1].live+8)
    assert.deepEqual(errors,[])
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
