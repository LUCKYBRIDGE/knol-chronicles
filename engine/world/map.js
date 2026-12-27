const World = (() => {
  const rules = typeof module === 'undefined' ? {compile} : require('./rules.js')
  const types = {
    inn:['주막',200,128,30], jar:['장독',32,32,10], pine:['소나무',34,34,60],
    maple:['단풍나무',34,34,50], fence:['울타리',112,16,20], stall:['좌판',104,56,20]
  }
  const sample = {schema:1, world:'joseon.inn-study',revision:1, spawn:[448,400], exit:[904,400],
    objects:[
      ['inn',456,288],['jar',594,304],['jar',632,288],['pine',240,224],
      ['maple',744,240],['stall',166,336],['fence',80,208],['fence',832,240],
      ['maple',72,584],['pine',888,600],['jar',184,544],['fence',744,576]
    ].map(([type,x,y],i)=>({id:'o'+i,type,x,y,hp:types[type][3],locked:false}))}
  const profiles = {economy:{fps:30,drops:50,shards:15},standard:{fps:60,drops:150,shards:40},high:{fps:60,drops:350,shards:100}}
  const valid = (ok,msg)=>{if(!ok) throw Error(msg)}
  const inside = (x,y,width)=>x>=8 && x<=width-8 && y>=8 && y<=632
  const point = (a,width)=>Array.isArray(a)&&a.length===2&&a.every(Number.isInteger)&&inside(...a,width)
  function dimensions(o){
    const [name,w,h]=types[o.type]
    return o.vertical?[name,h,w]:[name,w,h]
  }
  function parts(o) {
    const {id,x,y,type,hp}=o, [,w,h]=dimensions(o)
    const solid = (key,rect)=>({id:key,hp,rect,supports:[],minimum:0,intact:['solid','shadow'],broken:type==='jar'?['chips']:[]})
    if(type!=='inn') return [solid(id,[x-w/2,y-h,w,h])]
    return [solid(id+'.post',[x-92,y-24,16,24]),solid(id+'.right',[x+76,y-24,16,24]),
      {id:id+'.roof',hp:50,rect:[x-100,y-128,200,128],supports:[id+'.post',id+'.right'],minimum:2,
       intact:['rainCover','shadow','lightBlock'],broken:['rubble','solid']}]
  }
  // 16-unit navigation cells, continuous foot collision between cell centres.
  function grid(list,state,width) {
    const bins=new Map()
    for(const p of list){
      const [x,y,w,h]=p.rect
      for(let j=y>>6;j<=(y+h)>>6;j++) for(let i=x>>6;i<=(x+w)>>6;i++){
        const k=j*256+i
        if(!bins.has(k)) bins.set(k,[])
        bins.get(k).push(p)
      }
    }
    function blocked(x,y){
      if(!inside(x,y,width)) return true
      for(let j=(y-7)>>6;j<=(y+7)>>6;j++) for(let i=(x-7)>>6;i<=(x+7)>>6;i++){
        for(const p of bins.get(j*256+i)||[]){
          const [u,v,w,h]=p.rect
          if(x+7>u&&x-7<u+w&&y+7>v&&y-7<v+h&&state.flags(p.id).includes('solid')) return true
        }
      }
      return false
    }
    function clear(a,b){
      const dx=b[0]-a[0],dy=b[1]-a[1],n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/2))
      for(let i=1;i<=n;i++) if(blocked(a[0]+dx*i/n,a[1]+dy*i/n)) return false
      return true
    }
    function path(a,b){
      if(blocked(...a)||blocked(...b)) return null
      if(clear(a,b)) return [b]
      const queue=[a], prev=new Map([[a,null]]),seen=new Set()
      for(let i=0;i<queue.length;i++){
        const p=queue[i]
        if(Math.hypot(p[0]-b[0],p[1]-b[1])<26&&clear(p,b)){
          const route=[b]
          for(let q=p;q!==a;q=prev.get(q)) route.push(q)
          return route.reverse()
        }
        const x=Math.floor(p[0]/16)*16+8,y=Math.floor(p[1]/16)*16+8
        for(const q of [[x,y],[x+16,y],[x-16,y],[x,y+16],[x,y-16]]){
          const k=q[1]*16384+q[0]
          if(seen.has(k)||blocked(...q)||!clear(p,q)) continue
          seen.add(k);prev.set(q,p);queue.push(q)
        }
      }
      return null
    }
    function covered(x,y){
      if(x<0||x>=width||y<0||y>=640)return false
      for(const p of bins.get((y>>6)*256+(x>>6))||[]){
        const [u,v,w,h]=p.rect
        if(x>=u&&x<u+w&&y>=v&&y<v+h&&state.flags(p.id).includes('rainCover'))return true
      }
      return false
    }
    return {blocked,path,clear,covered}
  }
  function build(input,check=true){
    const map=structuredClone(input)
    const fields=(obj,names)=>Object.keys(obj).every(key=>names.includes(key))
    valid(map?.schema===1&&map.world===sample.world&&Number.isSafeInteger(map.revision)&&map.revision>0,'지원하지 않는 맵 버전')
    valid(fields(map,['schema','world','revision','spawn','exit','objects','zones']),'알 수 없는 맵 속성')
    const zones=map.zones===undefined?1:map.zones
    valid(Number.isInteger(zones)&&zones>=1&&zones<=16,'구역은 1~16개까지 가능합니다')
    const width=zones*960
    valid(point(map.spawn,width)&&point(map.exit,width)&&Array.isArray(map.objects)&&map.objects.length<=100*zones,'시작점·도착점 또는 배치 수 오류 (구역당 예산 100개)')
    const ids=new Set(),counts=Array(zones).fill(0)
    for(const o of map.objects){
      valid(o&&typeof o.id==='string'&&/^[a-zA-Z0-9_-]{1,48}$/.test(o.id)&&!ids.has(o.id),'중복 또는 잘못된 ID')
      valid(fields(o,['id','type','x','y','hp','locked','vertical']),'알 수 없는 배치 속성')
      ids.add(o.id)
      valid(typeof o.type==='string'&&Object.hasOwn(types,o.type)&&typeof o.locked==='boolean','알 수 없는 자산 또는 잠금 값')
      valid(o.vertical===undefined||(['stall','fence'].includes(o.type)&&typeof o.vertical==='boolean'),'회전할 수 없는 자산')
      const [,w,h]=dimensions(o)
      valid(Number.isInteger(o.hp)&&o.hp>0&&o.hp<=999&&Number.isInteger(o.x)&&Number.isInteger(o.y)&&o.x>=w/2&&o.x<=width-w/2&&o.y>=h&&o.y<=640,o.id+' 위치·내구도 오류')
      valid(++counts[Math.floor(o.x/960)]<=100,'한 구역에는 최대 100개를 배치할 수 있습니다')
    }
    const list=map.objects.flatMap(parts)
    const model=rules.compile({...map,depth:.45,profiles,parts:list})
    function open(save){
      const state=model.open(save), nav=grid(list,state,width)
      function change(id,damage,foot){
        const before=state.snapshot()
        const changed=damage?state.damage(id,damage):state.repair(id)
        if(foot&&nav.blocked(...foot)){
          let best=Infinity,dest
          for(let y=8;y<640;y+=16) for(let x=8;x<width;x+=16){
            const d=Math.hypot(x-foot[0],y-foot[1])
            if(d<best&&!nav.blocked(x,y)){best=d;dest=[x,y]}
          }
          if(!dest){
            const previous=new Map(before.changes)
            state.repair(id)
            if(previous.has(id)) state.damage(id,list.find(p=>p.id===id).hp-previous.get(id))
            return []
          }
          foot.splice(0,2,...dest)
        }
        return changed
      }
      return {state,nav,change}
    }
    if(check){
      const {nav,state}=open()
      const normal=nav.path(map.spawn,map.exit)
      valid(normal,'시작점에서 도착점까지 길이 막혔습니다')
      for(const p of list) if(p.minimum){
        // A roof outside the swept route cannot invalidate that route.
        const [x,y,w,h]=p.rect
        let from=map.spawn
        const crosses=normal.some(to=>{
          const hit=Math.max(from[0],to[0])>=x-7&&Math.min(from[0],to[0])<=x+w+7&&
            Math.max(from[1],to[1])>=y-7&&Math.min(from[1],to[1])<=y+h+7
          from=to;return hit
        })
        if(!crosses)continue
        state.damage(p.supports[0],999)
        valid(nav.path(map.spawn,map.exit),p.id+' 붕괴 시 길이 막힙니다')
        state.repair(p.supports[0])
      }
    }
    // Stream render records independently of the persistent simulation.
    const buckets=Array.from({length:zones},()=>[])
    for(const o of map.objects)buckets[Math.floor(o.x/960)].push(o)
    const cache=new Map()
    function view(left){
      const first=Math.max(0,Math.floor((left-180)/960))
      const last=Math.min(zones-1,Math.floor((left+1140)/960))
      for(const key of cache.keys())if(key<first||key>last)cache.delete(key)
      for(let i=first;i<=last;i++)if(!cache.has(i)){
        const objects=buckets[i]
        cache.set(i,{objects,list:objects.flatMap(parts)})
      }
      return {objects:[...cache.values()].flatMap(v=>v.objects),list:[...cache.values()].flatMap(v=>v.list),resident:cache.size}
    }
    return {map,list,open,width,view}
  }
  return {types,sample,profiles,build,parts,dimensions}
})()
if(typeof module!=='undefined') module.exports=World
