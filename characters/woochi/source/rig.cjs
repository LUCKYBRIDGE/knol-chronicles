const b=require("./actor.json").bones
// Coordinates: actor left, forward, up. All cameras use the same articulated pose.
const {sqrt,hypot,min,max,cos,sin,PI}=Math
const plus=(a,b)=>a.map((x,j)=>x+b[j]), sub=(a,b)=>a.map((x,j)=>x-b[j])
const mul=(a,t)=>a.map(x=>x*t), dot=(a,b)=>a.reduce((s,x,j)=>s+x*b[j],0)
const unit=a=>mul(a,1/hypot(...a)),mix=(a,b,t)=>plus(mul(a,1-t),mul(b,t))
const rad=PI/180
// Two-link analytical IK. The pole indicates the joint's plane.
function solve(root,goal,pole,a,b,arm=false){
 const delta=sub(goal,root),axis=unit(delta),raw=hypot(...delta)
 const start=a+b-3.5
 const d=arm&&raw>start ? start+3.45*(1-Math.exp(-(raw-start)/3.45)):raw
 if(d>=a+b||d<=Math.abs(a-b))throw Error('Unreachable joint '+d)
 const along=(d*d+a*a-b*b)/(2*d)
 const normal=unit(sub(pole,mul(axis,dot(axis,pole))))
 const mid=plus(plus(root,mul(axis,along)),mul(normal,sqrt(a*a-along*along)))
 return [root,mid,plus(root,mul(axis,d))]
}
function rig(p){
 const [,bend,lean,yaw,stride,x,z,h,u,v,w,open,wind,reach,lift]=p
 const [lateral,advance,turn,roll,flutter,tilt]=p.drive
 const py=turn*rad,sy=yaw*rad
 const scale=stride/17
 const base=[lateral,advance,b.pelvisHeight-bend*.79]
 const feet=[[-b.stance,0,0],[b.stance+stride*.15,stride*.90,lift]]
 // Keep the floor contact unchanged if the stance requires a lower pelvis.
 for(const [n,[X,Z,Y]] of feet.entries()){
  const i=n*2-1,dx=X-base[0]-i*b.halfHip*cos(py),dz=Z-base[1]-i*b.halfHip*sin(py)
  base[2]=min(base[2],Y+sqrt((b.thigh+b.shin-.15)**2-dx*dx-dz*dz))
 }
 const spine=unit([-.055*yaw/40+.035*lateral,lean*.026,1])
 const axis=height=>plus(base,mul(spine,height-25))
 function attach(a,b,height,k=1){
   const t=py+(sy-py)*max(0,min(1,(height-25)/16))
   return plus(axis(height),[a*cos(t)-b*sin(t),a*sin(t)+b*cos(t),roll*a/9*min(1,max(0,(height-25)/16))])
 }
 const legs=feet.map((f,n)=>{
  const i=2*n-1
  return solve(attach(i*b.halfHip,0,25),f,[i*.36-sin(py)*.26,1,0],b.thigh,b.shin)
 })
 const right=attach(-b.halfShoulder,0,41),left=attach(b.halfShoulder,0,41)
 const wrist=[x+lateral*.48,z+advance*.19,h+(base[2]-25+bend)*.46]
 const elbowBias=[-.65-.25*cos(sy),-.66,-1]
 // Balance arm: shoulder drives the elbow, the bent forearm trails the swing.
 const swing=reach/14
 const upper=unit([.49+.34*swing,-.20-.63*swing+.19*sin(sy),-.88+.29*swing])
 const elbow=plus(left,mul(upper,b.upper))
 const lower=unit([-.1+.65*swing,1-.98*swing+.15*sin(sy),-.40+.38*swing-.08*sin(sy)])
 const second=plus(elbow,mul(lower,b.fore))
 const arms=[solve(right,wrist,elbowBias,b.upper,b.fore,true),[left,elbow,second]]
 const neck=axis(43),head=plus(neck,[0,.65,-.35])
 return {feet,legs,arms,base,neck,head,py,sy,attach,axis,flutter,tilt,roll}
}
module.exports=rig
