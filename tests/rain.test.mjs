import test from 'node:test'
import assert from 'node:assert/strict'
import {course,routes,rider,edge,move,jump,computer} from '../rain/race.js'
import {snapshot,accept,interpolate} from '../rain/duel.js'

const dt=1/120
function roll(track,r,seconds,steer=0,slide=false,tuck=false){
  for(let i=0;i<Math.round(seconds/dt);i++)move(track,r,steer,slide,tuck,dt)
}

for(const [index,route] of routes.entries()){
  const track=course(index)
  test(route.name+' descends continuously with a passing lane around every car',()=>{
    for(let s=1;s<=track.length;s++){
      const a=track.at(s-1),b=track.at(s)
      assert.ok(b.y<a.y&&Math.hypot(b.x-a.x,b.z-a.z)<1.001)
      for(const x of [-edge,edge]){
        const p=track.at(s,x),q=track.at(s-1,x)
        assert.ok(p.z<q.z)
        assert.ok(Math.abs(Math.hypot(p.x-b.x,p.z-b.z)-edge)<.001)
      }
    }
    for(const [i,car] of track.traffic.entries()){
      assert.ok(Math.abs(car.x)+1.27<edge)
      if(i){
        const previous=track.traffic[i-1]
        assert.ok(car.s-previous.s>100)
        assert.ok(car.speed>=previous.speed)
      }
    }
  })
  test(route.name+' rewards steering at different refresh rates and pays the time bonus once',()=>{
    for(const fps of [20,30,60,90,120,144]){
      const me=rider(true),bot=rider(),coast=rider(true)
      let next=0,steer=0
      const n=Math.ceil(120/fps)
      while(!coast.finish&&coast.elapsed<160){
        // Sample a digital steering key ten times a second.
        if(me.elapsed>=next){
          let line=0
          for(const car of track.traffic){
            const d=car.s+car.speed*me.elapsed-me.s
            if(d>-5&&d<43)line=car.x>0?-2:2
          }
          const error=line-me.x-.13*me.vx
          steer=Math.abs(error)<.37?0:Math.sign(error)
          next=me.elapsed+.1
        }
        for(let i=0;i<n;i++){
          move(track,me,steer,false,true,1/(fps*n))
          computer(track,bot,1/(fps*n))
          move(track,coast,0,false,false,1/(fps*n))
        }
      }
      assert.ok(me.finish&&me.finish<bot.finish&&bot.finish<coast.finish)
      assert.ok(me.bonus>0&&me.serial===0)
      assert.equal(bot.tricks,bot.serial)
      assert.equal(me.s,track.length)
      const done={...me}
      roll(track,me,1,1,true)
      assert.equal(jump(me,1),false)
      assert.deepEqual(me,done)
    }
  })
}
test('airtime is ballistic and each trick pays on landing only',()=>{
  const track=course(0),r=rider()
  for(const [dir,name] of [[0,'Ollie'],[-1,'Kickflip'],[1,'Heelflip']]){
    const start=r.points,previous=r.tricks
    assert.equal(jump(r,dir),true)
    roll(track,r,.31)
    assert.ok(r.jump>.45&&r.air>0)
    assert.equal(jump(r,dir),false)
    assert.equal(r.points,start)
    roll(track,r,.82)
    assert.equal(r.jump,0)
    assert.equal(r.tricks,previous+1)
    assert.equal(r.combo,r.tricks)
    assert.equal(r.notice,name+'  +'+(dir?250:100)*r.combo)
    roll(track,r,.53)
  }
  roll(track,r,4)
  assert.equal(r.combo,0)
})
test('slides brake in turns, road edges break combos and impacts allow recovery',()=>{
  const track=course(0)
  const fast=Object.assign(rider(),{speed:26,s:78})
  const slide={...fast}
  roll(track,fast,.85,0,false,true)
  roll(track,slide,.85,0,true)
  assert.ok(fast.speed>slide.speed&&slide.points>fast.points)
  assert.ok(fast.x<slide.x)
  const r=Object.assign(rider(),{speed:22,x:edge-.02,combo:5,chain:3})
  roll(track,r,.09,1)
  assert.equal(r.combo,0)
  assert.ok(r.stun&&r.x<=edge&&r.speed<14)
  roll(track,r,1,-1)
  assert.ok(!r.stun&&Math.abs(r.x)<edge)
  const car=track.traffic[0]
  const hit=Object.assign(rider(),{s:car.s-2.4,x:car.x,speed:24})
  roll(track,hit,.1)
  assert.equal(hit.notice,'Clipped a car')
  assert.equal(jump(hit,0),false)
  roll(track,hit,2)
  assert.ok(!hit.stun&&hit.s>car.s&&hit.serial===1)
})
test('friend frames interpolate motion without importing local points or stale data',()=>{
  const track=course(1),remote=rider(true),latest=rider(true),display=rider(true)
  roll(track,remote,1)
  jump(remote,1)
  roll(track,remote,.3)
  const frame=snapshot(remote)
  assert.equal(accept(track,latest,{...frame,points:9900}),true)
  assert.equal(latest.points,0)
  assert.equal(latest.jump,remote.jump)
  interpolate(display,latest,1/60)
  assert.ok(display.s>0&&display.s<latest.s)
  const before={...latest}
  for(const bad of [{s:0},{s:1200},{elapsed:0},{x:NaN},{air:1,duration:0},{speed:Infinity},{finish:1}]){
    assert.equal(accept(track,latest,{...frame,...bad}),false)
    assert.deepEqual(latest,before)
  }
  roll(track,remote,90)
  assert.ok(remote.finish)
  assert.ok(accept(track,latest,snapshot(remote)))
  assert.equal(latest.finish,remote.finish)
})
