const Climate=(()=>{
  function create(model,session){
    const fuels=new Map(),fire=new Set(),wet=new Map()
    for(const o of model.map.objects){
      if(o.type==='jar')continue
      const ids=o.type==='inn'?[o.id+'.post',o.id+'.right']:[o.id]
      for(const id of ids)fuels.set(id,{x:o.x+(id.endsWith('.post')?-84:id.endsWith('.right')?84:0),y:o.y-10})
    }
    function ignite(id){
      if(!fuels.has(id)||!session.state.health(id)||(wet.get(id)||0)>=.55)return false
      fire.add(id);return true
    }
    function step(tick,target,wind,damage){
      const {state,nav}=session
      const rain=state.rain()
      state.setRain(Math.min(1,Math.max(0,rain+(target?1:-1)/120)))
      if(tick%15)return
      for(const [id,p] of fuels){
        const exposed=nav.covered(p.x,p.y)?0:state.rain()
        const moisture=Math.max(0,Math.min(1,(wet.get(id)||0)+exposed*.27-.035))
        wet.set(id,moisture)
        if(moisture>=.55||!state.health(id))fire.delete(id)
      }
      for(const p of model.list)if(p.minimum){
        const exposed=state.flags(p.id).includes('rainCover')?0:state.rain()
        wet.set(p.id,Math.max(0,Math.min(1,(wet.get(p.id)||0)+exposed*.27-.035)))
      }
      const next=new Set()
      for(const id of [...fire].sort()){
        const p=fuels.get(id)
        if(tick%60===0)for(const [key,q] of fuels){
          if(Math.hypot(q.x-p.x-wind*36,q.y-p.y)<=135)next.add(key)
        }
        damage(id,2)
        if(!state.health(id))fire.delete(id)
      }
      for(const key of next)ignite(key)
    }
    return {fuels,fire,wet,step,ignite}
  }
  // Sample actual frame intervals and CPU work independently of the 30 fps cap.
  function governor(){
    const levels=['economy','standard','high']
    let level=0,bad=0,good=0,intervals=[],work=[],duration=0
    const p95=values=>values.sort((a,b)=>a-b)[Math.ceil(values.length*.95)-1]
    function record(ms,cpu){
      if(ms<=0||ms>1000)return
      intervals.push(ms);work.push(cpu);duration+=ms
      if(duration<5000)return
      const slow=p95(intervals)>1.2*1000/(level?60:30)
      bad=slow?bad+1:0
      good=!slow&&p95(work)<13?good+1:0
      if(bad>=2||good>=6){
        level=Math.max(0,Math.min(2,level+(bad>=2?-1:1)))
        bad=good=0
      }
      intervals=[];work=[];duration=0
    }
    return {record,quality:()=>levels[level]}
  }
  return {create,governor}
})()
if(typeof module!=='undefined')module.exports=Climate
