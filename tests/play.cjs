// node tests/play.cjs [preview.png]  (preview requires @napi-rs/canvas)
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const preview=process.argv[2]
const renderer=preview?require('@napi-rs/canvas'):null
if(renderer&&fs.existsSync('/usr/share/fonts/opentype/noto'))renderer.GlobalFonts.loadFontsFromDir("/usr/share/fonts/opentype/noto")
const stub=new Proxy({},{get:()=>()=>stub})
const makeCanvas=()=>renderer?renderer.createCanvas(1100,660):{getContext:()=>stub}
const store=new Map()
function load(width,height){
 const canvas=makeCanvas()
 Object.assign(canvas,{clientWidth:width,clientHeight:height})
 const elements={canvas,output:{}}
 const ctx=vm.createContext({
  Path2D:renderer?.Path2D??class{},devicePixelRatio:1,
  document:{querySelector:q=>elements[q],createElement:makeCanvas,getElementById:q=>elements[q]??={}},
  localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)},requestAnimationFrame:()=>{}
 })
 const run=code=>vm.runInContext(code,ctx)
 for(const [,file] of fs.readFileSync('index.html','utf8').matchAll(/script src="([^"]+)"/g))run(fs.readFileSync(file,'utf8'))
 run('frame(20)')
 if(preview&&width===1100)fs.writeFileSync(preview,canvas.toBuffer('image/png'))
 return run
}
let run=load(1100,660)
run('el("act").onclick(); for(let i=0;i<80;i++)update(.05)')
assert.equal(run('stage'),1)
run('canvas.onpointerdown({offsetX:enemy.x,offsetY:enemy.y-35});for(let i=0;i<90;i++)update(.05);draw()')
assert.equal(run('stage'),2)
run('el("act").onclick();for(let i=0;i<90;i++)update(.05);el("light").onclick();el("coat").onclick();draw()')
assert.equal(run('stage'),3)
run=load(390,506)
assert.ok(run('stage===3 && robe===1 && night'))
run('el("reset").onclick()')
assert.equal(run('stage'),0)
console.log('Quest, reload and reset passed')
