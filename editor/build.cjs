// node editor/build.cjs [map.json] — no external requests in the resulting HTML.
const fs=require('node:fs'),path=require('node:path')
const World=require('../engine/world/map.js')
const read=file=>fs.readFileSync(path.join(__dirname,file),'utf8')
const runtime='../characters/woochi/runtime/'
const spec=JSON.parse(read(runtime+'woochi.json'))
const embedded={}
function pack(key){
  const data=fs.readFileSync(path.join(__dirname,(key.startsWith('move/')?key.replace('move/','run/'):runtime+key)+'.png'))
  const width=data.readUInt32BE(16),height=data.readUInt32BE(20)
  embedded[key]='data:image/png;base64,'+data.toString('base64')
  return [width,height]
}
for(const dir of spec.directions){
  const [w,h]=pack(dir)
  if(w!==112*12||h<112*10)throw Error(dir+' attack sheet')
  const [rw,rh]=pack('move/'+dir+'-move')
  if(rw!==896||rh!==448)throw Error(dir+' run sheet')
}
const initialMap=process.argv[2]?World.build(JSON.parse(fs.readFileSync(process.argv[2],'utf8'))).map:null
World.build(World.sample)
const json=value=>JSON.stringify(value).replaceAll('<','\\u003c')
const resources='globalThis.embedded='+json(embedded)+';'
const html=read('index.html').replace('globalThis.initialMap=null',()=> 'globalThis.initialMap='+json(initialMap)).replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+read('style.css')+'</style>')
  .replace(/<script src="([^"]+)"><\/script>/g,(_,file)=>'<script>\n'+(file==='gait.js'?resources+read(file):read(file))+'\n</script>')
const name=initialMap?'solnae-play.html':'solnae-editor.html'
fs.writeFileSync(path.join(__dirname,'..',name),html)
console.log(name,Buffer.byteLength(html),'bytes')
