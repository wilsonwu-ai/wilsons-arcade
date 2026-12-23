import test from 'node:test'
import assert from 'node:assert/strict'
import data from '../ride/manhattan.json' with {type:'json'}
import {network,spawn,starts,step,distance} from '../ride/streets.js'
import {buckTrail} from '../ride/bucks.js'
import {wallet,ringChain} from '../src/union.js'
import {canBoost,gateLine} from '../swing/physics.js'

const city=network(data)
test('all seven starts have a first coin ahead, with no double pay on returning',()=>{
  const trail=buckTrail(city)
  for(const start of starts){
    const r=spawn(city,start)
    trail.reset()
    trail.update(r,false)
    const first=trail.nearby.find(c=>distance(r,c)<20)
    assert.ok(first,start[0])
    assert.equal(trail.update(first,false),0)
    assert.equal(trail.update(first),1)
    trail.update({x:4000,z:-6200},false)
    assert.equal(trail.update(first),0)
    assert.equal(trail.picked,1)
  }
})
test('cruising from Flatiron earns the five-coin bonus and pays for a new kit',()=>{
  const trail=buckTrail(city),r=spawn(city,starts[0]),gains=[]
  for(let i=0;i<400&&gains.length<5;i++){
    for(let j=0;j<12;j++)step(city,r,{pedal:true},1/120)
    const gain=trail.update(r)
    if(gain)gains.push(gain)
  }
  assert.deepEqual(gains,[1,1,1,1,6])
})
test('earn across games, reject overspending and keep previously bought colors',()=>{
  const storage=new Map()
  const game=()=>wallet(k=>storage.get(k),(k,v)=>storage.set(k,v))
  const ride=game()
  ride.earn(7)
  assert.equal(ride.equip('mint'),false)
  const race=game(),chain=ringChain()
  for(const n of [1,2])race.earn(chain.cross(true))
  ride.refresh()
  assert.equal(ride.balance,10)
  assert.equal(ride.equip('mint'),true)
  assert.equal(ride.balance,0)
  assert.equal(game().kit,'mint')
  assert.ok(ride.equip('gold')&&ride.equip('mint'))
  assert.equal(ride.equip('unknown'),false)
  const broken=wallet(()=>'{',()=>{})
  assert.equal(broken.balance,0)
  broken.earn(5)
  assert.equal(broken.balance,5)
})
test('a missed ring resets the chain without erasing the race total',()=>{
  const chain=ringChain()
  for(const n of [1,2,3,4,5,5])assert.equal(chain.cross(true),n)
  assert.equal(chain.cross(false),0)
  assert.equal(chain.cross(true),1)
  assert.equal(chain.total,21)
  assert.equal(chain.best,6)
})
test('gate guidance factors in lateral momentum and boost requires a rising tether',()=>{
  const p={x:1,d:50,v:50,vx:18,grip:1,vy:14}
  assert.ok(Math.abs(gateLine(p,{x:4,d:100}))<.01)
  assert.ok(canBoost(p))
  assert.ok(!canBoost({...p,grip:0}))
  assert.ok(!canBoost({...p,vy:-12}))
})
