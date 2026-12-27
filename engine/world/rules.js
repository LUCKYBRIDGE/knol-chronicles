// Executable specification for a single room. No DOM, storage or frame clock.
const invariant = (ok, reason) => { if (!ok) throw new Error(reason) }
const integer = Number.isSafeInteger

function compile(scene) {
  invariant(scene.schema === 1 && Number.isFinite(scene.depth) && scene.depth > 0, 'schema/depth')
  const byId = new Map()
  for (const part of scene.parts) {
    const {id, hp, rect, supports, minimum} = part
    invariant(typeof id === 'string' && id.length && !byId.has(id), 'duplicate/invalid id')
    invariant(integer(hp) && hp > 0 && rect.length === 4 && rect.every(integer)
      && rect[2] > 0 && rect[3] > 0, 'hp/rect')
    invariant(new Set(supports).size === supports.length && integer(minimum)
      && minimum >= 0 && minimum <= supports.length, 'support count')
    byId.set(id, part)
  }
  const order = [], pending = new Set(), done = new Set()
  function visit(id) {
    invariant(byId.has(id), 'unknown part')
    if (done.has(id)) return
    invariant(!pending.has(id), 'support cycle')
    pending.add(id)
    byId.get(id).supports.forEach(visit)
    pending.delete(id)
    done.add(id)
    order.push(byId.get(id))
  }
  Array.from(byId.keys()).sort().forEach(visit)
  const {schema, world, revision, depth} = scene
  function open(save = {schema, world, revision, rain:0, changes:[]}) {
    invariant(save.schema === schema && save.world === world && save.revision === revision, 'incompatible save')
    const hp = new Map(order.map(p => [p.id, p.hp]))
    const seen = new Set()
    for (const [id, value] of save.changes) {
      invariant(!seen.has(id) && hp.has(id) && integer(value) && value >= 0 && value <= hp.get(id), 'invalid change')
      seen.add(id)
      hp.set(id, value)
    }
    let rain
    function setRain(v) {
      invariant(Number.isFinite(v) && v >= 0 && v <= 1, 'invalid rain')
      rain = v
    }
    setRain(save.rain)
    // Rebuild derived flags from direct damage. Never persist collapse twice.
    function derive() {
      const alive = new Set(), flags = new Map()
      for (const p of order) {
        const intact = hp.get(p.id) > 0 && p.supports.filter(s => alive.has(s)).length >= p.minimum
        if (intact) alive.add(p.id)
        flags.set(p.id, intact ? p.intact : p.broken)
      }
      return flags
    }
    let flags = derive()
    function apply(id, damage) {
      invariant(hp.has(id) && integer(damage) && damage >= 0, 'invalid damage')
      const before = flags
      hp.set(id, damage === 0 ? byId.get(id).hp : Math.max(0, hp.get(id) - damage))
      flags = derive()
      return order.filter(p => before.get(p.id) !== flags.get(p.id)).map(p => p.id)
    }
    function at(x,y) {
      const tags = new Set()
      for (const p of order) {
        const [u,v,w,h] = p.rect
        if (x >= u && x < u+w && y >= v && y < v+h) {
          for (const tag of flags.get(p.id)) tags.add(tag)
        }
      }
      return {tags:[...tags].sort(), rain:tags.has('rainCover') ? 0 : rain}
    }
    return {
      setRain, rain:()=>rain, at, flags: id => flags.get(id), health: id => hp.get(id),
      damage(id,n) { invariant(n > 0, 'invalid damage'); return apply(id,n) },
      repair(id) { return apply(id,0) },
      snapshot() { return {schema,world,revision,rain,changes:[...hp].filter(([id,n]) => n !== byId.get(id).hp)} },
      visuals(profile, fragments) {
        invariant(Object.hasOwn(scene.profiles,profile) && integer(fragments) && fragments >= 0, 'invalid effects')
        const quality = scene.profiles[profile]
        return {drops:Math.round(quality.drops*rain), shards:Math.min(quality.shards,fragments)}
      }
    }
  }
  return {open, project:(x,y,z=0) => [x, y*depth-z], ground:(x,v) => [x,v/depth]}
}
if (typeof module !== 'undefined') module.exports = {compile}
