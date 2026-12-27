const {createCanvas,loadImage}=require('@napi-rs/canvas')
const fs=require('fs')
const meta=require('../motion.json')
async function layout(){
 const img=await loadImage('../woochi-combo.png')
 fs.mkdirSync('../continuous',{recursive:true})
 const out=createCanvas(28*112,32*112),v=out.getContext('2d')
 for(const [i,d] of meta.directions.entries()){
   const strip=createCanvas(13*112,6*112),c=strip.getContext('2d')
   for(let col=0;col<111;col++){
    v.drawImage(img,col*112,i*112,112,112,col%28*112,(i*4+Math.floor(col/28))*112,112,112)
    if(col<78)c.drawImage(img,col*112,i*112,112,112,col%13*112,Math.floor(col/13)*112,112,112)
   }
   fs.writeFileSync('../continuous/'+d+'.png',strip.toBuffer('image/png'))
 }
 fs.writeFileSync('../viewer-atlas.png',out.toBuffer('image/png'))
}
layout()
