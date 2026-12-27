(() => {
  const $=id=>document.getElementById(id), {types,profiles,build}=World
  const history=[],future=[],keys=new Set()
  // Store bounded JSON strings rather than retaining entire object graphs.
  const historyLimit=4*1024*1024
  const historyBytes=()=>[history,future].reduce((n,stack)=>n+stack.reduce((sum,item)=>sum+2*item.length,0),0)
  function remember(stack,map){
    stack.push(JSON.stringify(map))
    while(stack.length>80||historyBytes()>historyLimit)stack.shift()
  }
  let source=globalThis.initialMap||structuredClone(World.sample), selected=source.objects[0]?.id||'', tool='select'
  let drag, dirty=true, route=[],destination, arrived=false, dirtyMap=false
  const governor=Climate.governor()
  const a={group:new Set(),left:0,wind:1,playing:false,k:.45,tick:0,face:0,attack:-1,moving:false,wet:new Map()}
  const current=()=>source.objects.find(o=>o.id===selected)
  const note=(s='',bad=false)=>{$('note').textContent=s;$('note').className=bad?'error':''}
  const copy=()=>structuredClone(source)
  const uid=()=>crypto.randomUUID()
  let listVersion=0
  function refresh(){
    $('undo').disabled=!history.length;$('redo').disabled=!future.length
    if($('objects').dataset.version!==String(listVersion)){
      $('objects').dataset.version=listVersion
      $('objects').replaceChildren(new Option('선택 없음',''),...source.objects.map((o,i)=>new Option((i+1)+' · '+types[o.type][0]+(o.locked?' 🔒':''),o.id)))
    }
    const o=current()
    if(!o||!a.group.has(selected))a.group=new Set(o?[selected]:[])
    a.left=Math.min(a.left,a.model.width-960)
    $('zone').textContent=(1+Math.floor(a.left/960))+'/'+(source.zones||1)
    $('prev').disabled=a.left<=0
    $('next').disabled=a.left>=a.model.width-960
    $('extend').disabled=source.zones===16
    $('objects').value=o?.id||''
    $('props').hidden=!o
    $('parts').textContent=''
    if(o){
      $('name').textContent=types[o.type][0]+(a.group.size>1?' 외 '+(a.group.size-1)+'개':'')
      $('turn').hidden=!['stall','fence'].includes(o.type)
      $('turn').disabled=o.locked
      for(const key of ['x','y','hp'])$(key).value=o[key]
      $('locked').checked=o.locked
      for(const key of ['x','y','hp','remove'])$(key).disabled=o.locked
      $('parts').textContent=o.type==='inn'?'왼쪽·오른쪽 기둥 각 '+o.hp+' · 지붕 50. 두 기둥이 모두 있어야 비를 막습니다.':'바닥 '+World.dimensions(o).slice(1,3).join(' × ')+' · 충돌'
    }
    for(const b of $('palette').children)b.setAttribute('aria-pressed',b.value===tool)
    $('help').textContent=a.playing?'바닥 클릭 또는 방향키로 이동 · Space로 주변 공격 · Esc로 편집 복귀. 붕괴한 곳은 통과할 수 없습니다.':'자산을 고르고 바닥을 눌러 배치하세요. Shift+클릭으로 여러 개를 골라 이동·복제하세요. Ctrl+Z로 취소 · Esc로 선택 도구'
    dirty=true
  }
  function install(map,model=build(map,false)){
    const old=a.model?.map.objects
    if(!old||old.length!==map.objects.length||old.some((o,i)=>{
      const p=map.objects[i]
      return o.id!==p.id||o.type!==p.type||o.locked!==p.locked
    }))listVersion++
    a.model=model;a.session=a.model.open();a.session.route=a.session.nav.path(map.spawn,map.exit);a.foot=[...map.spawn]
    a.session.state.setRain(a.rain?1:0);a.climate=Climate.create(a.model,a.session);a.wet=a.climate.wet;route=[];destination=null
    a.attack=-1;a.face=0;a.tick=0;a.moving=false;arrived=false;keys.clear();refresh()
  }
  function commit(next,id=selected){
    let model
    try{model=build(next,false)}catch(e){note(e.message,true);refresh();return false}
    future.length=0;remember(history,source);selected=id;source=next;dirtyMap=true;note();install(source,model);return true
  }
  $('prev').onclick=()=>{a.left-=960;refresh()}
  $('next').onclick=()=>{a.left+=960;refresh()}
  $('extend').onclick=()=>{
    const m=copy();m.zones=(m.zones||1)+1
    a.left=(m.zones-1)*960;m.exit=[a.left+904,400];commit(m,'')
  }
  $('turn').onclick=()=>{
    const m=copy(),o=m.objects.find(p=>p.id===selected)
    o.vertical=!o.vertical
    place(o,o.x,o.y);commit(m)
  }
  function back(from,to){
    if(!from.length||drag)return
    const next=JSON.parse(from.pop());remember(to,source);source=next;dirtyMap=true;note();install(source)
  }
  $('undo').onclick=()=>back(history,future)
  $('redo').onclick=()=>back(future,history)
  $('objects').onchange=e=>{selected=e.target.value;a.group.clear();if(current())a.left=Math.floor(current().x/960)*960;tool='select';refresh()}
  for(const [key,label] of Object.entries({select:'↖  선택 · 이동',...Object.fromEntries(Object.entries(types).map(([k,t])=>[k,'＋ '+t[0]])),spawn:'⚑  출발점',exit:'⚑  도착점'})){
    const button=document.createElement('button');button.textContent=label;button.value=key
    button.onclick=()=>{tool=key;note();refresh()};$('palette').append(button)
  }
  for(const key of ['x','y','hp','locked'])$(key).onchange=e=>{
    const next=copy(),o=next.objects.find(p=>p.id===selected)
    o[key]=key==='locked'?e.target.checked:e.target.valueAsNumber
    commit(next)
  }
  $('remove').onclick=()=>{
    const next=copy()
    next.objects=next.objects.filter(p=>p.locked||!a.group.has(p.id))
    commit(next,'')
  }
  $('clone').onclick=()=>{
    const next=copy(),items=next.objects.filter(o=>a.group.has(o.id))
    const dx=items.some(o=>o.x>a.model.width-170)?-48:48
    const dy=items.some(o=>o.y>580)?-48:48
    const clones=items.map(o=>({...o,id:uid(),locked:false,x:o.x+dx,y:o.y+dy}))
    next.objects.push(...clones)
    if(commit(next,clones[0].id)){a.group=new Set(clones.map(o=>o.id));refresh()}
  }
  $('reset').onclick=()=>commit(structuredClone(World.sample),'o0')
  function checked(map){
    try{return build(map)}catch(e){note(e.message,true);return null}
  }
  // Reuse the pristine shell and embedded scripts, never serialize live form values.
  if(globalThis.embedded){
    const shell=document.querySelector('header').outerHTML+document.querySelector('main').outerHTML
    $('export').hidden=false
    $('export').onclick=()=>{
      if(!checked(source))return
      const level=JSON.stringify(source).replaceAll('<','\\u003c')
      const html=['<!doctype html><html lang="ko">',document.head.outerHTML,'<body>',shell]
      for(const script of document.scripts){
        if(script.id==='level')html.push('<script id="level">globalThis.initialMap='+level+'<\/script>')
        else html.push(script.outerHTML)
      }
      html.push('</body></html>')
      const link=document.createElement('a')
      link.href=URL.createObjectURL(new Blob(html,{type:'text/html;charset=utf-8'}))
      link.download='solnae-play.html';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),5000)
      note('이 맵으로 시작하는 플레이 파일을 만들었습니다.')
    }
  }
  $('save').onclick=()=>{
    if(!checked(source))return
    const link=document.createElement('a')
    link.href=URL.createObjectURL(new Blob([JSON.stringify(source,null,2)],{type:'application/json'}))
    link.download='solnae.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),5000)
    dirtyMap=false;note('경로 검사를 통과했습니다. JSON 다운로드를 요청했습니다.')
  }
  $('load').onclick=()=>$('file').click()
  $('file').onchange=async e=>{
    const file=e.target.files[0];e.target.value=''
    if(!file)return
    try{
      if(file.size>1000000)throw Error('파일이 너무 큽니다.')
      const map=JSON.parse(await file.text())
      if(!a.playing&&checked(map)){commit(map,'');note('맵을 열었습니다.')}
    }catch(e){note('열기 실패 · '+e.message,true)}
  }
  window.addEventListener('beforeunload',e=>{if(dirtyMap){e.preventDefault();e.returnValue=true}})
  function position(e){
    const b=canvas.getBoundingClientRect()
    return [a.left+(e.clientX-b.left)*W/b.width,((e.clientY-b.top)*H/b.height-220)/a.k]
  }
  const clamp=(x,min,max)=>Math.max(min,Math.min(max,x))
  const round=v=>$('snap').checked?Math.round(v/16)*16:Math.round(v)
  function place(o,x,y){
    const [,w,h]=World.dimensions(o);o.x=clamp(round(x),w/2,a.model.width-w/2);o.y=clamp(round(y),h,640)
  }
  canvas.onpointerdown=e=>{
    document.activeElement?.blur()
    if(drag||e.button!==0)return
    const [x,y]=position(e)
    if(a.playing){
      destination=[x,y];route=a.session.nav.path(a.foot,destination)||[]
      note(route.length?'':'이동할 수 없는 위치입니다.',!route.length);return
    }
    const next=copy()
    if(tool==='select'){
      const hit=source.objects.slice().sort((a,b)=>b.y-a.y).find(o=>{
        const [,w,h]=World.dimensions(o),height=o.vertical?h*a.k+45:{inn:220,jar:43,pine:185,maple:185,fence:50,stall:58}[o.type]
        return Math.abs(o.x-x)<=Math.max(18,w/2)&&(o.y-y)*a.k>=-6&&(o.y-y)*a.k<=height
      })
      if(hit&&e.shiftKey){
        if(a.group.has(hit.id))a.group.delete(hit.id);else a.group.add(hit.id)
        selected=[...a.group].at(-1)||'';refresh();return
      }
      selected=hit?.id||'';refresh();note()
      if(hit&&!hit.locked){drag={id:e.pointerId,dx:hit.x-x,dy:hit.y-y,next};canvas.setPointerCapture(e.pointerId)}
    }else if(y>=0&&y<=640){
      if(tool==='spawn'||tool==='exit'){next[tool]=[clamp(round(x),8,a.model.width-8),clamp(round(y),8,632)];commit(next,'')}
      else{
        const o={type:tool,id:uid(),hp:types[tool][3],locked:false}
        place(o,x,y);next.objects.push(o);commit(next,o.id)
      }
    }else note('아래쪽 지면을 선택하세요.',true)
  }
  canvas.onpointermove=e=>{
    const [x,y]=position(e)
    $('coords').textContent='X '+Math.round(x)+'  Y '+Math.round(y)
    if(drag?.id!==e.pointerId)return
    const o=drag.next.objects.find(p=>p.id===selected)
    place(o,x+drag.dx,y+drag.dy)
    const dx=o.x-current().x,dy=o.y-current().y
    for(let i=0;i<source.objects.length;i++){
      const p=source.objects[i]
      if(!a.group.has(p.id)||p.locked)continue
      const [,w,h]=World.dimensions(p)
      drag.next.objects[i].x=clamp(p.x+dx,w/2,a.model.width-w/2)
      drag.next.objects[i].y=clamp(p.y+dy,h,640)
    }
    drag.moved=true
    try{a.model=build(drag.next,false)}catch(e){note(e.message,true);return}
    a.session=a.model.open();if($('route').checked)a.session.route=a.session.nav.path(drag.next.spawn,drag.next.exit);a.session.state.setRain(a.rain?1:0);dirty=true
  }
  canvas.onlostpointercapture=e=>{
    if(drag?.id!==e.pointerId)return
    const d=drag;drag=null
    if(d.moved&&!commit(d.next))install(source)
  }
  canvas.onpointercancel=()=>{drag=null;install(source)}
  for(const id of ['night','rain'])$(id).onclick=()=>{
    a[id]=!a[id];$(id).setAttribute('aria-pressed',!!a[id]);dirty=true
    if(!a.playing)a.session.state.setRain(a.rain?1:0)
  }
  for(const id of ['solid','grid','cover','route','quality','angle'])$(id).onchange=()=>{a.k=Number($('angle').value);dirty=true}
  $('play').onclick=()=>{
    if(drag||(!a.playing&&!checked(source)))return
    a.left=a.playing?a.editLeft:Math.floor(a.left/960)*960;a.editLeft=a.left
    a.playing=!a.playing;install(source);$('coords').textContent='960 × 640'
    for(const id of ['assets','files','inspector'])$(id).hidden=a.playing
    $('controls').hidden=!a.playing;document.body.classList.toggle('playing',a.playing)
    $('play').textContent=a.playing?'← 편집 복귀':'▶ 시험 플레이'
    $('mode').textContent=a.playing?'시험 플레이':'편집'
    note(a.playing?'빨간 깃발까지 이동하세요. 시험 결과는 원본에 저장되지 않습니다.':'')
  }
  $('wind').onchange=()=>{a.wind=Number($('wind').value);dirty=true}
  $('ignite').onclick=()=>{
    const distance=p=>Math.hypot(p.x-a.foot[0],p.y-a.foot[1])
    const target=[...a.climate.fuels].sort((a,b)=>distance(a[1])-distance(b[1]))
      .find(([id,p])=>distance(p)<=225&&!a.climate.fire.has(id)&&a.climate.ignite(id))
    note(target?'불이 붙었습니다. 비를 켜거나 모두 복원해 끌 수 있습니다.':'근처에 불을 붙일 마른 목재가 없습니다.')
  }
  function restoreRecord(data){
    const restored=Slots.restore(a.model,data)
    Object.assign(a,restored);keys.clear();route=[];arrived=false
    for(const key of ['night','rain'])$(key).setAttribute('aria-pressed',a[key])
    $('wind').value=String(a.wind);note('진행 기록을 불러왔습니다.')
  }
  for(const key of ['persist','resume','previous'])$(key).onclick=async()=>{
    const model=a.model
    try{
      const row=await Slots.access(source,key==='persist'?Slots.capture(a):null)
      if(model!==a.model)return
      if(key==='persist')note('진행 저장 완료 · '+row.generation+'회')
      else {
        const data=key==='resume'?row.current:row.previous
        if(data)restoreRecord(data);else note('해당 맵의 저장 기록이 없습니다.')
      }
    }catch(e){note(e.message+' · 기록 내보내기로 파일 보관이 가능합니다.',true)}
  }
  $('backup').onclick=()=>{
    const link=document.createElement('a')
    link.href=URL.createObjectURL(new Blob([JSON.stringify({map:source,play:Slots.capture(a)})],{type:'application/json'}))
    link.download='solnae-record.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),5000)
  }
  $('import').onclick=()=>$('record').click()
  $('record').onchange=async e=>{
    const model=a.model,file=e.target.files[0];e.target.value=''
    if(!file)return
    try{
      if(file.size>2000000)throw Error('파일이 너무 큽니다.')
      const data=JSON.parse(await file.text())
      if(a.model!==model)return
      if(JSON.stringify(data.map)!==JSON.stringify(source))throw Error('현재 맵과 일치하는 기록을 선택하세요.')
      restoreRecord(data.play)
    }catch(e){note(e.message,true)}
  }

  function strike(id,n){
    const changed=a.session.change(id,n,a.foot)
    for(const key of changed)a.climate.fire.delete(key)
    if(changed.length){route=[];note(changed.some(k=>k.endsWith('.roof'))?'지붕이 무너졌습니다. 잔해가 길을 막습니다.':'부품이 파손되었습니다.')}
  }
  $('break').onclick=()=>{
    const posts=a.model.list.filter(p=>p.id.endsWith('.post')&&a.session.state.health(p.id)&&p.rect[0]>=a.left&&p.rect[0]<a.left+960)
    const p=posts.find(p=>p.id===selected+'.post')||posts[0]
    if(p)strike(p.id,999);else note('화면에 남은 주막 기둥이 없습니다.')
  }
  $('repair').onclick=()=>{
    a.climate.fire.clear()
    for(const p of a.model.list)a.session.change(p.id,0,a.foot)
    route=[];note('모두 복원했습니다. 바닥의 물기는 서서히 마릅니다.')
  }
  $('restart').onclick=()=>{install(source);note()}
  $('attack').onclick=()=>{if(a.attack<0){a.attack=0;route=[]}}
  window.onblur=()=>keys.clear()
  window.onkeyup=e=>keys.delete(e.code)
  window.onkeydown=e=>{
    if(drag)return
    if(e.key==='Escape'){if(a.playing)$('play').click();else{tool='select';refresh()}}
    if(e.target.matches('input,select'))return
    if(!a.playing){
      if((e.ctrlKey||e.metaKey)&&e.code==='KeyZ'){e.preventDefault();$(e.shiftKey?'redo':'undo').click()}
      if(e.key==='Delete'&&current())$('remove').click()
    }else if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space'].includes(e.code)){
      e.preventDefault();keys.add(e.code);if(e.code==='Space'&&!e.repeat)$('attack').click()
    }
  }
  function step(){
    a.tick++
    if(!a.playing)return
    const [x,y]=a.foot,{state,nav}=a.session
    a.moving=false
    if(a.attack>=0){
      if([9,23,56].includes(a.attack)){
        for(const {id,rect:[u,v,w,h]} of a.model.list){
          if(Math.hypot(x-clamp(x,u,u+w),y-clamp(y,v,v+h))<=94)strike(id,10)
        }
      }
      if(++a.attack>=78)a.attack=-1
    }else{
      let dx=+keys.has('ArrowRight')-keys.has('ArrowLeft'),dy=+keys.has('ArrowDown')-keys.has('ArrowUp')
      const manual=dx||dy
      if(manual)route=[]
      else if(route.length){dx=route[0][0]-x;dy=route[0][1]-y}
      const len=Math.hypot(dx,dy)
      if(len){
        const scale=manual?2.4/len:Math.min(1,2.4/len)
        const dest=[x+dx*scale,y+dy*scale]
        a.face=(Math.round(Math.atan2(-dx,dy)*4/PI)+8)%8
        if(nav.clear(a.foot,dest)){a.foot=dest;a.moving=true}else route=[]
      }
      if(!manual&&len<=2.4)route.shift()
    }
    a.climate.step(a.tick,a.rain,a.wind,strike)
    if(!arrived&&Math.hypot(a.foot[0]-source.exit[0],a.foot[1]-source.exit[1])<15){arrived=true;note('도착했습니다! 이동 경로 확인 완료.')}
  }
  let last=0,paint=0,elapsed=0,start=0,frames=0
  canvas.addEventListener('sprite-ready',()=>{dirty=true})
  document.addEventListener('visibilitychange',()=>{last=performance.now();elapsed=0;keys.clear();dirty=true})
  function loop(now){
    if(document.hidden){requestAnimationFrame(loop);return}
    const begin=performance.now()
    elapsed+=last?now-last:0;last=now;let steps=0
    while(elapsed>=1000/60&&steps++<4){step();elapsed-=1000/60}
    a.quality=$('quality').value==='auto'?governor.quality():$('quality').value
    if(dirty||((a.playing||a.rain)&&now-paint>=1000/profiles[a.quality].fps-1)){
      for(const key of ['grid','cover','solid','route'])a[key]=!a.playing&&$(key).checked
      a.selected=selected;a.goal=route.length?destination:null
      if(a.playing)a.left=clamp(Math.round(a.foot[0]-480),0,a.model.width-960)
      const drops=Scene.render(a)
      if(a.playing&&$('quality').value==='auto')governor.record(now-paint,performance.now()-begin)
      const memory=Scene.memory()
      const usage='그림 '+(memory.bytes/1048576).toFixed(1)+' MiB · 이력 '+(historyBytes()/1048576).toFixed(1)+' MiB'
      if($('memory').textContent!==usage)$('memory').textContent=usage
      const info=source.objects.length+'/'+100*(source.zones||1)+' 배치 · '+a.model.list.length+' 부품 · 비 '+drops
      if($('count').textContent!==info)$('count').textContent=info
      if(a.playing&&a.tick%6<3)$('coords').textContent='발 '+a.foot.map(Math.round).join(', ')+' · '+(a.session.state.at(...a.foot).tags.includes('rainCover')?'처마 아래':'바깥')
      paint=now;dirty=false;frames++
      if(!a.playing&&!a.rain){$('fps').textContent='대기';frames=0;start=now}
      if(frames&&now-start>=1000){$('fps').textContent=Math.round(frames*1000/(now-start))+' fps · '+({economy:'절약',standard:'표준',high:'고화질'})[a.quality];frames=0;start=now}
    }
    requestAnimationFrame(loop)
  }
  install(source);$('coords').textContent='960 × 640'
  if(globalThis.initialMap)$('play').click()
  requestAnimationFrame(loop)
})()
