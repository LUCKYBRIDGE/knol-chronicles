const {createCanvas,loadImage}=require('@napi-rs/canvas')
const fs=require('fs'),motion=require('./dynamics.cjs')(require('./motion.cjs')),profile=require('./actor.json')
const dirs=['S','SW','W','NW','N','NE','E','SE']
const {sin,cos,abs,min,max,round,PI,hypot}=Math
const ink='#19172a',dark='#263644',mid='#dbbe99',skin='#ffca93'
const {green,jade,shade,rose,wine,ivory}=profile.garment
let c,heads
function poly(p,f,s=ink,w=1.65){
 c.beginPath();p.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath()
 c.fillStyle=f;c.fill()
 if(s){c.lineWidth=w;c.strokeStyle=s;c.stroke()}
}
function line(p,f,w){
 c.beginPath();p.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y))
 c.strokeStyle=f;c.lineWidth=w;c.stroke()
}
function oval(x,y,a,b,f,s,w=1.4){
 c.beginPath();c.ellipse(x,y,a,b,0,0,PI*2);c.fillStyle=f;c.fill()
 if(s){c.strokeStyle=s;c.lineWidth=w;c.stroke()}
}
function local(x,y,r,fn){c.save();c.translate(x,y);c.rotate(r);fn();c.restore()}
function expression(dir,f,q){
 // Coordinates in head space. All layers are baked into the same image.
 const data=[
 [1.8,-4.4,3,[-2.7,-11.4,1],[6.9,-11.4,-1]],
 [-5.4,-4.4,2.6,[-9.6,-11,1],[-.8,-11,-1]],
 [-11.6,-4.5,1.65,[-10.8,-11.5,-1]],null,null,null,
 [10.4,-4.7,1.5,[10,-11.9,1]],
 [5.4,-4.6,2.5,[1.1,-11.1,1],[9.7,-11.4,-1]]
 ][dir]
 if(!data)return
 const [x,y,width,...eyes]=data
 c.save();c.globalAlpha=min(1,f*1.7)
 oval(x,y,width+.3,1.24,'#ffcd9d')
 if(q>.2){
  oval(x,y,width*.68,.32+.92*q,'#451f2c',ink,.55)
  if(q>.58)line([[x-width*.32,y+.49],[x+width*.32,y+.49]],'#d57963',.78)
 }else line([[x-width*.7,y+.24],[x,y-.18],[x+width*.7,y+.12]],'#462334',1)
 for(const [a,b,side] of eyes){
 const size=dir===0?2.5:1.98
 line([[a-size*side,b-1.04],[a+size*side,b+.83*f]],ink,.72+f*.48)
 }
 c.restore()
}
const rig=require("./rig.cjs")
function render(dir,pose,angle){
 const [ms,bend,lean,twist,stride,x,z,h,u,v,w,open,wind,reach,lift,focus,shout]=pose
 const yaw=dir*PI/4,T=twist*PI/180
 const F=createCanvas(448,448);c=F.getContext('2d');c.scale(4,4);c.lineJoin=c.lineCap='round'
 function proj(a,b,y){return [56+a*cos(yaw)-b*sin(yaw),98-y+.35*(a*sin(yaw)+b*cos(yaw)),a*sin(yaw)+b*cos(yaw)]}
 const {hem,pend,cuffs,ribbons}=pose.fx,R=rig(pose),project=q=>proj(...q),mix=(a,b,k)=>a+(b-a)*k
 function body(a,b,y){return project(R.attach(a,b,y))}
 const center=body(0,0,31),neck=project(R.neck),head=project(R.head)
 const jobs=[]
 function layer(depth,fn){jobs.push({depth,fn})}
 const legs=[]
 for(const i of [-1,1]){
  const [hip,knee,foot]=R.legs[(i+1)/2].map(project)
  layer(-50+foot[2],()=>{
   line([hip,knee,foot],ink,10);line([hip,knee,foot],mid,7)
   const calf=r=>[mix(knee[0],foot[0],r),mix(knee[1],foot[1],r)]
   line([knee,calf(.58)],ink,11.3);line([knee,calf(.58)],mid,8.5)
   line([knee,calf(.49),foot],ivory,5)
   line([calf(.71),calf(.8)],dark,8.4)
   let [fx,fy]=foot,tip=fx-4*sin(yaw)+1.4*i
   const midfoot=(tip+fx)/2
   const shoe=5.45+.7*abs(sin(yaw))
   local(midfoot,fy,-.07*i,()=>{
     oval(0,-.7,shoe,3.25,ivory,ink,1.55)
     oval(0,-1.95,shoe-.18,2.42,'#383042',ink,1.05)
   })
   line([[midfoot-3,fy-1],[midfoot-.5,fy-1.6]],'#746277',.95)
  })
 }
 // Robe panels are swept around the moving waist. Hem trails the hips.
 function cloth(level,angle){
  const [height,rx,rz,k]=[[46,11,7,1],[40,13,8,1],[30,10,7,.72],[20,13,10,.55],[8,17,12,.32]][level]
  const trail=[0,0,.05,.4,1][level]
  const t=[T,T*.8+R.py*.2,R.py,R.py*.85,R.py*.62][level]
  const a=angle+t
  const axis=R.axis(max(25,height)),lag=R.flutter*trail
  const X=axis[0]*(1-.52*trail)-sin(a)*rx+lag*.48
  const Z=axis[1]*(1-.46*trail)+cos(a)*(rz+stride*.22*trail)-abs(lag)*.32
  const Y=(height>=25?axis[2]:height+(R.base[2]-25)*(1-.82*trail))
      +trail*(abs(lag)*.33+1.1*cos(angle*4))+R.roll*(-sin(a))*max(0,(height-27)/18)
  return proj(X+hem[0]*trail*.65,Z+hem[1]*trail*.62,Y+trail*(abs(hem[1])*.38+sin(a*3)*hem[2]))
 }
 layer(0,()=>{
  for(let k=3;k>=0;k--){
   const parts=[]
   for(let i=-16;i<16;i++){
    let a=i*PI/16,b=(i+1)*PI/16,P=[cloth(k,a),cloth(k,b),cloth(k+1,b),cloth(k+1,a)]
    parts.push({P,i,d:P.reduce((s,p)=>s+p[2],0)})
   }
   for(const {P,i} of parts.sort((a,b)=>a.d-b.d)){
    const j=i<0?-1-i:i
    const l=sin((i+.5)*PI/16+yaw+T*.6)
    let f=l<-.52?shade:l<-.04?jade:green
    if(k>=2&&j<3)f=j===2?dark:j===1?mid:ivory
    else if(k>=2&&[5,10,14].includes(j))f=l<0?shade:jade
    poly(P,f,f,.45)
    if(k===3)line([P[2],P[3]],ink,1.9)
   }
   for(const i of [-1,1]){
    const a=i*PI/2-yaw-[T,T*.4+R.py*.6,R.py*.93,R.py*.74][k]
    line([cloth(k,a),cloth(k+1,a)],ink,1.6)
   }
  }
  // Narrow folds converge at the sash and fan out into the moving hem.
  for (const a of [-1.04,-.59,.62,1.05]){
    const angle=a-yaw+.43*R.py
    const surface=(k,d)=>cloth(k,angle+d-R.py+.04*(k-2)*a)
    const b=surface(2,0),m=surface(3,.02),l=surface(4,-.09),r=surface(4,.09)
    if(Math.cos(angle+yaw-.38*R.py)<.21)continue
    poly([b,m,r,[mix(l[0],r[0],.25),mix(l[1],r[1],.25)]],a<0?jade:shade,null)
    line([m,[mix(m[0],l[0],.88),mix(m[1],l[1],.88)]],a<0?'#c3d9b7':green,1)
  }
  // Follow the changing chest radius and wrap the collar across the waist.
  const chestTurn=yaw+T,front=cos(chestTurn)
  const panel=(level,a)=>cloth(level,a-yaw-[T,T*.8+R.py*.2,R.py][level])
  for(const side of [-1,1]){
   const A=a=>panel(1,side*a),B=a=>panel(2,side*a)
   poly([A(1.42),A(.82),B(.2),B(.53)],side<0?'#abd1ac':shade,null)
   poly([A(1.39),B(.64),B(1.18)],side>0?dark:jade,null)
   line([A(1.11),B(.49)],side<0?'#c7dfbd':jade,1)
  }
  if(front>0){
   const lapel=(a,b)=>{line([a,b],dark,5.1);line([a,b],ivory,2.8)}
   const join=body(.3,8.2,35.6)
   if(sin(chestTurn)<.52)lapel(body(-6,6,43),join)
   if(sin(chestTurn)>-.52)lapel(body(6,6,43),body(-3.6,7,30))
  }else{
   line([panel(0,-.54),panel(1,0),panel(0,.54)],jade,1.5)
  }
  const belt=[]
  for(let i=-8;i<=8;i++)belt.push(cloth(2,i*PI/16-yaw-R.py))
  line(belt,ink,5.6);line(belt,wine,3.4);line(belt.slice(1,12),rose,2.3)
  if(cos(yaw+R.py)>.05){
   const p=body(0,8,30,.7)
   for(const i of [-1,1]){
    const strand=ribbons[(i+1)/2].map(project)
    line(strand,ink,3.7);line(strand,i>0?rose:wine,2)
   }
   oval(p[0],p[1],2.7,2.4,rose,ink)
  }
 })
 const g=body(10,3,27,.72)
 layer(g[2]-center[2]>-2?2.5:-3.5,()=>local(g[0],g[1],-(pend[0]*cos(yaw)-pend[1]*sin(yaw))*.14,()=>{
   line([[0,-4],[0,4]],ink,2);oval(0,4,3.6,4,'#c26b15',ink);oval(-.8,3.6,2.3,2.7,'#ffa827')
   oval(0,-.2,2.3,2,'#ef9318',ink,1);oval(-1,3,1,1,'#ffe27e')
 }))
 // Seat the nape at the collar. Balance the projected spine, not the arm twist.
 const root=project(R.base),limit=profile.head.tiltLimit
 const tilt=limit*Math.tanh(((neck[0]-root[0])*.009-sin(yaw)*R.tilt*.003)/limit)
 const [dx,dy]=profile.head.registration[dir]
 layer(-.5,()=>{
  line([body(0,0,40),neck],dark,7)
  line([body(0,0,40),neck],mid,4)
 })
 layer(6,()=>{
  local(head[0],head[1]+1,tilt,()=>{
   c.translate(dx,dy)
   c.drawImage(heads,round(dir%4*443.5),dir<4?0:444,443,443,-profile.head.width/2,-profile.head.top,profile.head.width,profile.head.width)
   if(focus>.18 && !process.env.NOFACE)expression(dir,focus,shout)
  })
 })
 function sleeve(i,chain){
  const [p,e,t]=chain.map(project)
  const [px,py]=p,[ex,ey]=e,[hx,hy]=t
  const baseDepth=.55*p[2]+.45*e[2]-center[2]
  const foreDepth=.46*e[2]+.54*t[2]-center[2]
  const upperZ=baseDepth>0?3.2:-3
  const lowerZ=foreDepth+center[2]>head[2]+4?7:foreDepth>0?5.5:-2
  const X=hx-ex,Y=hy-ey,dist=hypot(X,Y)
  const ux=X/max(.1,dist),uy=Y/max(.1,dist)
  const cuff=[hx-ux*min(dist*.45,3.8),hy-uy*min(dist*.45,3.8)]
  const lag=project(cuffs[(i+1)/2])
  const tail=[ex+X*.18+(lag[0]-56)*.74,ey+Y*.18+7.8-.19*dist+(lag[1]-98)*.73]
  const pt=(a,b,r)=>[mix(a[0],b[0],r),mix(a[1],b[1],r)]
  const shoulder=pt(p,neck,.28)
  const profileView=abs(sin(yaw+T))
  const radius=5.4-.75*profileView
  const gripZ=t[2]>head[2]+3?14:t[2]>center[2]?5.7:-1.1
  const high=[ex-.7,ey-2.5],fold=pt(tail,cuff,.48)
  // Sweep the same fabric from the neckline over the deltoid to the elbow.
  // The inner edge stops at the axilla, leaving the yoke open to the bodice.
  // The armhole is internal to the tunic. Preserve the full outline only
  // outside the chest or where the elbow has crossed in front of it.
  function outline(end){
    const hull=[]
    for(const sign of [-1,1]){
      for(const k of sign<0?[0,1,2]:[2,1,0])
        hull.push(cloth(k,sign*1.57-yaw-[T,T*.8+R.py*.2,R.py][k]))
    }
    const clip=outer=>{
      c.beginPath()
      if(outer)c.rect(-10,-10,135,135)
      hull.forEach(([x,y],j)=>j?c.lineTo(x,y):c.moveTo(x,y))
      c.closePath();c.clip('evenodd')
    }
    c.save();clip(true);sweep(root,p,end,ink,2*radius+2.65);c.restore()
    if(upperZ<0)return
    c.save();clip(false)
    const depth=c.createRadialGradient(root[0],root[1],1,root[0],root[1],14)
    depth.addColorStop(0,jade);depth.addColorStop(.4,shade)
    depth.addColorStop(.78,shade);depth.addColorStop(1,ink)
    sweep(root,p,end,depth,2*radius+2.45)
    c.restore()
  }
  const D=hypot(ex-px,ey-py),dx=(ex-px)/max(.01,D)
  const side=i*cos(yaw+T),outward=side*dx
  const root=pt(shoulder,body(i*6,0,41),.46)
  const underarm=pt(body(i*8.4,0,35.4),[px,py+5.8],.52)
  const crown=[root[0],root[1]-4.7]
  const bend=pt(p,e,.46)
  const across=min(1,max(0,(.24-outward)*1.55))
  const light=side>0?'#93bba2':green
  function sweep(a,b,d,color,width){
   c.beginPath();c.moveTo(a[0],a[1]);c.quadraticCurveTo(b[0],b[1],d[0],d[1])
   c.strokeStyle=color;c.lineWidth=width;c.stroke()
  }
  function upper(edge){
    const end=pt(e,tail,.15)
    const top=[px,py-1.05]
    if(edge){
      outline(end)
      return
    }
    // Extend the existing chest colour through the inside of the shoulder.
    // A soft diagonal fold replaces the closed outline around the joint.
    sweep(root,p,end,jade,2*radius)
    const inside=pt(root,neck,.23)
    const pit=pt(underarm,pt(p,e,.35),.26+.36*across)
    const shadow=pt(bend,tail,.32)
    if(upperZ>0){
      poly([inside,crown,top,shadow,pit,underarm],jade,null)
      sweep(inside,root,pt(p,e,.26),light,6.6)
      poly([underarm,pt(root,p,.45),pit,shadow],jade,null)
      poly([pt(underarm,p,.05),pt(p,e,.23),shadow],shade,null)
    }
    sweep(root,top,high,green,2*radius-2.55)
    const ridge=pt(root,crown,.36)
    sweep(ridge,[px,py-2.15],pt(high,top,.18),'#c5dfbd',1.28)
    poly([pt(p,e,.25),pt(e,tail,.53),pt(high,cuff,.15)],jade,null)
  }
  function lower(edge){
    const path=[e,pt(e,tail,.58),pt(fold,cuff,.16),cuff]
    if(edge){
      line(path,ink,12.4);line([e,cuff],ink,12.6)
      line([tail,fold,cuff],ink,5.6)
      return
    }
    line(path,jade,9.5);line([e,cuff],jade,9.8)
    line([tail,fold,cuff],shade,3)
    line([pt(e,tail,.55),pt(fold,cuff,.16),cuff],jade,7)
    line([high,pt(high,cuff,.56),cuff],green,6.3)
    poly([pt(e,tail,.3),pt(tail,fold,.48),pt(cuff,high,.28)],green,null)
    // A narrowing crease runs down from the wrist as the elbow bends.
    const compression=1-min(1,hypot(hx-px,hy-py)/26)
    const low=pt(e,tail,.86)
    poly([low,pt(low,cuff,.42),pt(cuff,high,.27)],jade,null)
    poly([pt(tail,e,.14),pt(tail,fold,.72),pt(cuff,e,.2+.54*compression)],shade,null)
    line([pt(high,cuff,.06),pt(high,cuff,.71)],'#c5dfbd',1.15)
    // Round the opening continuously as the wrist turns towards the camera.
    const depthRatio=max(0,1-dist/13.5)
    local(...cuff,Math.atan2(Y,X),()=>{
      oval(0,0,1.68+depthRatio*2.85,5.35,ivory,dark,1.05)
      oval(.65,0,.65+depthRatio*2.25,3.8,jade)
    })
  }
  // Wrist and fan share a depth decision, independent of the elbow.
  layer(gripZ,()=>{
    if(i<0)return
    oval(hx,hy,3.5,3.25,skin,ink)
    oval(hx+.3,hy+1.32,2.42,1.16,'#d88e61')
    line([[hx-1.7,hy-.6],[hx-.4,hy-1.45]],'#ffe0ae',1)
  })
  // Only split when the foremost part must cross the face or trunk.
  // In both passes keep the inner elbow free of circular contour lines.
  const plane=z=>z<0?-1:z>6?1:0
  function bridge(){
    line([pt(p,e,.66),e,pt(e,cuff,.35)],jade,8.3)
    line([pt([px-.6,py-.8],high,.69),high,pt(high,cuff,.38)],green,5.8)
  }
  if(plane(upperZ)===plane(lowerZ)){
    layer(lowerZ,()=>{upper(true);lower(true);upper(false);bridge();lower(false)})
  }else{
    layer(upperZ,()=>{upper(true);upper(false);if(upperZ>lowerZ)bridge()})
    layer(lowerZ,()=>{lower(true);if(lowerZ>upperZ)bridge();lower(false)})
  }
 }
 sleeve(1,R.arms[1])
 sleeve(-1,R.arms[0])
 const hand=project(R.arms[0][2])
 const [hx,hy,depth]=hand
 let fx=u*cos(yaw)-v*sin(yaw),fy=.35*(u*sin(yaw)+v*cos(yaw))-w
 const fLen=hypot(fx,fy)
 const theta=angle,rad=11.4+4.1*min(1,fLen)
 layer(depth>head[2]+3?15:depth>center[2]?5.8:-1,()=>local(hx,hy,theta,()=>{
  const spread=.083+open*1.01
  let points=[]
  for(let j=0;j<=10;j++){
   let a=(j/5-1)*spread
   points.push([rad*cos(a),rad*sin(a)])
  }
  poly([[0,0],...points],ivory,ink,1.65)
  for(let j=0;j<=10;j++){
   const p=points[j],edge=j===0||j===10
   if(open>.1||edge)line([[0,0],p],edge?ink:j%2?mid:'#b49a7f',edge?1.4:.8)
   line([[0,0],[p[0]*.39,p[1]*.39]],ink,1.14)
  }
  if(open<.1){
   poly([[1,-.95],[rad,-1.42],[rad,1.42],[1,.95]],mid,ink,1.3)
   line([[3,0],[rad-1,0]],ivory,.9)
   line([[rad-2,-1],[rad-2,1]],wine,1.25)
 }line([[-3,0],[3,0]],'#643828',2.5)
  oval(0,0,3.5,3.2,skin,ink,1.35)
  oval(-.6,1.45,2.35,1.02,'#d88e61')
  line([[.05,-1.55],[1.52,-.6],[1.12,.72]],'#ad6542',1)
  line([[-1.95,-.65],[-.81,-1.54]],'#ffe7ba',1.1)
 }))
 jobs.sort((a,b)=>a.depth-b.depth).forEach(job=>job.fn())
 return F
}
// Project a direction-aware fan axis and smooth through edge-on foreshortening.
function angles(dir,sequence){
 const yaw=dir*PI/4
 // Shortest wrist travel. Use directional guide for views where projection folds over itself.
 const guide=sequence.map(p=>{
 const [,,,,,x,z,h,u,v,w]=p
 const tx=u*cos(yaw)-v*sin(yaw),up=.35*(u*sin(yaw)+v*cos(yaw))-w
 if(dir===0||dir===4)return Math.atan2(up,tx)
 const side=sin(yaw)>0?-1:1
 const outward=side*(.54+.42*v+.18*abs(u))
 const k=min(1,max(0,(h-43)/10))
 const axis=outward*(1-k)+k*(dir===2||dir===6?side*z/18:dir===7||dir===1?-.76:.76)
 return Math.atan2(up*(1-k)-k,axis)
 })
 for(let i=1;i<guide.length;i++){
 while(guide[i]-guide[i-1]>PI)guide[i]-=PI*2
 while(guide[i]-guide[i-1]<-PI)guide[i]+=PI*2
 }
 const at=i=>guide[min(guide.length-1,max(0,i))]
 const out=guide.map((v,i)=>(at(i-3)+3*at(i-2)+5*at(i-1)+6*v+5*at(i+1)+3*at(i+2)+at(i+3))/24)
 for(let pass=0;pass<2;pass++){
 for(let i=1;i<out.length;i++)out[i]=out[i-1]+max(-.59,min(.59,out[i]-out[i-1]))
 for(let i=out.length-2;i>=0;i--)out[i]=out[i+1]+max(-.59,min(.59,out[i]-out[i+1]))
 }
 return out
}
async function main(){
 heads=await loadImage(profile.head.atlas)
 for(let i=0;i<8;i++){
 if(process.argv[2]&&!process.argv[2].split(',').includes(dirs[i]))continue
 const track=angles(i,[motion.Idle[0],...motion.A,...motion.B,...motion.C]).slice(1)
 const rot={A:track.slice(0,14),B:track.slice(14,32),C:track.slice(32),Idle:angles(i,motion.Idle)}
 for(const [k,source] of [['R1','A'],['R2','B']])rot[k]=angles(i,[...motion[source].slice(-3),...motion[k]]).slice(3)
 for(const [key,seq] of Object.entries(motion)){
 if(process.argv[3]&&!process.argv[3].split(',').includes(key))continue
 let folder='../frames/'+dirs[i]+'/'+key
 fs.mkdirSync(folder,{recursive:true})
 for(let j=0;j<seq.length;j++){
 let F=(j===seq.length-1&&["C","R1","R2"].includes(key)?render(i,motion.Idle[0],rot.Idle[0]):render(i,seq[j],rot[key][j])),ctx=F.getContext('2d'),data=ctx.getImageData(0,0,448,448)
 let pixels=new Uint32Array(data.data.buffer,data.data.byteOffset,448*448);let {data:d}=data,low=448,high=0,left=448,right=0
 let rgba=new Uint8ClampedArray(4)
 for(let y=0;y<448;y+=4)for(let x=0;x<448;x+=4){
 let count=0,R=0,G=0,B=0
 for(let a=0;a<4;a++)for(let b=0;b<4;b++){
   let o=((y+a)*448+x+b)*4,m=d[o+3]
   count+=m;R+=m*d[o];G+=m*d[o+1];B+=m*d[o+2]
 }
 rgba.set([R/count,G/count,B/count,count/16])
 if(rgba[3]>107){rgba[3]=255;low=min(y,low);high=max(y,high);left=min(left,x);right=max(right,x)}
 else rgba.fill(0)
 const color=rgba[0]|rgba[1]<<8|rgba[2]<<16|rgba[3]<<24; for(let a=0;a<4;a++){let start=(y+a)*448+x; pixels.fill(color,start,start+4)}
 }
 if(min(left,444-right,low,444-high)<4)(()=>{throw Error('Clipped sprite '+[dirs[i],key,j+1,left,right,low,high])})()
 ctx.resetTransform();ctx.putImageData(data,0,0)
 fs.writeFileSync(folder+'/'+String(j+1).padStart(2,'0')+'.png',F.toBuffer('image/png'))
 }
 }
 }
}
main()
