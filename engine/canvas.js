// 정적 풍경은 초기화할 때 한 번만 그린다.
const canvas=document.querySelector('canvas'), scenery=document.createElement('canvas')
const backing=typeof sceneryScale==='number'?sceneryScale:2
scenery.width=W*backing; scenery.height=H*backing
let c=scenery.getContext('2d'),seed=81
c.scale(backing,backing)
const {sin,cos,PI}=Math
const rnd=()=> (seed=seed*16807%2147483647)/2147483647

function oval(x,y,w,h,f){
  c.beginPath();c.ellipse(x,y,w,h,0,0,2*PI);c.fillStyle=f;c.fill()
}

function box(x,y,w,h,f){c.fillStyle=f;c.fillRect(x,y,w,h)}

function line(f,w,...p){
  c.beginPath();c.lineCap='round';c.moveTo(p[0],p[1])
  for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1])
  c.lineWidth=w;c.strokeStyle=f;c.stroke()
}

function shape(d,f,s,w=2){
  const path=new Path2D(d)
  if(f){c.fillStyle=f;c.fill(path)}
  if(s){c.strokeStyle=s;c.lineWidth=w;c.stroke(path)}
}

function grad(y,z,a,b){
  const g=c.createLinearGradient(0,y,0,z);g.addColorStop(0,a);g.addColorStop(1,b);return g
}

function local(x,y,s,fn){c.save();c.translate(x,y);c.scale(s,s);fn();c.restore()}
