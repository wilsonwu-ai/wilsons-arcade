import test from 'node:test'
import assert from 'node:assert/strict'
import {assigned,cities,liftState,matchesCrew,shifts} from '../swing/jobs.js'
import {unions} from '../swing/unions.js'
import {kits,setVisitors} from '../src/kits.js'
import {Match} from '../src/sim.js'
import {LENGTH,gates} from '../swing/physics.js'

test('city directories include local crews and support search by trade, initialism and number',()=>{
  for(const key of Object.keys(cities)){
    const rows=unions[key]
    assert.equal(rows.length,new Set(rows.map(row=>row[0])).size)
    assert.ok(rows.every(row=>row.length===3&&row.every(Boolean)))
  }
  for(const [city,input,name] of [
    ['toronto','ATU113','ATU Local 113'],['toronto','TTC bus','ATU Local 113'],
    ['toronto','SMART Union Local 540','SMART Local 540'],['toronto','sheet metal local 30','SMART Local 30'],
    ['toronto','Hammer Heads','Hammer Heads'],['toronto','CUPE 416','CUPE Local 416'],
    ['toronto','ironworkers 721','Ironworkers Local 721'],['nyc','DC 37','AFSCME DC 37'],
    ['boston','IBEW103','IBEW Local 103'],['boston','SMART17','SMART Local 17'],
    ['boston','Iron Workers Local 7','Ironworkers Local 7']
  ]){
    assert.ok(unions[city].some(row=>row[0]===name&&matchesCrew(row,input)),input)
  }
})

test('each of the 12 assignments has three reachable drops with or without approach bonuses',()=>{
  assert.deepEqual(shifts.map(s=>s.kind),['hvac','steel','roof','transit'])
  for(const city of Object.keys(cities))for(let i=0;i<shifts.length;i++){
    const job=assigned(city,i)
    assert.ok(job.crew&&job.brief&&job.goal)
    assert.ok(job.distance<LENGTH&&job.distance>gates[0].d)
    const rings=gates.filter(g=>g.d<job.distance).length
    for(let step=0;step<3;step++){
      const base=liftState(job,step,0,0,0)
      assert.equal(base.hit,false)
      assert.ok(liftState(job,step,0,0,rings).radius>base.radius)
      assert.ok(liftState(job,step,0,1,0).radius>base.radius)
      for(const misses of [0,1,6]){
        let hits=0
        for(let f=0;f<96;f++){
          const s=liftState(job,step,f/24,misses,0)
          assert.ok(s.pos>=0&&s.pos<=1)
          assert.ok(s.target-s.radius>=0&&s.target+s.radius<=1)
          if(s.hit)hits++
        }
        assert.ok(hits>=3)
      }
    }
  }
})

test('each soccer player has a different union kit and the right match number',()=>{
  const match=new Match()
  assert.equal(kits.length,match.players.length)
  assert.equal(new Set(kits.map(k=>k.local)).size,kits.length)
  assert.equal(new Set(kits.map(k=>k.colors[0])).size,kits.length)
  // Match numbers are part of the original player art, independent of the simulation.
  assert.deepEqual(kits.map(k=>k.number),[8,9,7,1,10,6,4,1])
  for(const player of match.players){
    const kit=kits[player.id]
    assert.equal(kit.player,player.name)
  }
  assert.equal(kits[4].local,'30')
})

test('New York uniforms rotate four visitors into the match and preserve the Rivets lineup',()=>{
  const original=kits
  try{
    setVisitors(true)
    assert.deepEqual(kits.slice(0,4).map(k=>k.local),['3','28','40','100'])
    assert.ok(kits.slice(0,4).every(k=>unions.nyc.some(([name])=>name===k.name)))
    assert.equal(new Set([...original,...kits].map(k=>k.name)).size,12)
    assert.deepEqual(kits.slice(4),original.slice(4))
    assert.deepEqual(kits.map(k=>[k.player,k.number]),original.map(k=>[k.player,k.number]))
  }finally{
    setVisitors(false)
  }
  assert.equal(kits,original)
})
