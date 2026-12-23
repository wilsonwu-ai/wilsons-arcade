import test from 'node:test'
import assert from 'node:assert/strict'
import {LENGTH,clamp,gates,newRunner,tick,bot} from '../swing/physics.js'

const step=1/120
function run(controls,id=0) {
  const p=newRunner(id)
  while(!p.finished && p.time<90) {
    const {x,y,d}=p
    if(id) bot(p,step)
    else tick(p,step,...controls(p))
    assert.ok(p.d>=d && p.d<=LENGTH)
    assert.ok(p.y>=4 && Math.abs(p.x)<=26)
    assert.ok(Math.hypot(p.d-d,p.y-y,p.x-x)<1.6)
  }
  assert.equal(p.d,LENGTH)
  assert.equal(p.finished,true)
  return p
}

test('holding alternates between the two tower walls with a taut cable',()=>{
  const p=newRunner()
  const sides=[]
  while(p.time<12) {
    const last=p.grip
    tick(p,step,true,0)
    if(!p.grip) continue
    if(!last) sides.push(p.grip)
    assert.equal(p.ad%100,48)
    assert.equal(p.ax,p.grip*32)
    assert.ok(Math.abs(Math.hypot(p.x-p.ax,p.y-p.ay,p.d-p.ad)-p.length)<.001)
  }
  assert.deepEqual(sides,[1,-1,1])
})

test('releasing an ascending swing boosts and flips the rider',()=>{
  const p=newRunner()
  while(p.time<6 && !(p.grip && p.vy>16)) tick(p,step,true,0)
  assert.equal(p.grip,1)
  const speed=p.v
  tick(p,step,false,0)
  assert.equal(p.grip,0)
  assert.ok(p.v>speed && p.flip>0)
  tick(p,step,true,0)
  assert.ok(p.roll>0 && p.grip===0)
})

test('steering through all gates beats the bots, coasting does not',()=>{
  const straight=run(()=>[true,0])
  const guided=run(p=>[true,clamp(((gates[p.next]?.x||0)-p.x)*.08,-1,1)])
  assert.equal(guided.rings,gates.length)
  assert.ok(straight.rings<guided.rings)
  const rivals=[1,2,3,4,5].map(id=>run(null,id))
  assert.ok(rivals.every(r=>r.time>guided.time))
  assert.ok(rivals.some(r=>r.time<straight.time))
  const final={...guided}
  tick(guided,step,false,-1)
  assert.deepEqual(guided,final)
})

test('missed hooks, wall scrapes and late input do not trap the player',()=>{
  for (const controls of [()=>[false,0],()=>[true,1],()=>[true,-1],
      p=>[p.time>8 && p.time%3<2,Math.cos(p.time*1.2)]]) run(controls)
})

test('the first-person lens follows a full run without rolling through a flip or changing race physics',async()=>{
  const {PerspectiveCamera}=await import('../assets/vendor/three.module.min.js')
  const {flightCamera}=await import('../swing/pov.js')
  const p=newRunner()
  const camera=new PerspectiveCamera(70,16/9,.1,1300),follow=flightCamera(camera)
  follow(p,0,true,false)
  let caught=false
  while(!p.finished){
    bot(p,step)
    const before={...p},reach=follow(p,step,true,false)
    assert.deepEqual(p,before)
    assert.ok(camera.fov>=77&&camera.fov<=87)
    assert.ok(Math.abs(camera.rotation.z)<.5)
    assert.ok(camera.position.z < -p.d)
    assert.ok(camera.projectionMatrix.elements.every(Number.isFinite))
    if(p.grip&&reach*p.grip>.8)caught=true
  }
  assert.ok(caught)
  follow(p,step,true,true)
  assert.equal(camera.rotation.z,0)
  assert.equal(camera.fov,80)
})
