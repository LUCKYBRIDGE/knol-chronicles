const {createCanvas,loadImage}=require('@napi-rs/canvas'),fs=require('fs'),motion=require('./motion.cjs')
const directions=['S','SW','W','NW','N','NE','E','SE']
const meta={directions,frame:448,anchor:[224,392],atlasCell:112,atlasAnchor:[56,98],actions:{},impact:{A:10,B:10,C:25},fps:60,combo:{frames:78,impactFrames:[10,24,57],order:["A","B","C"]}}
let col=0
for(const [a,poses] of Object.entries(motion)){
 meta.actions[a]={column:col,durationsMs:poses.map(p=>p[0])}
 col+=poses.length
}
const sheet=createCanvas(col*112,896),c=sheet.getContext('2d')
c.imageSmoothingEnabled=false
async function pack(){
 let index=0
 for(const [i,dir] of directions.entries()){
 for(const [a,{column,durationsMs}] of Object.entries(meta.actions)){
 for(const [j,ms] of durationsMs.entries()){
 let key=dir+'/'+a+'/'+String(j+1).padStart(2,'0')
 let f=await loadImage('../frames/'+key+'.png')
 if(f.width!==448||f.height!==448)throw Error(key)
 c.drawImage(f,(column+j)*112,i*112,112,112)
 let d=c.getImageData((column+j)*112,i*112,112,112).data
 let set=new Set()
 for(let u=0;u<112*112;u++)if(d[u*4+3]){
 if(u%112<1||u%112>110||u<112||u>=112*111)throw Error('edge '+key)
 set.add(u)
 }
 if(set.size<1150)throw Error(key)
 let components=[]
 while(set.size){
 let q=[set.values().next().value];set.delete(q[0])
 for(let u of q)for(let offset of [-113,-112,-111,-1,1,111,112,113])if(set.delete(u+offset))q.push(u+offset)
 components.push(q.length)
 }
 components.sort((a,b)=>b-a)
 if(components[1]>3)console.log('check',key,components.slice(0,3))
 index++
 }
 }
 }
 console.log(index,'frames')
 fs.writeFileSync('../woochi-combo.png',sheet.toBuffer('image/png'))
 fs.writeFileSync('../motion.json',JSON.stringify(meta,null,2))
}
pack()
