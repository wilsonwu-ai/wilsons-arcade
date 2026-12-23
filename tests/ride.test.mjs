import test from 'node:test'
import assert from 'node:assert/strict'
import data from '../ride/manhattan.json' with {type:'json'}
import {starts,drops,network,step,spawn,bearing,delta,directions,distance} from '../ride/streets.js'
import {unions} from '../swing/unions.js'
import {cue} from '../ride/map.js'

const city=network(data)
const dt=1/120
test('the Manhattan street network connects every start to the union run',()=>{
  const route=directions(city,drops[0])
  for(const start of starts){
    const rider=spawn(city,start)
    assert.ok(rider.snap.d<1,start[0])
    assert.ok(Number.isFinite(route(rider.snap).remaining))
  }
  assert.ok(data.buildings.some(b=>b[1]===1))
  assert.ok(data.buildings.some(b=>b[1]===2))
  for(const stop of drops)assert.ok(unions.nyc.some(([crew])=>stop.crew===crew))
})

test('pedaling, coasting, braking and turning at rest preserve the street corridor',()=>{
  const r=spawn(city,starts[0])
  for(let i=0;i<600;i++)step(city,r,{pedal:true},dt)
  const speed=r.speed
  assert.ok(speed>9&&speed<14)
  for(let i=0;i<120;i++)step(city,r,{},dt)
  assert.ok(r.speed<speed&&r.speed>0)
  for(let i=0;i<150;i++)step(city,r,{brake:true},dt)
  assert.equal(r.speed,0)
  const before={...r}
  for(let i=0;i<90;i++)step(city,r,{left:true},dt)
  assert.equal(distance(before,r),0)
  assert.ok(r.yaw<before.yaw-1)
  for(let i=0;i<5000;i++){
    step(city,r,{pedal:true,right:i%300<80},dt)
    assert.ok(distance(r,r.snap)<=r.snap.road.w/2+.651)
  }
})

test('directions recover after a missed turn without moving or resetting the bike',()=>{
  const guide=directions(city,drops[2])
  const r=spawn(city,['',1343,99,.5])
  const path=guide(r.snap)
  assert.equal(cue(path,r),'Turn around')
  assert.equal(distance(path.points.at(-1),drops[2]),0)
})

test('all five deliveries are reachable using the same pedal and steering inputs as a rider',()=>{
  const r=spawn(city,starts[0])
  for(const stop of drops){
    const guide=directions(city,stop)
    let n=0
    while(distance(r,stop)>=13&&++n<600){
      const route=guide(r.snap)
      const target=route.points.find(p=>distance(p,r)>10)||stop
      const turn=delta(bearing(r,target)-r.yaw)-r.steer*.11
      const keys={pedal:true,right:turn>.125,left:turn<-.125}
      for(let j=0;j<12;j++)step(city,r,keys,dt)
    }
    assert.ok(distance(r,stop)<13,stop.site)
  }
  assert.ok(r.mileage>2200&&r.mileage<2300)
})
