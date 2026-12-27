const Scene = (() => {
  const directions=['S','SW','W','NW','N','NE','E','SE']
  const sprites=new Map()
  const MiB=1024*1024
  const smallDevice=navigator.deviceMemory && navigator.deviceMemory<=4
  let spriteLimit=16*MiB,allocated=0
  function release(cache,key){
    const item=cache.get(key)
    if(item instanceof HTMLImageElement){
      allocated-=item.reserved
      item.onload=item.onerror=null
      item.removeAttribute('src')
    }else item.width=item.height=0
    cache.delete(key)
  }
  function trim(bytes){
    while(sprites.size&&allocated+bytes>spriteLimit)release(sprites,sprites.keys().next().value)
  }
  const loadingErrors=new Set()
  function sprite(key){
    if(loadingErrors.has(key))return null
    if(!sprites.has(key)){
      const bytes=4*(key.startsWith('move/')?896*448:1344*1120)
      trim(bytes);allocated+=bytes
      const img=new Image()
      img.reserved=bytes
      img.onerror=()=>{loadingErrors.add(key);release(sprites,key)}
      img.onload=()=>canvas.dispatchEvent(new Event('sprite-ready'))
      img.src=globalThis.embedded?.[key] || (key.startsWith('move/')?key.replace('move/','run/'):'../characters/woochi/runtime/'+key)+'.png'
      sprites.set(key,img)
    }
    const img=sprites.get(key)
    sprites.delete(key);sprites.set(key,img)
    return img
  }
  // Sky, ridges and ground are independent of the editable scene.
  box(0,0,W,H,grad(0,220,'#74b4bf','#ffe4b1'))
  oval(703,69,36,36,'#fff2bf')
  for(let i=0;i<65;i++)oval(rnd()*W,rnd()*125,rnd()*90,1+rnd()*3,'#fff8e142')
  ;['#91b1a5','#6c958b','#3f7369','#295951'].forEach((color,j)=>{
    let h=0
    for(let x=0;x<W;x++){
      h=.89*h+rnd()*4-2
      let y=99+j*29+26*sin(x/78+j*2)+15*cos(x/30+j)+h
      box(x,y,1,235-y,color)
      if(j>1)line(color,2,x,y,x,y-rnd()*12)
    }
  })
  for(let i=0;i<70;i++)tree(rnd()*W,218+rnd()*13,.13+rnd()*.23,rnd()<.23)
  box(0,218,W,318,grad(218,536,'#829548','#a2ae58'))
  for(let i=0;i<2600;i++) oval(rnd()*W,260+rnd()*215,rnd()*38,4+rnd()*12,['#d7a86b','#e9c687','#e6b97a'][i%3])
  for(let i=0;i<4000;i++) oval(rnd()*W,220+rnd()*316,1+rnd()*4,1,rnd()<.5?'#53392329':'#fff4bf63')
  c=canvas.getContext('2d')
  // Keep the distant ridge fixed. Ground tiles move with world coordinates.
  const tiles=new Map()
  function ground(left,width){
    const first=Math.floor(left/W),last=Math.min(width/W-1,Math.floor((left+W-1)/W))
    for(const zone of tiles.keys())if(zone<first-1||zone>last+1)release(tiles,zone)
    for(let zone=first;zone<=last;zone++){
      if(!tiles.has(zone)){
        const tile=document.createElement('canvas')
        tile.width=W;tile.height=H-220
        const ctx=tile.getContext('2d')
        ctx.drawImage(scenery,0,220,W,tile.height,0,0,W,tile.height)
        const old=c;c=ctx;seed=81+zone
        for(let i=0;i<230;i++)oval(10+rnd()*(W-20),rnd()*310,2+rnd()*6,1.5,'#6c492730')
        c=old;tiles.set(zone,tile)
      }
      c.drawImage(tiles.get(zone),zone*W-left,220)
    }
  }
  const trees={}
  for(const type of ['pine','maple']){
    const tmp=document.createElement('canvas');tmp.width=240;tmp.height=225
    const ctx=c;c=tmp.getContext('2d');tree(120,203,1,type==='maple');c=ctx
    trees[type]=tmp
  }
  function drawObject(o,state,k,foot,night){
    const {x,y,id,type}=o,v=220+y*k
    const intact=key=>state.flags(key).includes('shadow')
    if(type==='inn'){
      if(!intact(id+'.roof')){
        for(let i=0;i<58;i++)box(x-99+i*47%184,v-i*19%(128*k)-4,14,8,i%2?'#45555a':'#786451')
      }
      for(const [part,dx] of [['.post',-84],['.right',84]]) if(intact(id+part)){
        box(x+dx-8,v-132,16,130,wood);box(x+dx-6,v-132,4,129,'#be7850')
        box(x+dx-11,v-9,22,10,'#8c8172')
      }
      if(intact(id+'.roof')){
        c.save()
        if(Math.abs(foot[0]-x)<115&&foot[1]<y-54)c.globalAlpha=.55
        c.beginPath();c.rect(x-175,v-243,350,132);c.clip()
        seed=75;house(x,v-19,1.2,'주 막');c.restore()
        for(const dx of [-106,106]){
          line(wood,2,x+dx,v-130,x+dx,v-73)
          oval(x+dx,v-95,10,15,'#be4227');oval(x+dx-2,v-95,6,13,'#ff8b3a')
          for(const h of [-112,-82])box(x+dx-6,v+h,12,4,ink)
          if(!night)continue
          const g=c.createRadialGradient(x+dx,v-95,0,x+dx,v-95,79)
          g.addColorStop(0,'#ffb73ec9');g.addColorStop(1,'#ffac2c00');oval(x+dx,v-95,79,79,g)
        }
      }
    }else if(!intact(id)){
      for(let i=0;i<7;i++)box(x-16+i*9%30,v-3-i*7%12,6,4,wood)
    }else if(trees[type]){
      c.save();if(Math.abs(foot[0]-x)<85&&foot[1]<y)c.globalAlpha=.47
      c.drawImage(trees[type],x-120,v-203);c.restore()
    }else if(type==='jar'){
      oval(x,v-18,17,20,'#412c29');oval(x,v-20,15,16,grad(v-36,v,'#ad6a48','#482e27'))
      oval(x-7,v-23,3,7,'#f5c59982');box(x-13,v-38,26,6,wood);oval(x,v-38,13,4,'#ba8151');oval(x,v-38,10,2,ink)
    }else if(o.vertical){
      const [,w,h]=World.dimensions(o)
      if(type==='fence'){
        for(let i=0;i<=4;i++)box(x-4,v-h*k*i/4-43,8,43,wood)
        for(const d of [16,36])line('#a76b3b',7,x,v-d,x,v-h*k-d)
      }else{
        for(const dx of [-24,18])box(x+dx,v-30,6,30,wood)
        box(x-w/2,v-h*k-30,w,h*k+6,'#b57946')
        for(let i=0;i<12;i++)oval(x-17+i%3*17,v-34-Math.floor(i/3)*h*k/4,7,5,['#965025','#edab30','#749240'][i%3])
      }
    }else if(type==='fence'){
      for(let i=-48;i<=48;i+=24){box(x+i-4,v-46,8,46,wood);box(x+i-3,v-46,3,45,'#be8752')}
      for(let dy of [-37,-16])box(x-56,v+dy,112,7,'#895234')
    }else{
      for(let dx of [-45,38])box(x+dx,v-43,7,43,wood)
      box(x-53,v-45,106,23,'#b57946');box(x-53,v-26,106,6,wood)
      for(let i=0;i<24;i++)oval(x-45+i%8*13,v-46+Math.floor(i/8)*6,6,5,['#965025','#edab30','#749240'][i%3])
    }
  }
  const innCache=new Map()
  function paint(o,state,k,foot,night){
    if(o.type!=='inn')return drawObject(o,state,k,foot,night)
    const fade=Math.abs(foot[0]-o.x)<115&&foot[1]<o.y-54
    const key=[k,night,fade,...['.post','.right','.roof'].map(s=>state.health(o.id+s)>0)].join()
    if(!innCache.has(key)){
      if(innCache.size>=6)release(innCache,innCache.keys().next().value)
      const layer=document.createElement('canvas')
      layer.width=400;layer.height=260
      const display=c;c=layer.getContext('2d')
      c.translate(200-o.x,240-o.y*k)
      drawObject(o,state,k,foot,night)
      c=display;innCache.set(key,layer)
    }
    c.drawImage(innCache.get(key),o.x-200,o.y*k-240)
  }
  let narrow=matchMedia('(max-width: 600px)')
  function render(a){
    const {k,model,session,foot,selected,playing,night,quality,tick,face,attack,moving}=a
    const {state,nav}=session,{map}=model
    const {objects,list}=model.view(a.left)
    spriteLimit=(quality==='economy'||smallDevice?16:32)*MiB
    trim(0)
    const scale=quality==='economy'&&narrow.matches ? .625 : 1
    if(canvas.width!==W*scale){
      canvas.width=W*scale;canvas.height=H*scale
      c.setTransform(scale,0,0,scale,0,0)
    }
    const Y=y=>220+k*y
    c.drawImage(scenery,0,0,W,H)
    ground(a.left,model.width)
    if(a.grid) {
      for(let x=0;x<=960;x+=16)line('#39251230',1,x,220,x,Y(640))
      for(let y=0;y<=640;y+=16)line('#39251230',1,0,Y(y),960,Y(y))
    }
    c.save();c.translate(-a.left,0)
    for(const p of list){
      const [x,y,w,h]=p.rect,flags=state.flags(p.id)
      if(flags.includes('shadow'))box(x,Y(y),w,h*k,'#33201745')
      if(playing&&a.wet.get(p.id)) {c.globalAlpha=a.wet.get(p.id);box(x,Y(y),w,h*k,'#23577c80');c.globalAlpha=1}
    }
    if(a.route){
      const route=a.session.route
      if(route)line('#fcffe5',3,...[map.spawn,...route].flatMap(([x,y])=>[x,Y(y)]))
    }
    {
      const [x,y]=map.exit,color='#b9402f'
      oval(x,Y(y),15,7,color);oval(x,Y(y),10,4,'#fff8c4')
      line(wood,3,x,Y(y),x,Y(y)-45);box(x,Y(y)-45,30,19,color)
      c.fillStyle='white';c.font='bold 11px sans-serif';c.fillText('도착',x+4,Y(y)-31)
    }
    if(!playing){
      const [x,y]=map.spawn
      oval(x,Y(y),24,8,'#136454');oval(x,Y(y),20,6,'#8ce4c3')
    }
    const actor={y:foot[1],id:''}
    for(const o of [...objects,actor].sort((a,b)=>a.y-b.y||a.id.localeCompare(b.id))){
      if(o!==actor){if(Math.abs(o.x-a.left-480)<680)paint(o,state,k,foot,night);continue}
      const x=foot[0],v=Y(foot[1]),dir=directions[face],frame=attack>=0?attack:110
      oval(x,v,23,6,'#3728215a')
      const img=sprite(dir), walk=moving&&attack<0&&globalThis.gait?.[dir],atlas=walk&&sprite('move/'+dir+'-move')
      if(atlas?.naturalWidth){
        const [u,t,w,h,dx,dy]=walk[tick%walk.length]
        c.drawImage(atlas,u,t,w,h,x-56+dx,v-98+dy,w,h)
      }else if(img?.naturalWidth)c.drawImage(img,frame%12*112,Math.floor(frame/12)*112,112,112,x-56,v-98,112,112)
      if(attack>=0){
        c.beginPath();c.ellipse(x,v,94,94*k,0,0,2*PI);c.strokeStyle='#fff8b5';c.lineWidth=2;c.stroke()
      }
    }
    if(playing)for(const id of a.climate.fire){
      const {x,y}=a.climate.fuels.get(id)
      if(x<a.left-40||x>a.left+1000)continue
      const rise=24+6*sin(tick*.25+x)
      oval(x,Y(y)-rise,14,rise,'#d83c16de')
      oval(x+a.wind*3,Y(y)-18,8,17,'#ffde60')
    }
    c.restore()
    if(night)box(0,0,W,H,'#10235378')
    const fx=state.visuals(quality,0)
    if(fx.drops){
      box(0,0,W,H,'#28475d26')
      c.beginPath()
      for(let i=0;i<fx.drops;i++){
        const x=((i*337+tick*1.4*a.wind)%W+W)%W,v=(i*173+tick*7)%H
        if(v>=220&&nav.covered(x+a.left,(v-220)/k))continue
        c.moveTo(x-3*a.wind,v-15);c.lineTo(x,v)
      }
      c.strokeStyle='#d4f5ff99';c.lineWidth=1;c.stroke()
    }
    c.save();c.translate(-a.left,0)
    for(const p of list){
      const [x,y,w,h]=p.rect,flags=state.flags(p.id)
      const chosen=!playing&&a.group.has(p.id.split('.')[0])
      if(chosen||(a.solid&&flags.includes('solid'))||(a.cover&&flags.includes('rainCover'))){
        c.strokeStyle=chosen?'#fff9bb':flags.includes('solid')?'#ae311c':'#127a97'
        c.lineWidth=chosen?3:1.5;c.strokeRect(x,Y(y),w,k*h)
      }
    }
    if(a.goal)oval(a.goal[0],Y(a.goal[1]),6,3,'white')
    c.restore()
    return fx.drops
  }
  function memory(){
    let pixels=0
    for(const layer of [scenery,canvas,...tiles.values(),...innCache.values(),...Object.values(trees)])pixels+=layer.width*layer.height
    return {bytes:allocated+pixels*4,spriteBytes:allocated,spriteLimit,tiles:tiles.size,inns:innCache.size}
  }
  document.addEventListener('visibilitychange',()=>{
    if(!document.hidden)return
    for(const cache of [sprites,tiles,innCache])for(const key of cache.keys())release(cache,key)
  })
  return {render,memory}
})()
