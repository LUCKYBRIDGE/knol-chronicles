const rig=require('./rig.cjs'),motion=require('./dynamics.cjs')(require('./motion.cjs'))
const {bones:b,checks:limits}=require('./actor.json'),fs=require('fs')
const dist=(a,b)=>Math.hypot(...a.map((x,k)=>x-b[k]))
const frames=[...motion.A,...motion.B,...motion.C,...motion.R1,...motion.R2,...motion.Idle]
let peak={},rows=[],bonesChecked=0
function track(id,d,max,frame){
 if(!Number.isFinite(d)||d>max)throw Error([id,frame,d,'limit',max].join(' '))
 if(!peak[id]||peak[id].value<d)peak[id]={value:+d.toFixed(6),frame}
}
for(let n=0;n<frames.length;n++){
 const p=frames[n],r=rig(p)
 const previous=frames[n===0?110:n===78?13:n===94?31:n-1]
 const last=rig(previous)
 const f=n+1
 track('head',dist(r.head,last.head),limits.maxHeadJump,f)
 track('shoulderYaw',Math.abs(p[3]-previous[3]),limits.maxTurn,f)
 track('rearPlant',dist(r.legs[0][2],[-b.stance,0,0]),limits.epsilon,f)
 if(p[14]===0&&previous[14]===0)track('footDrift',dist(r.legs[1][2],last.legs[1][2]),limits.epsilon,f)
 for(const part of ['arms','legs'])for(const [i,bones] of r[part].entries()){
 const arm=part==='arms'
 for(let j=1;j<=2;j++){
  const expected=(arm?[0,b.upper,b.fore]:[0,b.thigh,b.shin])[j]
  track('boneError',Math.abs(dist(bones[j-1],bones[j])-expected),limits.epsilon,f)
  const key=arm?j===2?'Hand':'Elbow':j===2?'Foot':'Knee'
  track(key+i,dist(bones[j],last[part][i][j]),limits['max'+key+'Jump']??4,f)
  bonesChecked++
 }
 }
 if(!JSON.stringify(p.fx).includes('null'))rows.push({arms:r.arms,legs:r.legs,neck:r.neck,base:r.base,hip:p.drive[2],shoulder:p[3]})
 else throw Error('Invalid cloth geometry '+n)
}
fs.writeFileSync('../skeleton.json',JSON.stringify(rows,(k,v)=>typeof v==='number'?+v.toFixed(4):v))
fs.writeFileSync('../checks.json',JSON.stringify({poses:rows.length,bonesChecked,peak},null,2))
console.log(peak)
