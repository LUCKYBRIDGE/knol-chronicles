const assert=require('node:assert/strict')
const World=require('../engine/world/map.js')
const scene=()=>structuredClone(World.sample)
const model=World.build(scene())
const {state,nav,change}=model.open()
const foot=[456,224]
state.setRain(1)
assert.equal(state.at(...foot).rain,0)
assert(nav.covered(...foot))
assert(!nav.blocked(...foot))
assert(nav.blocked(372,280))
assert.deepEqual(change('o0.post',30,foot),['o0.post','o0.roof'])
assert(nav.blocked(456,224))
assert(!nav.blocked(...foot))
assert.equal(state.at(456,224).rain,1)
assert(!nav.covered(456,224))
const recovered=model.open(JSON.parse(JSON.stringify(state.snapshot())))
assert(recovered.nav.blocked(456,224))
change('o0.post',0,foot)
assert(!nav.blocked(456,224))
assert.equal(state.at(456,224).rain,0)
assert(nav.blocked(594,285))
change('o1',10,foot)
assert(!nav.blocked(594,285))
assert(model.open().nav.blocked(594,285))
const path=nav.path([600,280],[680,280])
assert(path.length>1)
let prev=[600,280]
for(const next of path){assert(nav.clear(prev,next));prev=next}
const bad=[
  m=>m.objects.push(m.objects[0]),m=>m.objects[0].type='constructor',
  m=>m.objects[0].hp=0,m=>m.objects[0].x=NaN,m=>m.objects[0].y=0,
  m=>m.spawn=[594,285],m=>m.exit=[456,224],m=>m.schema=2,
  m=>m.objects.push(...Array(100).fill({}))
]
for(const mutate of bad){const m=scene();mutate(m);assert.throws(()=>World.build(m))}
const copy=scene()
copy.objects.push({...copy.objects[0],id:'copy',x:200,y:600})
const test=World.build(copy).open()
test.change('copy.post',30)
assert(test.nav.blocked(200,550))
assert(!test.nav.blocked(456,224))
assert.deepEqual(World.build(JSON.parse(JSON.stringify(copy))).list,World.build(copy).list)
console.log('Editor passed: route, collision, rain cover, ejection, save, isolation, validation, copied supports')


const Climate=require('../engine/world/climate.js')
const wide=scene()
wide.zones=16
wide.exit=[15200,400]
wide.objects.push({...wide.objects[6],id:'edge',x:960,y:256,vertical:true})
for(let z=1;z<16;z++)for(let j=0;j<80;j++){
  wide.objects.push({...wide.objects[6],id:'z'+z+'_'+j,x:960*z+80+j%8*112,y:40+Math.floor(j/8)*32})
}
const large=World.build(wide)
assert.equal(large.view(0).objects.filter(o=>o.id==='edge').length,1)
assert.equal(large.view(960).list.find(p=>p.id==='edge').rect[2],16)
const run=large.open()
assert(run.nav.blocked(960,180))
for(let x=0;x<=14400;x+=128)assert(large.view(x).resident<=3)
assert(!large.view(14400).objects.some(o=>o.id==='edge'))
run.change('edge',20)
large.view(0)
assert(!run.nav.blocked(960,180))
assert(run.nav.path(wide.spawn,wide.exit))
assert.throws(()=>World.build({...wide,zones:17}))
const fireScene=scene()
fireScene.objects=[{...fireScene.objects[3],id:'a',x:180},{...fireScene.objects[3],id:'b',x:335}]
function burn(quality,wind,rain){
  const m=World.build(fireScene),s=m.open(),weather=Climate.create(m,s)
  assert(weather.ignite('a'))
  for(let i=1;i<=180;i++){
    weather.step(i,rain,wind,s.change)
    s.state.visuals(quality,60)
  }
  return {changes:s.state.snapshot().changes,fire:[...weather.fire]}
}
const dry=burn('economy',1,false)
assert(dry.fire.includes('b'))
assert.deepEqual(dry,burn('high',1,false))
assert(!burn('standard',-1,false).fire.includes('b'))
assert.deepEqual(burn('standard',1,true).fire,[])
const governor=Climate.governor()
for(let i=0;i<930;i++)governor.record(33,5)
assert.equal(governor.quality(),'standard')
for(let i=0;i<320;i++)governor.record(33,18)
assert.equal(governor.quality(),'economy')
console.log('16 zones, 1213 objects, offscreen damage, directional fire, rain and quality passed')
