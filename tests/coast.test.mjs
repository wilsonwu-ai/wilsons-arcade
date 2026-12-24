import test from 'node:test'
import assert from 'node:assert/strict'
import {LENGTH,EDGE,MPH,newRun,step,warning,gates,width,turns} from '../coast/run.js'
import {road} from '../coast/route.js'

test('every gate fits on a continuous downhill route, with room to slide',()=>{
  let last=road(0)
  for(let s=1;s<=LENGTH;s++){
    const next=road(s)
    assert.ok(next.y<last.y)
    assert.ok(next.distanceTo(last)<1.03)
    assert.ok(Math.abs(road(s,EDGE).distanceTo(road(s,-EDGE))-2*EDGE)<.001)
    last=next
  }
  let previous=0
  for(const [s,x] of gates){
    assert.ok(s>previous&&s<LENGTH)
    assert.ok(Math.abs(x)+width<EDGE)
    previous=s
  }
  assert.ok(last.y>0)
})

test('the warning leaves time to come out of a full tuck and brake for each tight bend',()=>{
  for(let i=1;i<turns.length;i++){
    const turn=turns[i],previous=turns[i-1]
    // At short straights the previous bend still limits the entry speed.
    // Start at its exit and tuck all the way to the next braking cue.
    const r=newRun()
    Object.assign(r,{s:previous.end,speed:Math.min(35,previous.limit/MPH),tuck:1})
    while(!warning(r)&&r.s<turn.s&&!r.crash)step(r,0,false,true,1/120)
    assert.equal(warning(r),turn)
    const reaction=r.elapsed+.85
    while(r.s<turn.s&&!r.crash)step(r,0,r.elapsed>reaction&&r.speed*MPH>turn.limit-2,r.elapsed<=reaction,1/120)
    assert.ok(!r.crash&&r.speed*MPH<=turn.limit)
  }
})

test('all 17 gates are reachable at different refresh rates with keyboard taps',()=>{
  for(const fps of [20,30,60,90,120]){
    const r=newRun(),n=Math.ceil(120/fps)
    let nextInput=0,steer,brake
    while(!r.crash&&!r.finished&&r.elapsed<130){
      if(r.elapsed>=nextInput){
        const side=(gates[r.gate]?.[1]??0)-r.x-r.vx*.12
        steer=Math.abs(side)<.57?0:Math.sign(side)
        const limit=warning(r)?.limit??Infinity
        brake=r.speed*MPH>limit-.9
        nextInput=r.elapsed+.1
      }
      for(let i=0;i<n;i++)step(r,steer,brake,false,1/(fps*n))
    }
    assert.equal(r.finished,true)
    assert.equal(r.hits,17)
    assert.equal(r.bucks,80)
    assert.ok(r.slideScore>0&&r.score>8000)
    const snapshot={...r}
    step(r,1,false,true,1/120)
    assert.deepEqual(r,snapshot)
  }
})

test('a miss resets the multiplier and a gate pays only once',()=>{
  const r=newRun()
  function pass(hit){
    const [s,x]=gates[r.gate]
    r.s=s-.1;r.x=hit?x:-x
    step(r,0,false,false,1/120)
    step(r,0,false,false,1/120)
    return r.bucks
  }
  assert.deepEqual([pass(true),pass(true),pass(false),pass(true)],[1,3,3,4])
  assert.equal(r.hits,3)
  assert.equal(r.chain,1)
})

test('riding too fast pushes the board wide and a wipeout stops the clock',()=>{
  const r=newRun()
  for(let i=0;i<120*45&&!r.crash;i++)step(r,0,false,true,1/120)
  assert.match(r.crash,/bend/)
  const snapshot={...r}
  step(r,0,true,false,1/120)
  assert.deepEqual(r,snapshot)
  assert.deepEqual(newRun().bucks,0)
})
