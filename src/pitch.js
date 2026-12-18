import { kits } from './kits.js'
import { drawPlayer } from './athletes.js'

const { PI, sin, cos, min, max, hypot, abs } = Math
const TAU = PI*2, ink = '#081b38', gold = '#ffeb37', paper = '#fffdeb'
const clamp = (v,a,b) => max(a,min(b,v))
const mix = (a,b,f) => a+(b-a)*f
const kit = ['#52ebff','#ff7650']
const depth = y => 1/(1.16-.32*y/680)
const floorX = (x,y) => 600+(x-600)*depth(y)
const floorY = y => .84*y*depth(y)
const project = (x,y) => [floorX(x,y),floorY(y)]
function path(c,pts,fill,stroke,width=1) {
  c.beginPath()
  c.moveTo(...pts[0])
  for(let i=1;i<pts.length;i++) c.lineTo(...pts[i])
  if(fill) {c.closePath(); c.fillStyle=fill; c.fill()}
  if(stroke) {c.strokeStyle=stroke; c.lineWidth=width; c.stroke()}
}
function oval(c,x,y,rx,ry,fill,stroke,width=1) {
  c.beginPath()
  c.ellipse(x,y,rx,ry,0,0,TAU)
  if(fill) {c.fillStyle=fill; c.fill()}
  if(stroke) {c.strokeStyle=stroke; c.lineWidth=width; c.stroke()}
}
function fade(g,...stops) {
  for(const [at,color] of stops) g.addColorStop(at,color)
  return g
}
function load(file) {
  const img = new Image()
  img.src = new URL('../assets/'+file,import.meta.url).href
  return img
}

// Project the painted grass once. During play, camera movement only crops this backdrop.
function paintTurf(night) {
  const surface = document.createElement('canvas')
  const dpi = 1.5
  surface.width=2000*dpi
  surface.height=1060*dpi
  const c = surface.getContext('2d',{alpha:false})
  c.scale(dpi,dpi)
  c.translate(400,64)
  const grade = night ? ['#165c59','#168366','#107464','#092c49'] :
    ['#92cd4b','#85d74a','#55bc50','#17694c']
  c.fillStyle=fade(c.createLinearGradient(0,-64,0,860),
    [0,grade[0]],[.28,grade[1]],[.6,grade[2]],[1,grade[3]])
  c.fillRect(-400,-64,2000,1060)
  for(let i=-5;i<17;i+=2) {
    const x=i*100
    path(c,[project(x,-120),project(x+100,-120),project(x+100,970),project(x,970)],
      night ? '#3bdfc423' : '#154f4830')
  }
  let seed=25726
  const rng = () => ((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  // Layer small brush marks in batches. Their size increases towards the touchline.
  for(const [color,size,count] of [
    ['#003d4110',32,5400],['#caff9e0e',27,6400],['#093d411e',6,16000],
    [night?'#a5faff20':'#fffaa934',5,21000],['#103e472a',3,26000],
    [night?'#7cffe731':'#fcffbf49',2.4,17000]
  ]) {
    c.fillStyle=color
    for(let batch=0;batch<count;batch+=500) {
      c.beginPath()
      for(let i=0;i<500;i++) {
        const x=rng()*2000-400, y=rng()*960-64
        const l=size*(.35+rng())*(.67+y/950)
        const h=l*(.08+rng()*.26)
        c.moveTo(x,y); c.lineTo(x+l*.72,y-h); c.lineTo(x+l*.53,y-h*.34)
        c.lineTo(x+l,y-h*.6); c.lineTo(x+l*.73,y+h*.27)
        c.closePath()
      }
      c.fill()
    }
  }
  // Clouds of warm sunlight and patches of cooler shade break up the mowing lines.
  for (const [x,y,r,col] of [
    [915,100,490,night?'#54f6ff33':'#fff0525f'],
    [265,455,360,night?'#12cfff26':'#efff6c33'],
    [578,845,525,night?'#06113377':'#063d4977']
  ]) {
    c.fillStyle=fade(c.createRadialGradient(x,y,0,x,y,r),[0,col],[1,col.slice(0,7)+'00'])
    c.fillRect(x-r,y-r,2*r,2*r)
  }
  c.lineJoin='round'
  c.lineCap='round'
  const chalk=night?'#bbfff0c9':'#ffffe3e6'
  function mark(points, width=3.6) {
    const pts=points.map(([x,y])=>project(x,y))
    path(c,pts,null,'#10453f36',width+2)
    path(c,pts,null,chalk,width)
  }
  function arc(x,y,r,start=0,end=TAU) {
    const pts=[]
    for(let i=0;i<=80;i++) {
      const a=mix(start,end,i/80)
      pts.push([x+r*cos(a),y+r*sin(a)])
    }
    mark(pts)
  }
  mark([[0,0],[1200,0],[1200,680],[0,680],[0,0]])
  mark([[600,0],[600,680]])
  arc(600,340,106)
  oval(c,...project(600,340),6.5,6,chalk)
  for(const x of [0,1200]) {
    const s=x? -1:1
    for(const [d,y] of [[178,120],[72,185]]) {
      mark([[x,y],[x+s*d,y],[x+s*d,680-y],[x,680-y]])
    }
    oval(c,...project(x+s*127,340),5,4.6,chalk)
    const a=Math.acos(51/94), off=x? PI:0
    arc(x+s*127,340,94,off-a,off+a)
    arc(x,0,24,x? PI/2:0,x? PI:PI/2)
    arc(x,680,24,x? PI:PI*1.5,x? PI*1.5:TAU)
  }
  // Shadows cast by the roof parapet, light towers and fence.
  const shade=night?'#04183b52':'#093a4344'
  path(c,[[-400,508],[61,570],[73,586],[195,599],[173,622],[440,655],[400,731],
    [925,802],[1012,703],[1600,730],[1600,996],[-400,996]],shade)
  path(c,[[982,642],[1600,353],[1600,701],[1165,682],[1172,663]],shade)
  path(c,[[1206,335],[1600,152],[1600,222],[1259,369]],shade)
  c.fillStyle=fade(c.createLinearGradient(0,-64,0,26),[0,'#061c38ac'],[1,'#061c3800'])
  c.fillRect(-400,-64,2000,90)
  for(let x=-420;x<1700;x+=148) {
    path(c,[[x,-64],[x+10,-64],[x-39,3],[x-50,3]],shade)
  }
  for(let i=0;i<1400;i++) {
    const x=rng()*2000-400,y=655+rng()*196, l=2+rng()*10
    path(c,[[x,y],[x+4,y-l*.62],[x+3,y-2],[x+8,y-l],[x+5,y]],
      i%3?'#002e472a':night?'#4ebcc728':'#e0ff843a')
  }
  return surface
}

// Each face of the goal has a separate mesh, shaded further back in the net.
function drawGoal(c,point,side,front,hit) {
  const x=side?1200:0, s=side?1:-1
  const post=(y,z=0,deep=false) => point(x+(deep?s*(62+hit):0),y,z)
  const a=post(220), b=post(460), A=post(220,100), B=post(460,100)
  const d=post(220,0,true), e=post(460,0,true), D=post(220,100,true), E=post(460,100,true)
  const w=clamp((b[1]-B[1])*.054,1.9,8)
  const edge=(p,q) => {
    path(c,[p,q],null,'#133554ac',w+2)
    path(c,[p,q],null,'#d9edea',w)
    path(c,[p,q],null,'#ffffff',w*.5)
  }
  if(front) {
    edge(B,b); edge(B,A)
    return
  }
  const between=(p,q,t) => [mix(p[0],q[0],t),mix(p[1],q[1],t)]
  function mesh(p,q,r,t,n,m,color) {
    path(c,[p,q,r,t],color)
    for(let i=0;i<=n;i++) path(c,[between(p,q,i/n),between(t,r,i/n)],null,'#fffef6b0',max(.55,w*.2))
    for(let i=0;i<=m;i++) path(c,[between(p,t,i/m),between(q,r,i/m)],null,'#fbffff9c',max(.55,w*.21))
  }
  path(c,[a,b,e,d],'#09294166')
  mesh(D,E,e,d,16,8,'#1647666d')
  mesh(A,D,d,a,5,8,'#f7ffff1f')
  mesh(A,B,E,D,16,5,'#eaffff54')
  mesh(B,E,e,b,5,8,'#eeffff1e')
  path(c,[a,d,e,b],null,'#f3fffbca',w*.65)
  path(c,[d,D,E,e],null,'#d1f1ebbd',w*.65)
  edge(A,a); edge(A,D); edge(B,E)
}

function soccer(c,x,y,r,rotation,power) {
  c.save()
  c.translate(x,y)
  c.scale(r,r)
  if(power) {
    const glow=fade(c.createRadialGradient(0,0,1,0,0,2.3),[0,'#fff16ba8'],[1,'#fffba900'])
    oval(c,0,0,2.3,2.3,glow)
  }
  const base=fade(c.createRadialGradient(.25,-.4,.1,0,0,1),[0,'#fff'],[.6,'#fafffc'],[1,'#9eb5d6'])
  oval(c,0,0,1,1,base,ink,.18)
  c.save()
  c.clip()
  c.rotate(rotation)
  function patch(x,y,r,angle) {
    const pts=[]
    for(let j=0;j<5;j++) {
      const a=angle+j*TAU/5
      pts.push([x+cos(a)*r,y+sin(a)*r])
    }
    path(c,pts,ink)
  }
  for(let i=0;i<5;i++) {
    const a=i*TAU/5
    path(c,[[0,0],[cos(a)*.72,sin(a)*.72]],null,'#15243cbf',.048)
    patch(cos(a)*.97,sin(a)*.97,.346,a+PI)
  }
  patch(0,0,.37,0)
  c.restore()
  oval(c,.26,-.52,.19,.085,'#ffffffda')
  c.restore()
}

function marker(c,p,x,y,playerHeight,t,secondary,lift) {
  const hero=secondary?'#ff9972':gold
  const k=clamp(playerHeight/100,.72,1.32)
  c.save()
  c.translate(x,y)
  c.scale(k,k)
  c.lineJoin='round'
  const top=-(playerHeight+lift)/k-17+sin(t*4)*1.3
  path(c,[[-8,top],[8,top],[0,top+10]],hero,ink,2.7)
  c.font='italic 1000 13px "Arial Black",Arial,sans-serif'
  c.textAlign='center'
  c.textBaseline='middle'
  const text=p.name.toUpperCase()
  const w=max(25,c.measureText(text).width/2+9)
  path(c,[[-w+4,top-23],[w+4,top-23],[w-2,top-3],[-w-2,top-3]],hero,ink,2.6)
  c.fillStyle=ink
  c.fillText(text,.5,top-12)
  function bar(offset,f,color) {
    const y=offset+16
    path(c,[[-32,y],[32,y],[30,y+6],[-34,y+6]],ink,ink,2.5)
    path(c,[[-32,y],[64*f-32,y],[64*f-34,y+6],[-34,y+6]],color)
  }
  if(p.energy<.995) bar(0,p.energy,'#5eeeff')
  if(p.charge) bar(p.energy<.995?10:0,p.charge,p.charge>.68?'#fff256':'#fff')
  c.restore()
}

// Paint the tower and fabric rail banners once per lineup and lighting scheme. They
// use the same pan as the skyline so the ties stay on their fence posts.
function rooftop(night){
  const layer=document.createElement('canvas')
  layer.width=2475;layer.height=420
  const c=layer.getContext('2d')
  c.scale(1.5,1.5)
  c.save()
  c.translate(526,15);c.scale(.94,.9)
  c.globalAlpha=night?.92:.83
  const bright=night?'#54609f':'#ffe6ae'
  const shadow=night?'#181a42':'#486496'
  const edge=night?'#0f163e':'#627d9e'
  const light=night?'#ff6085':'#c4574a'
  path(c,[[-12,157],[-3,89],[3,89],[12,157]],shadow,edge,.9)
  path(c,[[0,89],[3,89],[12,157],[6,157]],bright)
  path(c,[[-6,157],[-1,95],[2,157]],night?'#34477d':'#9cacbf')
  path(c,[[-3,93],[-19,83],[-16,75],[-6,71],[-3,67],[-2,52],[2,52],[3,67],[6,71],[16,75],[19,83],[3,93]],shadow,edge,1.3)
  path(c,[[-18,80],[18,80],[17,83],[-17,83]],light)
  path(c,[[-15,75],[15,75],[16,77],[-16,77]],bright)
  path(c,[[4,70],[17,76],[18,82],[7,88]],'#ffe3b138')
  path(c,[[0,55],[0,17]],null,edge,2.5)
  path(c,[[0,17],[0,23],[0,31]],null,light,1.6)
  oval(c,0,52,5.5,3,bright,shadow,1.3)
  oval(c,0,17,1.9,1.9,light)
  if(night){
    c.fillStyle=fade(c.createRadialGradient(0,82,1,0,82,26),[0,'#fe2e7272'],[1,'#fe2e7200'])
    c.fillRect(-30,52,60,60)
  }
  // Foreground brickwork hides the foot of the tower.
  for(let i=-2;i<=2;i++){
    const y=156-(i+3)%3*3
    c.fillStyle=night?'#222452':'#577196'
    c.fillRect(i*9-4.5,y,9,9)
    c.fillStyle=bright;c.fillRect(i*9-4.5,y,9,1.5)
  }
  c.restore()
  const order=[3,2,1,0,4,5,6,7]
  order.forEach((id,i)=>{
    const {badge,local,colors}=kits[id]
    const name=id===4?'LOCAL 30':badge+' '+local
    const side=id<4?'#1646a6':'#a81027'
    c.save();c.translate(825+(i-3.5)*214,241)
    if(i===0||i===7){
      c.translate(i===0?24:-24,0)
      c.scale(.76,1)
    }
    c.fillStyle='#00153194';c.fillRect(-96,-20,198,51)
    c.fillStyle=fade(c.createLinearGradient(-97,0,97,0),[0,side],[.52,colors[0]],[1,side])
    c.fillRect(-98,-23,196,46)
    for(const s of [-1,1]){
      c.save();c.scale(s,1)
      for(const x of [75,84]){
        path(c,[[x-4,-23],[x+1,-23],[x+6,23],[x+1,23]],paper)
      }
      for(const y of [-18,18])oval(c,93,y,1.8,1.8,ink,'#dae4ff',.8)
      c.restore()
    }
    for(const y of [-20,19]){
      c.fillStyle='#ffffff80';c.fillRect(-98,y,196,1)
    }
    c.font='31px Play, Impact, sans-serif';c.textAlign='center';c.textBaseline='middle'
    c.fillStyle='#07123189';c.fillText(name,1,4,135)
    c.fillStyle=paper;c.fillText(name,0,2,135)
    c.fillStyle=fade(c.createLinearGradient(0,-23,0,23),[0,'#ffffff22'],[.3,'#ffffff00'],[1,'#0a12313b'])
    c.fillRect(-98,-23,196,46)
    c.restore()
  })
  return layer
}

export function createPitch(canvas) {
  const c=canvas.getContext('2d',{alpha:false})
  const skyline=[load('city.webp'),load('night.webp')]
  const fields=[],banners=[]
  let bannerKits=kits
  let w=0,h=0,dpr=1,cam=600,clock=0,angle=0,shake=0,extraWidth=0
  let particles=[],trail=[],bursts=[],pulses=[]
  const stride=Array(8).fill(0)
  const resize=()=>{
    const r=canvas.getBoundingClientRect()
    w=max(1,r.width);h=max(1,r.height)
    dpr=min(2,window.devicePixelRatio||1)
    if(canvas.width!==Math.round(w*dpr)) canvas.width=Math.round(w*dpr)
    if(canvas.height!==Math.round(h*dpr)) canvas.height=Math.round(h*dpr)
  }
  resize()
  const observer=new ResizeObserver(resize)
  observer.observe(canvas)
  function reset() {
    cam=600; clock=angle=shake=extraWidth=0
    particles=[];trail=[];bursts=[];pulses=[]
    stride.fill(0)
  }
  function effect(e) {
    if(e.type==='kickoff') {
      cam=600;extraWidth=0;trail=[];bursts=[];pulses=[];particles=[]
      return
    }
    const goal=e.type==='goal'
    const strike=e.type==='shot'||e.type==='bike'
    if(!goal&&!strike&&!['burst','save','post','tackle','pass','through','lob'].includes(e.type)) return
    if(e.type!=='burst') trail=[]
    const color=kit[e.team]||paper
    const z=e.type==='bike'?65:goal?45:10
    if(goal||strike||e.type==='save'||e.type==='tackle') {
      shake=goal?5:e.type==='bike'?4:1.8
      pulses.push({...e,z,color,age:0})
    }
    const count=goal?134:strike?21:11
    for(let i=0;i<count;i++) {
      const a=Math.random()*TAU, speed=(.25+Math.random())*(goal?540:230)
      const colors=goal?[gold,paper,color,'#ff4f72','#62eeff']:strike?[gold,color,paper]:[color,paper]
      particles.push({x:e.x,y:e.y,z,age:0,time:goal?1.8:.23+Math.random()*.14,
        vx:goal?(e.team?1:-1)*speed:cos(a)*speed,vy:sin(a)*speed*.55,
        vz:goal?140+Math.random()*570:40+Math.random()*160,
        goal,color:colors[i%colors.length],spin:Math.random()*8})
    }
  }

  function draw(m,dt,{night=false,wide=false,team=0,local=false}={}) {
    if(!m) return
    if(min(2,window.devicePixelRatio||1)!==dpr) resize()
    dt=clamp(dt||0,0,.08)
    clock+=dt
    const b=m.ball, me=m.players[m.active[team]]
    const n=night?1:0
    const ratio=w/h
    // Open the framing on long passes, then ease back when play converges.
    const bx=floorX(b.x,b.y)
    const near=floorX(me.x,me.y)
    const other=m.players[m.active[1-team]]
    const far=local&&!other.hidden?floorX(other.x,other.y):near
    const left=min(near,far,bx), right=max(near,far,bx)
    const base=clamp(960*Math.pow(ratio/1.78,.49),615,1130)
    const spare=clamp((right-left)/.81-base,0,1500-base)
    extraWidth=mix(extraWidth,spare,1-Math.exp(-dt*(spare>extraWidth?15:3)))
    const visible=wide?1500:clamp(max(base+extraWidth,(right-left)/.86),base,1500)
    const sx=w/visible
    const span=min(h*.565,sx*910)
    const top=(h-span)*.806
    const horizon=top-span*64/680
    const sy=span/680
    const scale=min(sx,h/495)
    const focus=bx*.8+near*.2+clamp(b.vx*.16,-115,115)
    const edge=max(0,visible/2-158)
    const target=wide?600:clamp(focus,edge,1200-edge)
    cam=wide?600:mix(cam,target,1-Math.exp(-dt*5.2))
    const allowance=max(visible*.43,(right-left)*.5)
    if(!wide) cam=clamp(cam,right-allowance,left+allowance)
    const center=w*.5
    const point=(x,y,z=0)=>[center+(floorX(x,y)-cam)*sx,top+floorY(y)*sy-z*scale*.77*depth(y)]
    c.setTransform(dpr,0,0,dpr,0,0)
    c.lineJoin='round';c.lineCap='round'
    const jitter=shake*min(1,w/1030)
    c.translate(sin(clock*134)*jitter,cos(clock*161)*jitter)
    shake=max(0,shake-dt*23)
    const sky=skyline[n]
    c.fillStyle=night?'#0d2149':'#62a7df'
    c.fillRect(-8,-8,w+16,h+16)
    const sw=max(w*1.034,horizon*2.72), sh=horizon+max(8,horizon*.052)
    const pan=(cam-600)/950
    const skyX=center-sw*.5-clamp(pan,-.5,.5)*(sw-w)*.77
    if(sky.naturalWidth) c.drawImage(sky,skyX,horizon-sh,sw,sh+1)
    if(bannerKits!==kits){banners.length=0;bannerKits=kits}
    if(!banners[n])banners[n]=rooftop(night)
    c.drawImage(banners[n],skyX,horizon-sh,sw,sh+1)
    if(!fields[n]) fields[n]=paintTurf(night)
    c.fillStyle=night?'#0a2941':'#105a41'
    c.fillRect(-8,horizon,w+16,h-horizon+8)
    c.drawImage(fields[n],center+(-400-cam)*sx,horizon,2000*sx,1060*sy)
    // The tops of the stadium lights cast a faint beam across the touchline.
    if(night) {
      for(const x of [.049,.956]) {
        const px=skyX+sw*x, py=horizon-sh*.76, delta=x<.5?1:-1
        const beam=fade(c.createLinearGradient(px,py,px+delta*w*.32,top+h*.4),
          [0,'#d3ffff3a'],[1,'#98ddff00'])
        path(c,[[px,py],[px+delta*w*.62,top+h*.22],[px+delta*w*.09,top+h*.48]],beam)
      }
    }
    for(const side of [0,1]) {
      const [x,y]=point(side*1200,0), u=scale*.77
      path(c,[[x,y],[x,y-58*u]],null,ink,3*u)
      path(c,[[x,y],[x,y-58*u]],null,paper,1.5*u)
      c.save();c.translate(x,y-58*u);c.scale(u,u)
      const offset=sin(clock*4+side)*1.5, left=side?-48:0
      path(c,[[left,0],[left+48,offset],[left+48,19+offset],[left,19]],side?'#d41932':'#0259da',ink,1.5)
      c.fillStyle=paper;c.font='14px Play, Impact, sans-serif';c.textAlign='center'
      c.fillText(side?'RIVETS':'BOLTS',left+24,14+offset*.5,42)
      c.restore()
      if(abs(x-center)<w*.92) {
        const h=m.phase==='goal'&&m.scorer!==side ? max(0,(m.goalTimer||0)-1.2)*42 : 0
        drawGoal(c,point,side,false,h)
      }
    }

    if(m.lesson && b.owner===0){
      // Project the tutorial cue onto the turf, clear of the ball and name tag.
      for(let i=0;i<3;i++){
        const x=me.x+76+i*25
        const arrow=[[0,-22],[13,-22],[29,0],[13,22],[0,22],[16,0]]
        path(c,arrow.map(([dx,dy])=>point(x+dx,me.y+dy)),gold,ink,1.5)
      }
    }
    const players=m.players.filter(p=>!p.hidden).sort((a,b)=>a.y-b.y)
    const active=p=>m.active[p.team]===p.id&&(local||p.team===team)
    const size=y=>max(.30,.68*scale*depth(y))
    for(const p of players) {
      const [x,y]=point(p.x,p.y), k=size(p.y)
      c.save(); c.translate(x,y); c.scale(k,k)
      const s=night?(p.x<600?1:-1):-1
      c.save(); c.scale(s,1)
      // Long angled shadows and a tighter footprint keep the boots grounded.
      path(c,[[-20,2],[12,-3],[33,3],[64,10],[62,19],[39,17],[17,9]],'#092c4456')
      oval(c,0,0,36,10,'#042a435e')
      oval(c,0,0,27,6,'#04243e55')
      c.restore()
      if(active(p)) {
        const color=p.team!==team?'#ff8857':gold
        oval(c,0,0,44,14,color+'2b',ink,6.3)
        oval(c,0,0,44,14,null,color,3.8)
        if(p.charge) oval(c,0,0,45+p.charge*8,14+p.charge*3,null,paper,1.7)
      }
      c.restore()
      const speed=hypot(p.vx,p.vy)
      stride[p.id]+=dt*speed*.061
      if(p.burst&&dt) bursts.push({x:p.x,y:p.y,team:p.team,age:0})
    }
    const [gx,gy]=point(b.x,b.y)
    const [ballX,ballY]=point(b.x,b.y,b.z+12)
    const radius=max(6.7,10.5*scale*depth(b.y))
    oval(c,gx,gy,radius*1.18,radius*.45,'#05213678')
    const speed=hypot(b.vx,b.vy)
    if(b.owner===-1&&speed>300&&dt) trail.push({x:b.x,y:b.y,z:b.z+12,age:0})
    trail=trail.filter(p=>(p.age+=dt)<.18)
    bursts=bursts.filter(p=>(p.age+=dt)<.2)
    for(const v of bursts) {
      const [x,y]=point(v.x,v.y,10)
      c.globalAlpha=.5*(1-v.age/.2)
      oval(c,x,y,23*scale,6*scale,kit[v.team],paper,1.5)
    }
    c.globalAlpha=1
    const tailColor=kit[m.players[b.last]?.team||0]
    for(let i=1;i<trail.length;i++) {
      const from=trail[i-1], to=trail[i], f=1-from.age/.18
      const a=point(from.x,from.y,from.z), z=point(to.x,to.y,to.z)
      c.globalAlpha=f
      path(c,[a,z],null,tailColor,radius*f*(b.power?2.1:1.16))
      path(c,[a,z],null,paper,radius*f*.58)
      if(b.power) path(c,[[a[0],a[1]-radius],[z[0],z[1]-radius]],null,gold,radius*f*.24)
    }
    c.globalAlpha=1

    for(const p of players) {
      const [x,y]=point(p.x,p.y), k=size(p.y)
      if(x<-90||x>w+90) continue
      c.save(); c.translate(x,y); c.scale(k,k)
      drawPlayer(c,{...p,stride:stride[p.id]},clock,m.phase!=='play'&&p.team===m.scorer)
      c.restore()
    }
    angle+=dt*(b.vx+.33*b.vy)/19
    soccer(c,ballX,ballY,radius,angle,b.power)
    for(const side of [0,1]) drawGoal(c,point,side,true,0)
    pulses=pulses.filter(p=>(p.age+=dt)<.31)
    for(const p of pulses) {
      const [x,y]=point(p.x,p.y,p.z)
      const f=p.age/.31,r=(18+86*f)*scale
      c.globalAlpha=1-f
      oval(c,x,y,r,r*.87,null,paper,4*(1-f))
      oval(c,x,y,r*.85,r*.74,null,p.color,2)
    }
    particles=particles.filter(p=>(p.age+=dt)<p.time)
    for(const p of particles) {
      p.x+=p.vx*dt; p.y+=p.vy*dt; p.vz-=680*dt; p.z+=p.vz*dt
      if(p.z<0) continue
      const [x,y]=point(p.x,p.y,p.z)
      c.save()
      c.globalAlpha=min(1,(p.time-p.age)*5)
      c.translate(x,y); c.rotate(p.goal?p.spin+p.age*11:Math.atan2(p.vy-p.vz,p.vx))
      c.scale(scale,scale)
      if(p.goal) {
        c.fillStyle=p.color
        c.fillRect(-5,-2,10,5*cos(p.spin+clock*7))
      } else path(c,[[-12,0],[2,-2],[7,0],[2,2]],p.color)
      c.restore()
    }
    c.globalAlpha=1
    const edges=fade(c.createRadialGradient(center,h*.5,0,center,h*.5,hypot(w,h)*.55),
      [0,'#03153100'],[.62,'#03153100'],[1,night?'#030c337a':'#02174251'])
    c.fillStyle=edges
    c.fillRect(-8,-8,w+16,h+16)
    const tags=players.filter(active).map(p=>{
      const [x,y]=point(p.x,p.y)
      const height=123*size(p.y)
      const k=clamp(height/100,.72,1.32)
      return {p,x:clamp(x,45*k,w-45*k),y,height,k,top:y-height,lift:0}
    })
    // Keep the two labels legible when local opponents tackle one another.
    if(tags.length===2) {
      const [a,b]=tags.sort((a,b)=>a.top-b.top)
      if(abs(a.x-b.x)<40*(a.k+b.k)) a.lift=max(0,34*b.k-(b.top-a.top))
    }
    for(const tag of tags) {
      const {p,x,y,height,lift}=tag
      marker(c,p,x,y,height,clock,p.team!==team,lift)
    }
  }
  return {draw,effect,reset}
}
