const {chromium}=require('playwright-core')
const {pathToFileURL}=require('node:url')
;(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--disable-gpu']})
  try{
    const page=await browser.newPage({offline:true,viewport:{width:390,height:844}})
    const session=await page.context().newCDPSession(page)
    await session.send('Emulation.setCPUThrottlingRate',{rate:4})
    await page.goto(pathToFileURL('solnae-editor.html').href)
    await page.click('#rain');await page.click('#night');await page.click('#play')
    await page.waitForTimeout(1100)
    await page.keyboard.down('ArrowRight')
    console.log(await page.evaluate(async()=>{
      const samples=[],original=Scene.render
      Scene.render=a=>{samples.push(performance.now());return original(a)}
      await new Promise(resolve=>setTimeout(resolve,6000))
      Scene.render=original
      const deltas=samples.slice(1).map((t,i)=>t-samples[i]).sort((a,b)=>a-b)
      return {fps:Math.round(samples.length/6),p95:deltas[Math.floor(deltas.length*.95)],pos:document.querySelector('#coords').textContent}
    }))
  }finally{await browser.close()}
})()
