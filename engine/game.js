const el=id=>document.getElementById(id)
let night=false,stage=0,robe=0,pulse=2,until=0,time=0,last=0,zoom=1,left=0,topY=0,target=null
const key='knol-chronicles.joseon.1'
try{
  const s=JSON.parse(localStorage.getItem(key))
  if(tasks[s?.stage]&&robes[s.robe]){stage=s.stage;robe=s.robe;night=!!s.night}
}catch{}

function sync(){
  hero.color=robes[robe]
  el('goal').textContent='◆  '+tasks[stage]
  el('light').textContent=night?'낮으로':'밤으로'
  try{localStorage.setItem(key,JSON.stringify({stage,robe,night}))}catch{say('이 환경에서는 진행을 저장할 수 없어요.')}
}

function say(msg){document.querySelector('output').textContent=msg;until=time+4}

function resize(){
  const d=Math.min(devicePixelRatio,2)
  canvas.width=Math.round(canvas.clientWidth*d);canvas.height=Math.round(canvas.clientHeight*d)
  zoom=Math.max(canvas.width/W,canvas.height/H)
  topY=(H-canvas.height/zoom)*.5
}
const clamp=(v,l,h)=>Math.max(l,Math.min(v,h))

function go(x,y,npc){target={x:clamp(x,85,1015),y:clamp(y,379,483),npc}}

function approach(a){go(a.x+(a.x>hero.x?-54:54),a.y,a)}
canvas.onpointerdown=e=>{
  const x=e.offsetX*canvas.width/canvas.clientWidth/zoom+left,y=e.offsetY*canvas.height/canvas.clientHeight/zoom+topY
  const a=cast.slice(1).find(p=>visible(p)&&Math.hypot(x-p.x,y-p.y+40)<46)
  if(a)approach(a);else go(x,y)
}

function visible(a){return a!==enemy||stage<2}
el('light').onclick=()=>{night=!night;sync()}
el('coat').onclick=()=>{robe=(robe+1)%robes.length;sync()}
el('reset').onclick=()=>{stage=0;target=null;hero.x=hero.home;hero.y=448;say('솔내장에 도착했다.');sync()}
el('prev').onclick=()=>go(hero.x-150,hero.y)
el('next').onclick=()=>go(hero.x+150,hero.y)
el('act').onclick=()=>approach(friend)
el('spell').onclick=()=>{castWind();sync()}
const keys=new Set()
onkeydown=e=>{
  if(e.key.startsWith('Arrow')){e.preventDefault();keys.add(e.key)}
  if(e.code==='Space'&&document.activeElement===document.body){e.preventDefault();el('spell').click()}
}
onkeyup=e=>keys.delete(e.key)
onblur=()=>keys.clear()

function update(dt){
  time+=dt;pulse+=dt
  if(time>until&&document.querySelector('output').textContent)document.querySelector('output').textContent=''
  if(keys.size)go(hero.x+50*(keys.has('ArrowRight')-keys.has('ArrowLeft')),hero.y+50*(keys.has('ArrowDown')-keys.has('ArrowUp')))
  hero.walk=false
  if(target){
    let dx=target.x-hero.x,dy=target.y-hero.y,d=Math.hypot(dx,dy)
    if(d<2){
      const a=target.npc;target=null
      if(a){interact(a);sync()}
    }else{
      let k=Math.min(210*dt/d,1)
      hero.x+=dx*k;hero.y+=dy*k;hero.walk=true;hero.step+=d*k/12
      if(dx)hero.face=Math.sign(dx)
    }
  }
  for(const a of cast.slice(2)){
    let old=a.x
    a.x=a.home+sin(time*.88+a.home)*(a===enemy?23:46)
    a.walk=Math.abs(a.x-old)>dt*5;a.step+=Math.abs(a.x-old)/8;a.face=Math.sign(a.x-old)||1
  }
}

function draw(){
  left=clamp(hero.x-canvas.width/zoom/2,0,W-canvas.width/zoom)
  c.setTransform(zoom,0,0,zoom,-zoom*left,-zoom*topY)
  c.drawImage(scenery,0,0,W,H)
  atmosphere(time,night)
  for(const a of cast.filter(visible).sort((a,b)=>a.y-b.y)){
    actor(a,time)
    if(a===friend||a===enemy||a===hero){
      const y=a.y-99
      box(a.x-26,y,52,21,a===enemy?'#902d24ee':'#182f36eb')
      c.fillStyle='#ffefc2';c.textAlign='center';c.font='bold 14px "Noto Sans CJK KR", sans-serif';c.fillText(a.name,a.x,y+16)
      if(a===[friend,enemy,friend][stage])oval(a.x,y-9+sin(time*5)*3,5,5,'#ffd128')
    }
  }
  if(pulse<.55)local(hero.x,hero.y-25,1,()=>{
    c.globalAlpha=1-pulse/.55
    for(let i=0;i<4;i++){c.beginPath();c.ellipse(0,0,24+pulse*190,12+pulse*86,0,i*PI/2+pulse*10,i*PI/2+pulse*10+1.25);c.strokeStyle='#e7ffff';c.lineWidth=6;c.stroke()}
  })
}

function frame(ms){
  update(Math.min(.05,(ms-last)/1000));last=ms;draw();requestAnimationFrame(frame)
}
onresize=resize;resize();sync();requestAnimationFrame(frame)
