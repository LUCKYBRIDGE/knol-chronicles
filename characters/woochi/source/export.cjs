const fs=require('fs'),{loadImage,createCanvas}=require('@napi-rs/canvas')
const meta=require('../motion.json')
async function main(){
 const atlas=await loadImage('../woochi-combo.png')
 fs.mkdirSync('../runtime',{recursive:true})
 const cells=111,columns=12,rows=10,size=112
 const spec={fps:60,cell:size,origin:[56,98],columns,rows,frameIndexBase:0,
 directions:meta.directions,clips:{combo:[0,77],first:[0,13],second:[14,31],third:[32,77],exitFirst:[78,93],exitSecond:[94,109],idle:[110,110]},
 impact:[9,23,56],timing:'inclusive ranges, zero-based indices'}
 for(let [i,d] of meta.directions.entries()){
  let out=createCanvas(columns*size,rows*size),g=out.getContext('2d')
  for(let j=0;j<cells;j++)g.drawImage(atlas,j*size,i*size,size,size,(j%columns)*size,Math.floor(j/columns)*size,size,size)
  const file='../runtime/'+d+'.png'
  fs.writeFileSync(file,out.toBuffer('image/png'))
  const reread=await loadImage(file)
  const a=createCanvas(size,size).getContext('2d'),b=createCanvas(size,size).getContext('2d')
  for(let j=0;j<cells;j++){
   a.clearRect(0,0,size,size);b.clearRect(0,0,size,size)
   a.drawImage(reread,-(j%columns)*size,-Math.floor(j/columns)*size)
   b.drawImage(atlas,-j*size,-i*size)
   if(!Buffer.from(a.getImageData(0,0,size,size).data).equals(Buffer.from(b.getImageData(0,0,size,size).data)))throw Error('Export mismatch '+d+'/'+j)
  }
 }
 fs.writeFileSync('../runtime/woochi.json',JSON.stringify(spec,null,2))
 console.log('888 cells verified')
}
main()
