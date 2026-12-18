import test from 'node:test'
import assert from 'node:assert/strict'
import { Match, Warmup } from '../src/sim.js'

const tick = 1 / 120
function play(match, seconds, a = {}, b = {}) {
  for (let i=0; i<Math.round(seconds*120); i++) match.step(tick,[a,b])
}
const events = (m,type) => m.events.filter(e => e.type === type)

test('tutorial gives Wilson the pitch alone and waits at each step without a clock', () => {
  const m = new Warmup()
  assert.deepEqual(m.players.filter(p=>!p.hidden).map(p=>p.name),['Wilson'])
  play(m,2,{x:-1,pass:true,shoot:true,burst:true})
  assert.equal(m.lesson,'move')
  assert.equal(m.ball.owner,0)
  play(m,5,{x:1})
  assert.equal(m.lesson,'dash')
  assert.ok(m.players[0].x<710)
  play(m,5,{x:1,burst:true})
  assert.equal(m.lesson,'shoot')
  assert.equal(events(m,'burst').length,1)
  assert.equal(m.time,90)
  assert.deepEqual(m.score,[0,0])
})

test('tutorial shots score on release and wait for the player to start a new match', () => {
  for (const hold of [tick,.8]) {
    const m = new Warmup()
    play(m,.6,{x:1})
    play(m,tick,{burst:true})
    play(m,hold,{shoot:true})
    assert.equal(m.ball.owner,0)
    play(m,3)
    assert.equal(m.lesson,'done')
    assert.equal(events(m,'shot').length,1)
    assert.equal(events(m,'goal').length,1)
    assert.deepEqual(m.score,[1,0])
    assert.equal(m.phase,'goal')
  }
})

test('Wilson starts with the ball and either local player can move independently', () => {
  const m = new Match('local')
  assert.equal(m.time,90)
  assert.deepEqual(m.active,[0,4])
  assert.equal(m.ball.owner,0)
  assert.equal(m.players[0].name,'Wilson')
  play(m,.3,{x:1},{y:-1})
  assert.ok(m.players[0].x > 625)
  assert.ok(m.players[4].y < 290)
  assert.ok(m.ball.x > m.players[0].x)
  play(m,.2,{x:1,burst:true},{swap:true})
  assert.notEqual(m.active[1],4)
  assert.ok(m.players[0].burst > 0)
  assert.ok(m.players[0].energy < 1)
  assert.equal(events(m,'burst').length,1)
})

test('directional passes select different teammates and do not retrigger when held', () => {
  for (const [y,id] of [[-1,1],[1,2]]) {
    const m = new Match('local')
    play(m,tick,{pass:true,y})
    assert.equal(m.active[0],id)
    assert.equal(m.ball.owner,-1)
    play(m,.6,{pass:true})
    assert.equal(m.ball.owner,id)
    assert.equal(events(m,'pass').length,1)
  }
})

test('a through ball leads the runner forward', () => {
  const m = new Match('practice')
  play(m,tick,{through:true,y:1})
  assert.equal(m.active[0],2)
  assert.equal(events(m,'through').length,1)
  assert.ok(m.ball.vy>0)
  const crossing = m.ball.x + (m.players[2].y-m.ball.y)*m.ball.vx/m.ball.vy
  assert.ok(crossing > m.players[2].x+90)
})

test('press wins a local tackle, interrupts charging and briefly stuns the dribbler', () => {
  const m = new Match('local')
  m.players[4].x = 635
  m.players[0].immune = 0
  play(m,tick,{shoot:true},{pass:true})
  assert.equal(m.ball.owner,4)
  assert.equal(m.players[0].charge,0)
  assert.ok(m.players[0].stun > 0)
  assert.equal(events(m,'tackle')[0].team,1)
})

test('quick shot comes off on release and keeper returns the ball in practice', () => {
  const m = new Match('practice')
  play(m,.08,{shoot:true})
  assert.equal(m.ball.owner,0)
  play(m,tick)
  assert.equal(m.ball.owner,-1)
  assert.equal(m.ball.power,false)
  assert.ok(m.ball.vx > 700)
  play(m,.92)
  assert.equal(m.ball.owner,7)
  assert.equal(events(m,'save').length,1)
  play(m,.6)
  assert.equal(m.ball.owner,0)
})

test('full power shot, frozen goal, then practice resets to Wilson without a score limit', () => {
  const m = new Match('practice')
  assert.deepEqual(m.players.filter(p=>p.hidden).map(p=>p.id),[4,5,6])
  for (let i=1; i<=4; i++) {
    play(m,.8,{shoot:true})
    assert.equal(m.players[0].charge,1)
    play(m,.7)
    assert.ok(m.ball.power)
    assert.equal(m.phase,'goal')
    assert.equal(m.scorer,0)
    assert.equal(m.score[0],i)
    const x = m.ball.x
    play(m,.5)
    assert.equal(m.ball.x,x)
    play(m,1.25)
    assert.equal(m.phase,'play')
    assert.equal(m.ball.owner,0)
  }
  assert.equal(m.time,90)
})

test('lob and timed shoot trigger the airborne bicycle finish', () => {
  const m = new Match('practice')
  play(m,tick,{lob:true})
  play(m,.5,{shoot:true})
  assert.equal(events(m,'bike')[0].id,1)
  assert.ok(m.players[1].bike > 0)
  assert.ok(m.ball.vx > 1000)
  assert.ok(m.ball.power)
  play(m,.6)
  assert.equal(m.phase,'goal')
})

test('CPU pressures an idle player and finishes a first-to-three match', () => {
  for (const level of ['easy','normal','hard']) {
    const m = new Match('cpu',level)
    play(m,96)
    assert.ok(events(m,'tackle').some(e=>e.team === 1))
    assert.ok(events(m,'shot').some(e=>e.team === 1))
    assert.deepEqual(m.score,[0,3],level)
    assert.equal(m.phase,'over')
    assert.equal(events(m,'over').length,1)
  }
})

function crossLine(m, x=1199,y=340,z=10) {
  Object.assign(m.ball,{owner:-1,x,y,z,vx:640,vy:0,vz:0,last:0,flight:.5})
  m.step(tick)
}

test('out of bounds and above-bar shots rebound, real goal hands kickoff to the other team', () => {
  const m = new Match('local')
  crossLine(m,1199,201)
  assert.ok(m.ball.vx < 0)
  crossLine(m,1199,340,120)
  assert.ok(m.ball.vx < 0)
  assert.equal(m.score[0],0)
  crossLine(m)
  assert.equal(m.score[0],1)
  const time = m.time
  play(m,1)
  assert.equal(m.time,time)
  play(m,.8)
  assert.equal(m.ball.owner,4)
  assert.equal(m.phase,'play')
  m.time = .002
  play(m,tick)
  assert.equal(m.phase,'over')
})

test('a tie goes to sudden death and ends on the next goal', () => {
  const m = new Match('cpu')
  m.time = .002
  play(m,tick)
  assert.equal(m.sudden,true)
  assert.equal(m.phase,'play')
  crossLine(m)
  play(m,1.8)
  assert.equal(m.phase,'over')
  assert.deepEqual(m.score,[1,0])
})

test('an equalizer on the last tick restarts in sudden death', () => {
  const m = new Match('local')
  m.score[1] = 1
  m.time = tick
  crossLine(m)
  play(m,1.75)
  assert.equal(m.phase,'play')
  assert.equal(m.sudden,true)
  assert.deepEqual(m.score,[1,1])
  assert.equal(m.ball.owner,4)
  assert.equal(events(m,'sudden').length,1)
})

test('a practice save resets the shooter away from the goal line', () => {
  const m = new Match('practice')
  play(m,3,{x:1})
  assert.ok(events(m,'save').length)
  assert.equal(m.score[0],0)
  assert.equal(m.ball.owner,0)
  assert.ok(m.players[0].x < 860)
})
