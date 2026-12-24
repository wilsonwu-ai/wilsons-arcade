import * as T from '../assets/vendor/three.module.min.js'
import {LENGTH,heading,grade,clamp} from './run.js'
import {sunDir,ground,road} from './route.js'
import {skater} from './wilson.js'
import {landscape} from './land.js'
import {sky} from './sky.js'
import {course} from './course.js'
import {vegetation} from './brush.js'

// The soft contact patch complements the long, low-angle cast shadow.
// Both the patch and the tire dust move with Wilson's board.
function details(scene,player){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=128
  const ctx=canvas.getContext('2d')
  const gradient=ctx.createRadialGradient(64,64,0,64,64,64)
  gradient.addColorStop(0,'white');gradient.addColorStop(.55,'#ffffff77');gradient.addColorStop(1,'#ffffff00')
  ctx.fillStyle=gradient;ctx.fillRect(0,0,128,128)
  const map=new T.CanvasTexture(canvas)
  const patch=new T.Mesh(new T.PlaneGeometry(.69,1.69),new T.MeshBasicMaterial({
    map,color:0x150e1b,transparent:true,opacity:.74,depthWrite:false
  }))
  patch.rotation.x=-Math.PI/2;patch.position.y=.008
  player.root.add(patch)
  const glare=new T.Sprite(new T.SpriteMaterial({
    map,blending:T.AdditiveBlending,transparent:true,depthWrite:false,color:0xffbc65,opacity:.22
  }))
  glare.scale.set(640,640,1);scene.add(glare)
  const dust=[]
  for(let i=0;i<9;i++){
    const sprite=new T.Sprite(new T.SpriteMaterial({
      map,depthWrite:false,transparent:true,color:0xfedcb0
    }))
    player.root.add(sprite);dust.push(sprite)
  }
  return (camera,t,slide,crash)=>{
    glare.position.copy(camera.position).addScaledVector(sunDir,680)
    patch.rotation.z=player.board.rotation.y
    patch.position.x=player.board.position.x
    patch.position.z=player.board.position.z
    patch.material.opacity=.74*(1-crash)
    for(let i=0;i<dust.length;i++){
      const puff=dust[i],age=(i/9+t*4)%1
      puff.visible=slide>.25&&!crash
      if(!puff.visible)continue
      const side=i%2?1:-1
      puff.position.set(side*(.31+.12*age),.05+age*.14,age*3+.09*Math.sin(i))
      puff.scale.setScalar(.16+age*.74)
      puff.material.opacity=.19*(1-age)*slide
    }
  }
}

export function world(canvas){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(52,1,.16,3600)
  const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})
  const mobile=matchMedia('(pointer:coarse)').matches
  const reduced=matchMedia('(prefers-reduced-motion:reduce)')
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFSoftShadowMap
  scene.fog=new T.FogExp2(0xe3c9b0,.00129)
  const sun=new T.DirectionalLight(0xffe0ad,3.23)
  sun.castShadow=true
  const size=mobile?1024:2048
  sun.shadow.mapSize.set(size,size)
  Object.assign(sun.shadow.camera,{left:-18,right:18,top:17,bottom:-17,near:.1,far:114})
  sun.shadow.bias=-.00016;sun.shadow.normalBias=.018
  scene.add(new T.HemisphereLight(0xfff7ed,0xb1a7a0,1.39),sun,sun.target)
  const horizon=sky(scene),player=skater(),effects=details(scene,player)
  landscape(scene);course(scene)
  const brush=vegetation(scene,ground,LENGTH)
  scene.add(player.root)
  const p=new T.Vector3(),arm=new T.Vector3()
  let direction=1
  function resize(){
    const w=canvas.clientWidth,h=canvas.clientHeight
    if(!w||!h)return
    camera.aspect=w/h
    const cap=mobile?1250000:2400000
    renderer.setPixelRatio(Math.min(devicePixelRatio,Math.sqrt(cap/(w*h)),2))
    renderer.setSize(w,h,false)
    camera.updateProjectionMatrix()
  }
  resize()
  addEventListener('resize',resize)
  function draw(r,time,mode,crash=0){
    const menu=mode==='menu',portrait=camera.aspect<=(menu ? .8 : 1)
    const s=r.s,x=r.x,a=heading(s),slide=menu?1:r.sliding
    const lean=menu ? .9 : r.lean
    if(slide<.2||menu)direction=lean<0?-1:1
    const bend=slide>.2?direction*Math.max(.015,Math.abs(lean)):lean
    road(s,x,p)
    player.pose(bend,slide,r.tuck,time,crash)
    player.root.position.copy(p)
    player.root.rotation.set(-Math.atan(grade(s)),-a,0,'YXZ')
    // A short look ahead opens the view into bends without rotating with the deck.
    const follow=a+(heading(s+14)-a)*.42
    const yaw=menu?a-.36:follow
    const menuDistance=portrait?Math.max(3.6,1.82/camera.aspect):Math.max(2.62,4.05/camera.aspect)
    const distance=menu?menuDistance:(portrait?4.64:3.54)+crash*.86
    const offset=menu?(portrait ? .37 : -.41):r.vx*-.061
    arm.set(offset,menu?1.01:1.55+crash*.54,distance)
    arm.applyAxisAngle(camera.up,-yaw)
    camera.position.copy(p).add(arm)
    const zoom=reduced.matches?0:clamp((r.speed-16)/17,0,1)
    camera.fov=menu?(portrait?62:52):(portrait?64:52)+zoom*6.3
    camera.updateProjectionMatrix()
    const pitch=menu?(portrait?-.104:-.115):-.173
    camera.rotation.set(pitch,-yaw,reduced.matches||menu?0:-lean*.031,'YXZ')
    sun.target.position.copy(p)
    sun.position.copy(p).addScaledVector(sunDir,60)
    brush(s);horizon(camera,time)
    effects(camera,time,menu||reduced.matches?0:slide,crash)
    renderer.render(scene,camera)
  }
  return draw
}
