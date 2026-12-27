// Deterministic 300 Hz secondary-motion pass. All data are discarded after export.
const cfg=require('./actor.json').fabric,rig=require('./rig.cjs')
const {sin,cos,min,max,hypot}=Math
const add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),scale=(a,t)=>a.map(x=>x*t)
const mix=(a,b,k)=>add(a,scale(sub(b,a),k))
const clamp=(x,a,b)=>max(a,min(b,x))
const bound=(v,cap)=>scale(v,min(1,cap/max(.001,hypot(...v))))
function spring(x,v,target,k,d,dt){
 const rate=add(scale(v,Math.exp(-d*dt)),scale(sub(target,x),k*dt))
 return [add(x,scale(rate,dt)),rate]
}
// A pair of soft chains follows the sash knot, with segment projection and robe clearance.
function restPoint(R,i,j){
 const depth=14*j/cfg.sashLinks
 return R.attach(i*(1+depth*.19),8+depth*.33,30-depth*(1-i*.095))
}
function step(state,p,envelope){
 const R=rig(p),dt=1/cfg.substeps,prev=state.base??R.base
 const delta=sub(R.base,prev)
 const acc=sub(delta,state.delta??delta)
 const turn=R.py-(state.turn??R.py)
 const force=bound(add(scale(delta,-.44),scale(acc,-1.2)),3)
 state.delta=delta;state.base=R.base;state.turn=R.py
 const solve=(key,target,k,d,limit)=>{
  let [x,v]=state[key]??[target,[0,0,0]]
  for(let j=0;j<cfg.substeps;j++)[x,v]=spring(x,v,target,k,d,dt)
  state[key]=[x,v]
  return scale(bound(x,limit),envelope)
 }
 const pend=solve('weight',[force[0]*2+turn*10,force[1]*2,0],cfg.pendantSpring,.36,3.4)
 const hem=solve('hem',[force[0]*4+turn*18,force[1]*3,turn*1.7],cfg.hemSpring,.54,6)
 const cuffs=R.arms.map((chain,i)=>{
  const elbow=mix(chain[1],chain[2],.32),dv=sub(elbow,state['el'+i]??elbow)
  state['el'+i]=elbow
  return solve('cuff'+i,scale(dv,-1.25),cfg.sleeveSpring,.59,4.4)
 })
 const ribbons=[-1,1].map((side,index)=>{
  let key='ribbon'+index
  const target=Array.from({length:cfg.sashLinks+1},(_,j)=>restPoint(R,side,j))
  let links=state[key]??target.map(x=>({x,v:[0,0,0]}))
  const start=links[0].x
  for(let j=1;j<=cfg.substeps;j++){
   const original=links.map(l=>l.x)
   links[0].x=mix(start,target[0],j*dt)
   for(let n=1;n<links.length;n++){
    const l=links[n],goal=add(target[n],scale([R.flutter*.55,0,0],n/cfg.sashLinks))
    l.v=add(scale(l.v,cfg.sashDamping**dt),scale(add(scale(sub(goal,l.x),.16),[0,0,-.46]),dt))
    l.x=add(l.x,scale(l.v,dt))
   }
   for(let it=0;it<4;it++)for(let n=1;n<links.length;n++){
    const l=links[n],a=links[n-1],diff=sub(l.x,a.x)
    const corr=scale(diff,1-(3.06-side*.25)/max(.01,hypot(...diff)))
    const weight=n===1?0:.44
    l.x=sub(l.x,scale(corr,1-weight));a.x=add(a.x,scale(corr,weight))
    l.x[2]=max(l.x[2],5)
    const local=sub(l.x,R.axis(max(l.x[2],25))),normal=[-sin(R.py),cos(R.py),0]
    const gap=7.5+n*.75-(normal[0]*local[0]+normal[1]*local[1])
    if(gap>0)l.x=add(l.x,scale(normal,gap))
   }
   for(let n=1;n<links.length;n++)links[n].v=bound(scale(sub(links[n].x,original[n]),1/dt),6)
  }
  state[key]=links
  return links.map((l,j)=>mix(target[j],l.x,envelope))
 })
 p.fx={pend,hem,cuffs,ribbons}
}
function bake(m){
 step({},m.Idle[0],0)
 const run=(frames,state,finish)=>{
  frames.forEach((p,j)=>{
   const t=finish?clamp((frames.length-j-1)/7,0,1):1
   step(state,p,t*t*(3-2*t))
  })
 }
 const state={}
 run(m.A,state,false);run(m.R1,structuredClone(state),true)
 run(m.B,state,false);run(m.R2,structuredClone(state),true)
 run(m.C,state,true)
 return m
}
module.exports=bake
