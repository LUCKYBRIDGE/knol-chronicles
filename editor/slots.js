// The map content is the slot identity. Each write compares the generation in a
// single read-write transaction, keeping one previous complete snapshot.
const Slots=(()=>{
  const versions=new Map()
  async function access(map,save){
    const bytes=new TextEncoder().encode(JSON.stringify(map))
    const key=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))).join('-')
    return new Promise((resolve,reject)=>{
      const req=indexedDB.open('knol.world.play.1',1)
      req.onupgradeneeded=()=>req.result.createObjectStore('slots')
      req.onerror=()=>reject(req.error)
      req.onsuccess=()=>{
        const db=req.result
        const tx=db.transaction('slots',save?'readwrite':'readonly')
        const store=tx.objectStore('slots'),read=store.get(key)
        let row,conflict=false
        read.onsuccess=()=>{
          row=read.result||{generation:0}
          if(!save)return
          if(row.generation!==(versions.get(key)||0)){
            conflict=true;tx.abort();return
          }
          row={generation:row.generation+1,current:save,previous:row.current}
          store.put(row,key)
        }
        tx.onabort=()=>{db.close();reject(Error(conflict?'기존 기록이 있습니다. 먼저 이어하기로 확인하세요.':'저장소 오류 · 파일로 보관하세요.'))}
        tx.oncomplete=()=>{db.close();if(versions.size>=32)versions.delete(versions.keys().next().value);versions.set(key,row.generation);resolve(row)}
      }
    })
  }
  function capture(a){
    return {version:1,state:a.session.state.snapshot(),foot:[...a.foot],face:a.face,tick:a.tick,
      rain:!!a.rain,night:!!a.night,wind:a.wind,fire:[...a.climate.fire],wet:[...a.wet]}
  }
  function restore(model,data){
    const fail=()=>{throw Error('플레이 기록 형식 또는 맵이 다릅니다.')}
    if(data?.version!==1||!Number.isSafeInteger(data.tick)||data.tick<0||
      !Number.isInteger(data.face)||data.face<0||data.face>7||![-1,0,1].includes(data.wind)||
      typeof data.rain!=='boolean'||typeof data.night!=='boolean'||!data.state||
      !Array.isArray(data.foot)||data.foot.length!==2||!data.foot.every(Number.isFinite))fail()
    const session=model.open(data.state)
    if(session.nav.blocked(...data.foot))fail()
    const climate=Climate.create(model,session)
    const ids=new Set(model.list.map(p=>p.id))
    for(const [id,value] of data.wet){
      if(!ids.has(id)||!Number.isFinite(value)||value<0||value>1)fail()
      climate.wet.set(id,value)
    }
    for(const id of data.fire)if(!climate.ignite(id))fail()
    const {foot,face,tick,rain,night,wind}=data
    return {session,climate,wet:climate.wet,foot,face,tick,rain,night,wind,attack:-1,moving:false}
  }
  return {access,capture,restore}
})()
