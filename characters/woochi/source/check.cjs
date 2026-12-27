process.chdir(__dirname+'/..')
const fs=require('fs'), assert=require('assert')
const {createCanvas,loadImage}=require('@napi-rs/canvas')
;(async()=>{
let sheet=await loadImage('woochi-combo.png'),a=createCanvas(112,112).getContext('2d'),b=createCanvas(112,112).getContext('2d')
for(let [i,d] of require('../motion.json').directions.entries()){
 let strip=await loadImage('continuous/'+d+'.png')
 for(let j=0;j<78;j++){
 a.clearRect(0,0,112,112);b.clearRect(0,0,112,112)
 a.drawImage(sheet,-j*112,-i*112);b.drawImage(strip,-j%13*112,-Math.floor(j/13)*112)
 assert.deepStrictEqual(a.getImageData(0,0,112,112).data,b.getImageData(0,0,112,112).data)
 }
 for(let k of ['R1/16','R2/16','C/46'])assert(fs.readFileSync('frames/'+d+'/'+k+'.png').equals(fs.readFileSync('frames/'+d+'/Idle/01.png')))
}
console.log('624 matched; 24 returns')
})()
