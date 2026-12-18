import {landmarks} from './landmarks.js'
import * as T from '../assets/vendor/three.module.min.js'
import {atmosphere} from './sky.js'
import {skyline} from './skyline.js'
import {makeRider} from './rider.js'

export const profileAngle=2.39

// Paint the deck in one texture, including the small non-slip panels and rivets.
function launchPad(scene){
  const c=document.createElement('canvas')
  c.width=c.height=1536
  const g=c.getContext('2d')
  const tau=2*Math.PI
  g.translate(768,768)
  function ring(r,w,color,s=0,e=tau){
    g.beginPath();g.arc(0,0,r,s,e)
    g.lineWidth=w;g.strokeStyle=color;g.stroke()
  }
  function rect(x,y,w,h,fill){
    g.fillStyle=fill;g.fillRect(x,y,w,h)
  }
  rect(-768,-768,1536,1536,'#151728')
  ring(572,282,'#49495a')
  ring(578,246,'#393b4a')
  ring(715,12,'#ffc058')
  ring(425,7,'#ffc058')
  ring(397,3,'#866f68')
  ring(443,4,'#181725')
  ring(684,5,'#151526')
  ring(323,140,'#1c1d31')
  for(let j=0;j<24;j++){
    g.rotate(tau/24)
    rect(-4,431,8,276,'#101325')
    rect(-2,708,4,15,'#171626')
    rect(7,436,1,243,'#717383')
    for(let y=465;y<680;y+=192){
      for(const x of [-16,16]){
        rect(x-5,y,10,12,'#121525')
        rect(x-3,y,6,6,'#9392a0')
      }
    }
    if(j%3===0){
      for(let i=-3;i<=3;i++){
        g.save();g.rotate(i*.03)
        rect(-4,599,8,40,'#222535')
        g.restore()
      }
      rect(-23,682,46,9,'#ffd875')
      rect(-14,682,28,8,'#ffffd4')
    }else{
      rect(-2,368,4,27,'#ffd382')
      rect(10,385,4,10,'#847881')
    }
  }
  // Soft contact under the two boots. The long shadow is cast by the live rig.
  for(const x of [-89,89]){
    const ao=g.createRadialGradient(x,0,12,x,0,105)
    ao.addColorStop(0,'#030315ef');ao.addColorStop(1,'#03031500')
    rect(x-106,-106,212,212,ao)
  }
  const map=new T.CanvasTexture(c)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  const deck=new T.Mesh(new T.CircleGeometry(2.45,64),new T.MeshLambertMaterial({map}))
  deck.rotation.x=-Math.PI/2
  deck.position.y=-1.2
  deck.receiveShadow=true
  scene.add(deck)
  const edge=new T.Mesh(new T.CylinderGeometry(2.45,2.35,.32,64),new T.MeshBasicMaterial({color:0x17192b}))
  edge.position.y=-1.37
  scene.add(edge)
}

export function rooftop(renderer) {
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(40,1,.08,1750)
  const sky=atmosphere(scene,true)
  skyline(scene,sky)
  const landmark=landmarks(scene)
  launchPad(scene)
  const {key}=sky
  key.castShadow=true
  key.shadow.mapSize.set(1024,1024)
  Object.assign(key.shadow.camera,{left:-3,right:3,top:3,bottom:-3,near:.25,far:12})
  key.shadow.camera.updateProjectionMatrix()
  key.shadow.bias=-.0005
  key.shadow.normalBias=.012
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFShadowMap
  const pilots=[0,1,2].map(suit=>{
    const m=makeRider(0,suit)
    m.root.traverse(o=>{if(o.isMesh)o.castShadow=true})
    m.root.rotation.y=Math.PI-.12
    scene.add(m.root)
    return m
  })
  let w=0,h=0,portrait=false,turn=0,tilt=0
  function draw(t,suit,dx=0,dy=0,detail=null){
    const {clientWidth:width,clientHeight:height}=renderer.domElement
    if(!width||!height)return
    if(w!==width||h!==height){
      w=width;h=height
      const scale=Math.min(devicePixelRatio,2,Math.sqrt(2350000/(w*h)))
      renderer.setSize(Math.round(w*scale),Math.round(h*scale),false)
      portrait=w/h<=.9
      landmark.position(0,w/h)

    }
    turn+=(dx-turn)*.1;tilt+=(dy-tilt)*.1
    const close=detail!==null
    const back=close?T.MathUtils.smoothstep(detail,profileAngle,Math.PI):0
    const glance=close?T.MathUtils.smoothstep(detail,1.2,profileAngle)*(1-back):0
    const focus=close?.52-.12*back:suit===2?.033:.13
    const angle=close?0:.037*Math.sin(t*.28)+turn*.032
    const dist=close?(portrait?Math.max(2.67,1.25*h/w):2.19-.44*back):(portrait?9.1:suit===2?5.21:5.6)
    // A shifted lens keeps the character straight at the edge of a wide screen.
    const ox=close?(portrait?0:-.18):portrait?-.075:-.215
    const oy=close?(portrait?.085:0):portrait?.236:-.029
    cam.setViewOffset(w,h,w*ox,h*oy,w,h)
    cam.position.set(Math.sin(angle)*dist,dist*(close?.018:.138+tilt*.008)+focus,dist*Math.cos(angle))
    cam.lookAt(0,focus,0)
    pilots[2].root.rotation.y=close?Math.PI+.13+detail:Math.PI+.02
    sky.clock.value=t
    for(let i=0;i<pilots.length;i++)pilots[i].root.visible=i===suit
    pilots[suit].idle(t,glance)
    renderer.render(scene,cam)
  }
  return {draw,setCity:landmark.select,setLight:sky.setLight,resize(){w=0}}
}
