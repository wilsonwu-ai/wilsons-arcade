import {kits} from './kits.js'

// A local, right-facing skeleton. The hips are the root, the ground is y=0.
// The front/back ordering of the limbs stays stable during the stride.
const ink = '#0a1530', white = '#fffef1', gold = '#ffd536'
// Skin, shade, hair, reflected light
const roster = [
  ['#ffbf83','#cf7451','#10192c','#344869'],
  ['#ffdeb0','#df895d','#2a194c','#694ba3'],
  ['#b76037','#723239','#ffac37','#ffe484'],
  ['#e9955b','#a44a37','#31223c','#624168'],
  ['#f7a065','#c35d43','#ffdf92','#fffdec'],
  ['#ffcf98','#d67653','#6f213c','#db4860'],
  ['#985039','#622c36','#20162f','#5d354f'],
  ['#ec985f','#a34939','#981f32','#ff6640']
]
const {sin,cos,PI,min,max,hypot,atan2,sqrt} = Math
const clamp = t => min(1,max(0,t))
const mix = (a,b,t) => a + (b-a)*t
const cache = new Map()
function shape(c,d,fill,stroke=ink,w=2.7) {
  let path = cache.get(d)
  if (!path) { path = new Path2D(d); cache.set(d,path) }
  if (fill) { c.fillStyle=fill; c.fill(path) }
  if (stroke) { c.strokeStyle=stroke; c.lineWidth=w; c.stroke(path) }
}
function oval(c,x,y,rx,ry,fill,stroke,w=2.4) {
  c.beginPath(); c.ellipse(x,y,rx,ry,0,0,PI*2)
  c.fillStyle=fill; c.fill()
  if (stroke) { c.strokeStyle=stroke; c.lineWidth=w; c.stroke() }
}
function line(c,x,y,X,Y,color,w) {
  c.beginPath(); c.moveTo(x,y); c.lineTo(X,Y)
  c.strokeStyle=color; c.lineWidth=w; c.stroke()
}
function local(c,x,y,r=0) {
  c.save(); c.translate(x,y); c.rotate(r)
}
// Orient a tapered segment along a pair of joints.
function segment(c,x,y,X,Y,len) {
  local(c,x,y,atan2(x-X,Y-y)); c.scale(1,hypot(X-x,Y-y)/len)
}

function leg(c,skin,kit,x,y,X,Y,angle,near,id,face) {
  const [tone,shade] = skin, [base,dark,lit,shorts,trim] = kit
  const dx=X-x,dy=Y-y,d=hypot(dx,dy)||1
  const bend = max(2,sqrt(max(0,19*19-d*d/4)))
  const kx=x+dx*.5+dy/d*bend, ky=y+dy*.5-dx/d*bend
  line(c,x,y,kx,ky,ink,14)
  line(c,kx,ky,X,Y,ink,12.7)
  line(c,x,y,kx,ky,near?tone:shade,9.6)
  line(c,kx,ky,X,Y,near?tone:shade,8.5)
  segment(c,kx,ky,X,Y,19)
  shape(c,'M-5 3 L5 3 4 18 -4 18 -5.4 9Z',near?base:dark,ink,1.5)
  shape(c,'M-5 4 H5 V6.5 H-5Z',white,null)
  shape(c,'M-5 8 H5 V9 H-5Z',trim,null)
  if (near) shape(c,'M2 10 H4 L3 16 H1Z',lit,null)
  c.restore()
  segment(c,x,y,kx,ky,19)
  shape(c,'M-7 -3 Q0 -8 7 -4 L8.5 11.5 4 14 -8 14Z',shorts,ink,2.6)
  shape(c,'M-6 2 L-4 1 -3 12 -6 12Z',near?lit:base,null)
  shape(c,'M-3 1 L4 2 7 11Z',ink,null)
  if(near){
    local(c,1.4,10)
    c.scale(face,1)
    c.font='900 7.3px Arial, sans-serif'
    c.textBaseline='middle';c.textAlign='center';c.fillStyle=white
    c.fillText(kits[id].number,0,0,8)
    c.restore()
  }
  c.restore()

  local(c,X,Y,angle)
  const boot=id<4?gold:'#fcfcff'
  shape(c,'M-5 -3 Q-1 0 3 -3 L7 0 Q15 1 13 5 L10 6 9 8 6 8 5 6 -1 6 -2 8 -5 8 -5 6 Q-8 4 -5 -3Z',ink,ink,1.8)
  shape(c,'M-5 -2 Q0 1 3 -2 L7 1 Q13 1 12 4 L-5 4Z',boot,null)
  shape(c,'M-4 1 L3 1 0 3 -4 3Z',dark,null)
  line(c,6,1,4,2.8,ink,1.3)
  c.restore()
}

function arm(c,skin,kit,x,y,rot,elbow,near,keeper,id) {
  const [tone,shade] = skin, [base,dark,lit,,trim] = kit
  local(c,x,y,rot)
  // Upper arm and the elbow's shadow.
  line(c,0,2,0,14,ink,13)
  line(c,0,1,0,14,near?tone:shade,8.5)
  shape(c,'M-6 -2 Q-1 -8 5 -3 L7 8 Q3 10 -7 9Z',dark,ink,2.4)
  if(id===4){
    shape(c,'M-6 5 L5 5 6 8 -6 9Z',trim,null)
    for(let j=-3;j<4;j+=3)line(c,j,-2,j-2,4,base,1)
  }else{
    shape(c,'M-6 5 L5 5 6 7 -6 8Z',trim,null)
    if(id===2||id===7)shape(c,'M-5 0 L5 5 M5 0 L-5 5',null,base,2)
    else shape(c,'M-5 -1 L3 -3 -3 5Z',near?lit:base,null)
  }
  local(c,0,14,elbow)
  line(c,0,0,0,12,ink,12)
  line(c,0,0,0,12,near?tone:shade,8)
  line(c,-2,2,-2,7,shade,2)
  if (keeper) c.scale(1.27,1.15)
  shape(c,'M-4 9 L4 9 6 15 Q4 20 -3 19 L-6 15Z',keeper?white:near?tone:shade,ink,2.2)
  shape(c,'M-4 14 Q-4 18 3 16 L2 18 -3 18Z',keeper?lit:shade,null)
  shape(c,'M2 11 Q6 9 6 14 L4 15',keeper?white:near?tone:shade,ink,1.5)
  shape(c,'M-4.8 7 H4.8 V11 H-4.8Z',keeper?dark:trim,ink,1.4)
  c.restore(); c.restore()
}
// Match-scale versions of the locker patterns. The small shorts number
// identifies the athlete while the larger shirt number identifies the local.
function shirt(c,skin,kit,id,face) {
  const [base,dark,lit,shorts,trim]=kit
  shape(c,'M-13 -8 H13 L15 2 7 7 -12 5Z',shorts,ink,3)
  shape(c,'M-13 -27 Q-11 -32 -4 -32 H9 L15 -27 14 -10 16 -5 Q13 0 -15 -3 L-12 -9Z',base,ink,3)
  shape(c,'M-12 -27 L-4 -25 -6 -12 3 -15 -7 -7 12 -6 Q6 -2 -13 -4 L-10 -10Z',dark,null)
  if(kits[id].visiting){
    if(id===0)shape(c,'M14 -28 L-3 -15 3 -15 -9 -4 9 -17 4 -17Z',trim,null)
    if(id===1)shape(c,'M-11 -26 L14 -16 14 -8 -12 -18Z',dark,trim,1.4)
    if(id===2)shape(c,'M-9 -27 V-5 M11 -27 V-5',null,lit,3.4)
    if(id===3)shape(c,'M-8 -28 V-21 L10 -10 V-4',null,trim,2.7)
  }else switch(id){
    case 0:
      shape(c,'M-10 -29 L0 -16 -4 -18 11 -4 -1 -11 2 -10 -10 -21 -6 -20Z',trim,null)
      shape(c,'M9 -30 L14 -27 12 -10 10 -14Z',lit,null)
      break
    case 1:
      shape(c,'M-10 -25 L1 -21 13 -25 M-10 -11 L1 -7 13 -11',null,lit,2)
      break
    case 2: case 7:
      shape(c,'M-6 -29 H-1 V-5 H-6Z M6 -29 H11 V-5 H6Z',dark,null)
      shape(c,'M-10 -26 L3 -22 13 -26',null,trim,3)
      break
    case 3:
      shape(c,'M-8 -19 L-2 -25 4 -19 -2 -13 Z M4 -19 L10 -25 14 -19 10 -13Z',lit,null)
      shape(c,'M-12 -21 L14 -17 14 -8 -12 -12Z',dark,null)
      break
    case 4:
      shape(c,'M-11 -15 L4 -12 14 -19 5 -10 14 -5 0 -9 -13 -4 -6 -10Z',dark,null)
      shape(c,'M5 -23 L4 -26 6 -25 8 -28 9 -25 12 -26 11 -23 13 -23 9 -20 7 -20 3 -23Z',lit,white,1)
      break
    case 5:
      shape(c,'M-11 -21 H14 V-10 H-11Z',white,null)
      shape(c,'M-9 -22 H13 M-9 -9 H13',null,dark,1.4)
      break
    case 6:
      shape(c,'M-11 -12 L14 -26 13 -19 -12 -5Z',dark,trim,1.5)
      break
  }
  shape(c,'M-3 -31 Q2 -19 10 -28 L7 -33Z',skin[1],id===4?lit:trim,2.5)
  local(c,3.3,-13.8)
  c.scale(face,1)
  c.textBaseline='middle';c.textAlign='center';c.font='16px Play, Impact, sans-serif'
  c.lineWidth=2.7
  c.strokeStyle=id===5?white:ink
  c.fillStyle=id===5?dark:white
  c.strokeText(kits[id].local,0,.4,18.4)
  c.fillText(kits[id].local,0,.4,18.4)
  c.restore()
}

function hairBack(c,id,hair,shine,sway) {
  if(id===1 || id===5) {
    local(c,-15,-11,sway)
    shape(c,'M1 -4 Q-17 -18 -22 0 Q-24 12 -33 11 Q-26 18 -16 13 L-19 18 Q-5 15 -7 1 L1 3Z',hair,ink,3)
    shape(c,'M-6 -4 Q-20 -11 -21 6 Q-15 -3 -6 -4Z',shine,null)
    oval(c,-2,0,5,7,gold,ink)
    c.restore()
  }
  if(id===6) {
    for(let i=0;i<4;i++) {
      local(c,-18+i*4,-11,sway+.4-i*.15)
      shape(c,'M0 0 Q-7 4 -4 17 L-3 28 2 27 3 19 3 0Z',hair,ink,2)
      line(c,-3,21,2,21,gold,2.5)
      c.restore()
    }
  }
}
function hairFront(c,id,hair,shine) {
  switch(id) {
    case 0:
      shape(c,'M-20 2 Q-27 -13 -19 -19 L-24 -20 Q-21 -24 -14 -23 L-16 -28 Q-8 -25 3 -29 L0 -25 Q12 -31 20 -25 L14 -23 Q22 -23 25 -16 L19 -17 20 -9 Q16 -15 8 -13 Q0 -11 -9 -12 Q-14 -9 -13 2 L-16 6Z',hair,ink,3)
      shape(c,'M-16 -14 Q-14 -23 -6 -23 L-11 -16 Q-4 -24 8 -25 Q0 -23 -2 -17 Q4 -23 16 -22 Q10 -21 7 -17 Q-4 -15 -16 -14Z',shine,null)
      shape(c,'M-21 -10 L-15 -12 -16 -1 -19 -3Z',shine,null)
      shape(c,'M-4 -22 L1 -24 -2 -21Z M11 -21 L16 -21 13 -20Z','#7b9cbb',null)
      break
    case 1: case 5:
      shape(c,'M-20 4 Q-32 -25 -4 -27 Q14 -30 21 -15 L24 -5 15 -11 17 -6 Q8 -9 4 -16 Q-3 -6 -11 -7 L-12 10 -18 14 -17 0Z',hair,ink,3)
      shape(c,'M-20 -5 Q-20 -24 0 -23 L-7 -19 -2 -20 -7 -15 Q-17 -16 -20 -5Z M5 -24 Q17 -22 18 -14Z',shine,null)
      line(c,-17,-9,-11,-13,gold,2.8)
      if(id===5) shape(c,'M-12 -7 L-4 -15 -6 -9 5 -10 0 -6Z',hair,ink,1.4)
      break
    case 2: {
      shape(c,'M-21 1 Q-29 -21 -9 -24 L16 -18 -12 -6 -14 5Z',ink)
      const tufts=[[-19,-14,8],[-14,-20,9],[-3,-24,9],[9,-22,8],[17,-17,8],[7,-15,7],[-7,-15,7]]
      for(const [x,y,r] of tufts) oval(c,x,y,r+2.5,r+2.5,ink)
      for(const [x,y,r] of tufts) {
        oval(c,x,y,r,r,hair)
        oval(c,x-2,y-3,4,2.8,shine)
      }
      break
    }
    case 4:
      shape(c,'M-20 4 L-29 -7 -23 -7 -29 -16 -17 -15 -23 -26 -8 -22 -9 -30 4 -25 17 -31 14 -23 27 -22 19 -16 24 -9 13 -12 14 -7 5 -14 -4 -7 -4 -12 -13 -6 -14 5Z',hair,ink,3)
      shape(c,'M-21 -13 L-13 -12 -17 -20 -8 -17 -8 -11 -14 -6 -15 1 -20 -2Z','#d47a39',null)
      shape(c,'M-9 -19 L0 -18 11 -26 7 -20 18 -20 10 -16Z',shine,null)
      break
    case 6:
      shape(c,'M-20 2 Q-28 -22 -9 -24 Q13 -30 21 -11 Q1 -15 -11 -9 L-15 4Z',hair,ink,3)
      for(let i=0;i<4;i++) {
        local(c,-18+i*7,-12)
        shape(c,'M0 -1 Q1 -10 10 -11 L6 -6Z',shine,null)
        c.restore()
      }
      break
    default:
      shape(c,'M-20 3 Q-28 -25 -6 -24 L9 -27 7 -23 21 -21 17 -16 22 -10 -8 -10 -15 3Z',hair,ink,3)
      shape(c,'M-20 -10 Q-19 -20 -5 -21 L-9 -18 4 -21 -3 -16Z',shine,null)
      shape(c,'M-21 -9 Q-4 -13 20 -10 L20 -6 Q0 -8 -20 -4Z',white,ink,1.5)
  }
}
function head(c,skin,id,sway,blink,stun,cheer,power) {
  const [tone,shade,hair,shine] = skin
  hairBack(c,id,hair,shine,sway)
  shape(c,'M-18 8 Q-27 -20 -2 -21 Q23 -23 22 3 L23 8 Q22 20 7 22 Q-10 22 -18 8Z',tone,ink,3)
  shape(c,'M-18 -1 L-9 -7 Q-10 19 13 20 Q-12 24 -18 6Z',shade,null)
  oval(c,-17,5,6,7,tone,ink)
  oval(c,-17,5,2.5,3.5,shade)
  hairFront(c,id,hair,shine)

  for(let i=0;i<2;i++){
    local(c,i?16:0,3)
    if(i) c.scale(-.78,1)
    if(stun) {
      line(c,-3,-3,3,3,ink,2.4); line(c,3,-3,-3,3,ink,2.4)
    } else if(blink||cheer) {
      shape(c,'M-4 1 Q0 -4 4 1',null,ink,2.7)
    } else {
      shape(c,'M-5 -2 Q-3 6 4 3 L5 0Z',white,null)
      oval(c,i?-.8:2,.6,2.9,3.9,ink)
      oval(c,i?-.2:2.8,-.6,1,1,white)
      shape(c,'M-6 -3 L4 -1',null,ink,1.9)
      if(id===1||id===5) shape(c,'M-5 0 L-8 -5 -1 -2Z',ink,null)
    }
    if(!stun && !cheer) line(c,-5,-8,5,-5,ink,2.8)
    c.restore()
  }
  if(id===0) {
    const frames='M-9 -2 Q-1 -4 7 -1 L6 6 Q5 10 -4 9 Q-9 8 -9 -2Z M11 -1 Q17 -3 23 -2 L22 6 Q20 10 14 9 Q10 8 11 -1Z M7 0 L11 0 M-9 -1 L-17 -1'
    shape(c,frames,'#7ffbff24','#824749',3.5)
    shape(c,frames,null,'#eaffff',2)
    line(c,-6,3,-4,0,white,1.6)
  }
  shape(c,'M8 6 L12 8 8 9Z',shade,null)
  if(cheer||power||stun) {
    shape(c,'M1 12 L14 12 Q11 22 4 17Z','#761735',ink,1.6)
    shape(c,'M3 13 H12 L11 15 H5Z',white,null)
  } else {
    shape(c,id===0?'M1 12 Q6 14 14 12 Q8 20 1 12Z':'M3 13 Q8 15 13 12',white,ink,1.8)
  }
}

export function drawPlayer(c,p,clock,cheer=false) {
  const id=p.id,face=p.face||1,keeper=id===3||id===7
  const kit=kits[id].colors,skin=roster[id]
  const stun=p.stun>0&&!cheer, bike=p.bike>0&&!stun&&!cheer
  const kick=p.kick>0&&!bike&&!stun&&!cheer
  const charge=kick||bike||cheer||stun?0:clamp(p.charge||0)
  const burst=p.burst>0?1:0
  const speed=hypot(p.vx||0,p.vy||0)
  const run=stun||cheer||bike||kick?0:clamp(speed/170)*(1-charge*.65)
  const phase=p.stride??(clock*14+id*1.7)
  const breath=sin(clock*4+id)
  const jump=cheer?Math.abs(sin(clock*6+id))*10:0
  const kt=kick?clamp(p.kick/.23):0
  const strike=kt?sin(min(1,kt*1.35)*PI*.5):0
  const bt=bike?clamp((.58-p.bike)/.58):0
  const lift=bike?sin(min(1,(1-bt)*1.4)*PI*.5):0
  const roll=bike?-(1.04+.44*sin(bt*PI*1.5))*lift:0
  const crouch=stun?11:charge*5
  const height=42+(1-run)*breath*.95-run*(3+2.5*cos(phase*2))+jump+lift*(23+sin(bt*PI)*14)-crouch
  const lean=cheer?-.08:stun?-.34:.05+run*(.24+burst*.14)-charge*.24-strike*.23
  c.save()
  c.lineJoin='round'; c.lineCap='round'
  c.scale(face,1); c.translate(0,-height); c.rotate(roll)
  for(const near of [false,true]) {
    const s=near?1:-1, a=phase+(near?0:PI)
    const swing=sin(a),up=max(0,cos(a))
    const hip=-s*(6-run*4)
    let x=mix(-s*14,23*swing-3,run)
    // Release the heel before the toe leaves the ground. At full stride
    // both boots briefly clear the turf, keeping each shin the same length.
    const toeOff=max(0,-swing-.55)*2.2
    let y=height-7-run*(up*(15-7*swing)+toeOff*7+3*swing*swing)-jump
    let angle=run*(up*.65-swing*.26+toeOff*.34)
    if(stun) { x=-s*23; angle=-.15 }
    if(near) {
      x=mix(x,-35,charge)
      y-=charge*16
      angle+=.72*charge
      x=mix(x,32,strike)
      y=mix(y,6+kt*13,strike)
      angle-=strike*.9
    }
    if(bike) {
      x=mix(x,near?29-52*bt:-25+54*bt,lift)
      y=mix(y,near?15+bt*20:23,lift)
      angle+=lift*(near?.4:1.4)
    }
    leg(c,skin,kit,hip,0,x,y,angle,near,id,face)
  }
  local(c,0,0,lean)
  function arms(near) {
    const s=near?1:-1
    let r=mix(s*.57,s*sin(phase)*1.1+.25,run)+.06*breath
    let elbow=-.65-run*.7
    if(keeper&&run<.3) {r=s*1.15; elbow=-.4}
    if(charge||strike) r=mix(r,charge?-.33*s+.55:s*1.38,charge||strike)
    if(bike) {r=s*1.42;elbow=-.5}
    if(stun) {r=s*1.33;elbow=.83*s}
    if(cheer) {r=s*(2.12+.18*breath);elbow=s*.86}
    arm(c,skin,kit,near?-11:11,-26,r,elbow,near,keeper,id)
  }
  arms(false)
  shirt(c,skin,kit,id,face)
  arms(true)
  local(c,3,-51+breath*.42,-lean*.55+(stun?-.23:0)+(cheer?-.12:.05))
  head(c,skin,id,.17+sin(phase*2)*.15+run*.38,(clock+id*.61)%3.7<.085,stun,cheer,kick||bike||charge>.64)
  c.restore(); c.restore(); c.restore()
}
