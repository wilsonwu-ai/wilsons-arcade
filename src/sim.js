// All distances are in pitch units. The renderer owns interpolation and effects.
const W = 1200, H = 680, MID = 340, G = 780
const names = ['Wilson', 'Luna', 'Kai', 'GK', 'Rio', 'Mae', 'Jay', 'GK']
const clamp = (v, lo, hi) => Math.max(lo, Math.min(v, hi))
const dir = team => team === 0 ? 1 : -1
const dist = (p, q) => Math.hypot(p.x - q.x, p.y - q.y)
const approach = (v, target, step) => v + clamp(target - v, -step, step)
const unit = (x, y) => {
  const length = Math.hypot(x, y) || 1
  return [x / length, y / length]
}
const neutral = () => ({x:0, y:0})
const settings = {
  easy:   {speed: 153, delay: .55, keeper: 89, accuracy: 48},
  normal: {speed: 185, delay: .30, keeper: 125, accuracy: 24},
  hard:   {speed: 210, delay: .15, keeper: 168, accuracy: 10}
}

export class Match {
  constructor(mode, difficulty = 'normal') {
    this.mode = mode
    this.difficulty = difficulty
    this.cpu = settings[difficulty] || settings.normal
    this.time = 90
    this.score = [0, 0]
    this.sudden = false
    this.scorer = -1
    this.events = []
    this.elapsed = 0
    this.seed = 42
    this.prev = [neutral(), neutral()]
    this.players = names.map((name, id) => ({
      name, id, team: id >> 2, keeper: id % 4 === 3,
      hidden: mode === 'practice' && id >= 4 && id < 7
    }))
    this.ball = {}
    this.kickoff(0)
  }

  random() {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0
    return this.seed / 4294967296
  }

  emit(type, p, team = p.team) {
    this.events.push({type, x:p.x, y:p.y, team, id:p.id ?? this.ball.last})
  }

  kickoff(team) {
    this.phase = 'play'
    this.active = [0, 4]
    this.receiver = -1
    this.goalTimer = 0
    this.started = this.elapsed
    for (const p of this.players) {
      const [x, y] = [[p.team === team ? 578 : 364, MID], [425, 156], [294, 505], [37, MID]][p.id % 4]
      Object.assign(p, {
        x:p.team ? W-x : x, y:p.team ? H-y : y, face:dir(p.team),
        vx:0, vy:0, kick:0, stun:0, burst:0, bike:0, energy:1, charge:0,
        immune:0, tackleWait:0, holding:0, volley:0, pressing:false
      })
    }
    Object.assign(this.ball, {
      owner:team*4, last:team*4, x:600, y:MID, z:0, vx:0, vy:0, vz:0,
      power:false, flight:0, shot:false
    })
    this.players[team*4].immune = .65
    this.emit('kickoff', this.players[team*4])
  }

  step(dt, inputs = []) {
    if (this.phase === 'over') return
    if (this.phase === 'goal') {
      this.goalTimer -= dt
      if (this.goalTimer <= 1e-9) {
        const tied = this.score[0] === this.score[1]
        const endsMatch = this.score[this.scorer] >= 3 || this.sudden || (this.time <= 0 && !tied)
        if (this.mode !== 'practice' && endsMatch) this.finish()
        else {
          this.kickoff(this.mode === 'practice' ? 0 : 1-this.scorer)
          if (this.time <= 0) this.startSuddenDeath()
        }
      }
      return
    }
    this.elapsed += dt
    if (this.mode !== 'practice' && !this.sudden) this.time = this.time <= dt + 1e-9 ? 0 : this.time - dt
    for (const p of this.players) {
      for (const key of ['stun','kick','burst','bike','immune','tackleWait','volley']) {
        p[key] = Math.max(0, p[key] - dt)
      }
      p.energy = Math.min(1, p.energy + dt * .23)
      p.holding = p.id === this.ball.owner ? p.holding + dt : 0
      p.pressing = false
    }
    // Only control one athlete per input, even when a pass changes the selection.
    const controlled = new Set()
    for (let team=0; team<(this.mode === 'local' ? 2 : 1); team++) {
      const input = inputs[team] || neutral()
      const prev = this.prev[team]
      if (input.swap && !prev.swap) this.swap(team, input)
      const p = this.players[this.active[team]]
      controlled.add(p.id)
      this.human(p, input, prev, dt)
      this.prev[team] = {...input}
    }
    const chasers = [this.nearest(0), this.nearest(1)]
    for (const p of this.players) {
      if (p.hidden || controlled.has(p.id)) continue
      if (p.keeper) this.keeper(p, dt)
      else this.bot(p, chasers[p.team], dt)
    }
    this.contest()
    const b = this.ball
    if (b.owner === -1) this.freeBall(dt)
    else {
      const p = this.players[b.owner]
      const [dx,dy] = Math.hypot(p.vx,p.vy) > 25 ? unit(p.vx,p.vy) : [p.face,0]
      b.x = p.x + dx * 22
      b.y = clamp(p.y + dy*22, 9, H-9)
      b.z = 0
      b.vx = p.vx
      b.vy = p.vy
      if (!this.checkGoal()) b.x = clamp(b.x, 8, W-8)
    }
    if (this.phase === 'play' && this.time <= 0 && !this.sudden) {
      if (this.score[0] !== this.score[1]) this.finish()
      else this.startSuddenDeath()
    }
  }

  nearest(team, except = -1) {
    const outfield = this.players.slice(team*4, team*4+3).filter(p => !p.hidden && p.id !== except)
    return outfield.sort((a, b) => dist(a,this.ball)-dist(b,this.ball))[0]
  }

  swap(team, input) {
    if (this.players[this.ball.owner]?.team === team) return
    const from = this.players[this.active[team]]
    const target = (input.x || input.y) ? this.target(from,input) : this.nearest(team, from.id)
    if (target) this.active[team] = target.id
  }

  move(p, x, y, speed, dt) {
    if (p.stun || p.bike) x = y = 0
    if (p.burst && !p.stun) {
      x = p.bx
      y = p.by
      speed = 425
    }
    const f = Math.min(1, dt * (p.burst ? 34 : 22))
    p.vx += (speed*x - p.vx)*f
    p.vy += (speed*y - p.vy)*f
    if (Math.abs(x) > .08) p.face = Math.sign(x)
    p.x = clamp(p.x + p.vx*dt, 17, W-17)
    p.y = clamp(p.y + p.vy*dt, 17, H-17)
  }

  human(p, input, prev, dt) {
    const b = this.ball
    const has = b.owner === p.id
    let [x,y] = unit(input.x || 0, input.y || 0)
    if (!p.stun && !p.bike) {
      if (input.burst && !prev.burst && p.energy >= .45 && !p.burst) {
        p.bx = x || (y ? 0 : p.face)
        p.by = y
        p.burst = .34
        p.energy -= .45
        this.emit('burst', p)
      }
      if (has) {
        const type = ['lob','through','pass'].find(key => input[key] && !prev[key])
        if (type) this.pass(p, this.target(p,input), type)
        else if (input.shoot) p.charge = Math.min(1, p.charge + dt/.72)
        else if (prev.shoot && p.charge) this.shoot(p, input.y || 0)
      } else if (b.owner === -1) {
        if (input.shoot) p.volley = .32
        if (!x && !y && (this.receiver === p.id || p.volley)) [x,y] = this.intercept(p)
      } else if (this.players[b.owner].team !== p.team && input.pass) {
        p.pressing = true
        if (!x && !y) [x,y] = unit(b.x-p.x, b.y-p.y)
      }
    }
    this.move(p,x,y, p.charge ? 178 : has ? 223 : 245, dt)
  }

  intercept(p) {
    const b = this.ball
    const lead = Math.min(.22, dist(b,p)/950)
    const x = b.x + b.vx*lead - p.x, y = b.y + b.vy*lead - p.y
    return Math.hypot(x,y) < 8 ? [0,0] : unit(x,y)
  }

  bot(p, chaser, dt) {
    const b = this.ball
    const owner = this.players[b.owner]
    const sign = dir(p.team)
    const cpu = this.mode === 'cpu' && p.team === 1
    const speed = cpu ? this.cpu.speed : 179
    if (p === owner && !p.stun) {
      const gap = p.team ? p.x : W-p.x
      const nearest = this.nearest(1-p.team)
      const danger = nearest && dist(p,nearest)<110
      if (p.holding > (gap < 145 ? .075 : this.cpu.delay)) {
        if (gap < 345 && Math.abs(p.y-MID) < 188) {
          p.charge = .25 + this.random()*.55
          this.shoot(p,0,true)
          return
        }
        const target = this.target(p,{x:sign, y:0})
        if (danger && target && (target.x-p.x)*sign > 22) {
          this.pass(p,target,'through')
          return
        }
      }
      const [x,y] = unit(sign*240, MID-p.y + Math.sin(this.elapsed*2)*60)
      this.move(p,x,y,speed,dt)
      return
    }
    if (b.owner === -1 && (this.receiver === p.id || (p === chaser && this.players[this.receiver]?.team !== p.team))) {
      const [x,y] = this.intercept(p)
      this.move(p,x,y,speed,dt)
      return
    }
    const defend = (owner || this.players[b.last]).team !== p.team
    // Let the player settle at kickoff before applying pressure.
    const waiting = owner?.id === 0 && owner.holding > this.elapsed-this.started - .01 &&
      Math.abs(owner.x-578) < 60 && Math.abs(owner.y-MID) < 60
    const delay = waiting ? .9 + 2*this.cpu.delay : cpu ? this.cpu.delay : .4
    if (defend && p === chaser && this.elapsed-this.started > delay) {
      const [x,y] = unit(b.x-p.x, b.y-p.y)
      p.pressing = true
      this.move(p,x,y,speed,dt)
      return
    }
    // Stretch the attack across two lanes. In defense the spare players cover goal.
    const role = p.id % 4
    const upper = role === 1 || (role === 0 && (defend ? chaser : owner)?.id % 4 === 1)
    const lane = upper ? 152 : 528
    const advance = role === 2 && owner?.id % 4 !== 1 ? -145 : 205
    const tx = defend ? b.x*.53 + (p.team ? 530 : 34) : clamp(b.x+advance*sign,95,W-95)
    const ty = defend ? lane*.54 + b.y*.46 : lane + 32*Math.sin(this.elapsed*1.6 + p.id)
    const [x,y] = unit(tx-p.x, ty-p.y)
    this.move(p,x,y,Math.min(speed, Math.hypot(tx-p.x,ty-p.y)*4),dt)
  }

  keeper(p, dt) {
    const b = this.ball
    if (b.owner === p.id) {
      p.vy = 0
      if (p.holding > .45) {
        if (this.mode === 'practice') {
          this.kickoff(0)
        } else {
          // A short outlet can trap an idle team in front of its own goal.
          const options = this.players.filter(q => q.team === p.team && !q.keeper && !q.hidden)
          this.pass(p, options.sort((a,b) => dist(b,p)-dist(a,p))[0], 'through')
        }
      }
      return
    }
    const tracking = b.owner === -1 && b.vx*dir(p.team) < 0
    const lead = tracking ? .035 : 0
    const target = MID + clamp((b.y + b.vy*lead - MID)*(tracking ? .96 : .58),-107,107)
    const speed = p.team && this.mode !== 'local' ? this.cpu.keeper : 125
    const old = p.y
    if (!tracking || b.flight > .10) p.y = approach(old,target,speed*dt)
    p.vy = (p.y-old)/dt
    if (this.players[b.last].team !== p.team && Math.abs(b.x-p.x)<13 && b.z<82 &&
        Math.abs(b.y-p.y) < (b.power ? 26 : 36)) {
      this.take(p)
      this.emit('save',p)
    }
  }

  contest() {
    const owner = this.players[this.ball.owner]
    if (!owner || owner.keeper || owner.immune || owner.burst) return
    for (const p of this.players) {
      if (p.hidden || p.team === owner.team || p.keeper || p.stun || p.kick || p.bike || p.tackleWait) continue
      const reach = p.burst ? 56 : p.pressing ? 39 : 24
      if (dist(p, this.ball) > reach && dist(p,owner) > reach*.75) continue
      owner.stun = .42
      owner.burst = 0
      p.tackleWait = .6
      this.take(p)
      this.emit('tackle', p)
      return
    }
  }

  take(p) {
    const b = this.ball
    if (b.owner >= 0) this.players[b.owner].charge = 0
    Object.assign(b, {owner:p.id,last:p.id,z:0,vx:0,vy:0,vz:0,power:false,shot:false})
    this.receiver = -1
    p.immune = .45
    p.holding = 0
    if (!p.keeper) this.active[p.team] = p.id
  }

  target(p,input) {
    const [x,y] = unit(input.x || (input.y ? 0 : dir(p.team)), input.y || 0)
    let best, high = -Infinity
    for (const q of this.players) {
      if (q === p || q.team !== p.team || q.keeper || q.hidden) continue
      const score = ((q.x-p.x)*x + (q.y-p.y)*y)/Math.max(dist(q,p),1) - dist(q,p)*.0004 - q.stun
      if (score > high) { best = q; high = score }
    }
    return best
  }

  launch(p,type,tx,ty,speed,vz,z,power) {
    const b = this.ball
    const [x,y] = unit(tx-b.x,ty-b.y)
    Object.assign(b, {owner:-1,last:p.id,flight:0,x:b.x,y:b.y,z,vx:speed*x,vy:speed*y,vz,
      power,shot:type === 'shot' || type === 'bike'})
    p.kick = type === 'bike' ? 0 : .23
    p.bike = type === 'bike' ? .58 : 0
    p.face = Math.sign(x) || p.face
    p.charge = p.volley = 0
    this.emit(type,p)
  }

  pass(p, q, type) {
    if (!q) return
    const lob = type === 'lob'
    const lead = type === 'through' ? 122 : lob ? 72 : 0
    const tx = clamp(q.x + dir(p.team)*lead + q.vx*.1, 55, W-55)
    const ty = clamp(q.y + q.vy*.1, 30, H-30)
    const length = Math.hypot(tx-this.ball.x,ty-this.ball.y)
    const duration = clamp(length/615,.89,1.2)
    this.receiver = q.id
    this.active[p.team] = q.id
    this.launch(p,type,tx,ty,lob ? length/duration : type === 'through' ? 704 : 600,
      lob ? G*duration*.5 : 52,4,false)
  }

  shoot(p, aim, ai = false, bike = false) {
    const keeper = this.players[p.team ? 3 : 7]
    const side = Math.abs(aim) > .18 ? Math.sign(aim) : keeper.y >= MID ? -1 : 1
    const power = bike || p.charge >= .68
    const error = ai ? this.cpu.accuracy*(2*this.random()-1) : 0
    const y = MID + side*(bike ? 98 : 77+22*p.charge) + error
    this.receiver = -1
    this.launch(p,bike ? 'bike' : 'shot', p.team ? 0 : W,y,
      bike ? 1280 : 740 + 360*p.charge, bike ? -46 : 117+118*p.charge,
      bike ? clamp(this.ball.z,54,84) : 8,power)
  }

  freeBall(dt) {
    const b = this.ball
    b.flight += dt
    b.x += b.vx*dt
    b.y += b.vy*dt
    b.vz -= G*dt
    b.z += b.vz*dt
    if (b.z <= 0) {
      b.z = 0
      b.vz = b.vz < -80 ? -b.vz*.35 : 0
      const speed = Math.hypot(b.vx,b.vy)
      const drag = Math.max(0,1-(b.shot ? 275 : 525)*dt/(speed || 1))
      b.vx *= drag
      b.vy *= drag
    }
    if (this.checkGoal()) return
    if (b.y < 8 || b.y > H-8) {
      b.y = clamp(b.y,8,H-8)
      b.vy *= -.69
    }
    if (b.x < 0 || b.x > W) {
      b.x = clamp(b.x,0,W)
      b.vx *= -.62
      b.power = false
      this.emit('post',b,this.players[b.last].team)
    }
    for (const p of this.players) {
      if (p.hidden || p.keeper || p.stun || p.bike || (p.id === b.last && b.flight < .25)) continue
      if (this.players[b.last].keeper && p.team !== this.players[b.last].team && b.flight < .19) continue
      const d = dist(p,b)
      if (p.volley && b.z > 18 && b.z < 104 && d < 68) {
        this.shoot(p,0,false,true)
        return
      }
      if (b.z > 27 || d > (b.power ? 14 : b.shot ? 19 : 33)) continue
      if (p.team === this.players[b.last].team && b.shot && b.flight < .55) continue
      this.take(p)
      return
    }
  }

  checkGoal() {
    const b = this.ball
    if ((b.x > 0 && b.x < W) || b.y < 220 || b.y > 460 || b.z > 100) return false
    this.scorer = b.x >= W ? 0 : 1
    this.score[this.scorer]++
    this.phase = 'goal'
    this.goalTimer = 1.75
    this.emit('goal',b,this.scorer)
    return true
  }

  startSuddenDeath() {
    this.sudden = true
    this.emit('sudden',this.ball,-1)
  }

  finish() {
    this.phase = 'over'
    this.emit('over',this.ball,this.score[0] > this.score[1] ? 0 : 1)
  }
}

// Keep the match physics, but limit inputs to each drill so a held direction
// can't carry Wilson past the goal while the player reads the next prompt.
export class Warmup extends Match {
  constructor() {
    super('practice')
    for (const p of this.players) p.hidden = p.id !== 0
    this.lesson = 'move'
  }

  step(dt, [input = {}] = []) {
    if (this.phase === 'goal') {
      this.goalTimer -= dt
      return
    }
    const p = this.players[0]
    const drill = {x:0, y:0}
    if (this.lesson === 'move') drill.x = Math.max(0, input.x || 0)
    if (this.lesson === 'dash') drill.burst = input.burst
    if (this.lesson === 'shoot') drill.shoot = input.shoot
    super.step(dt, [drill])
    if (this.lesson === 'move' && p.x >= 680) this.lesson = 'dash'
    if (this.lesson === 'dash' && p.burst) this.lesson = 'shoot'
    if (this.phase === 'goal') this.lesson = 'done'
  }
}
