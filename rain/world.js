import * as T from '../assets/vendor/three.module.min.js'
import {skater} from '../coast/wilson.js'
import {clamp,wetness} from './race.js'
import {water,spray} from './water.js'
import {panorama,valley} from './scenery.js'
import {roadside,traffic} from './roadside.js'

function athlete(kit){
  const model=skater(kit),base=new T.Group()
  base.add(model.root)
  const jets=[spray(base,1),spray(base,-1)]
  const patch=new T.Mesh(new T.CircleGeometry(1,22),new T.MeshBasicMaterial({
    color:0x030d27,transparent:true,depthWrite:false,opacity:.49
  }))
  patch.scale.set(.29,.56,1);patch.rotation.x=-Math.PI/2;patch.position.y=.012
  patch.layers.set(2)
  base.add(patch)
  function pose(track,r,t,menu,reduced,cheer){
    const s=r.s
    track.at(s,r.x,base.position)
    base.rotation.set(-Math.atan(track.grade(s)),-track.heading(s),0,'YXZ')
    const flight=r.air?1-r.air/r.duration:0
    const lean=r.slide>.14?r.direction*Math.max(.01,Math.abs(r.lean)):r.lean
    model.pose(lean,r.slide,Math.max(r.landing*.87,r.tuck*.62),t,0,flight,r.flip,cheer)
    model.root.position.y=r.jump
    model.root.rotation.y=-.042*r.vx
    patch.rotation.z=model.board.rotation.y
    patch.material.opacity=.47/(1+3*r.jump)
    const power=reduced||r.air?0:Math.min(1,wetness(s,r.x)*1.2)*(menu?1:r.speed/28)
    for(const jet of jets)jet(t,power,r.slide)
  }
  return {base,pose}
}
function dispose(group){
  const resources=new Set()
  group.traverse(obj=>{
    if(obj.isInstancedMesh)resources.add(obj)
    if(obj.geometry)resources.add(obj.geometry)
    if(obj.material){
      resources.add(obj.material)
      if(obj.material.map)resources.add(obj.material.map)
      if(obj.material.userData.noise)resources.add(obj.material.userData.noise)
    }
  })
  for(const resource of resources)resource.dispose()
}

export async function world(canvas){
  const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})
  const mobile=matchMedia('(pointer:coarse)').matches
  const reduced=matchMedia('(prefers-reduced-motion:reduce)')
  const lake=await new T.TextureLoader().loadAsync(new URL('../assets/lake.webp',import.meta.url).href)
  lake.colorSpace=T.SRGBColorSpace;lake.wrapS=T.MirroredRepeatWrapping
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(54,1,.11,2100)
  camera.layers.enable(2)
  scene.fog=new T.FogExp2(0xb8e3fa,.0041)
  const sun=new T.DirectionalLight(0xfff4cd,2.32)
  sun.castShadow=true
  sun.shadow.mapSize.setScalar(mobile?1024:2048)
  Object.assign(sun.shadow.camera,{left:-21,right:21,top:21,bottom:-21,near:.5,far:123})
  sun.shadow.bias=-.00022;sun.shadow.normalBias=.014
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFSoftShadowMap
  scene.add(new T.HemisphereLight(0xe9f5ff,0xc1caff,1.85),sun,sun.target)
  panorama(scene,lake)
  const riders=[athlete(true),athlete(false)]
  scene.add(...riders.map(r=>r.base))
  const arm=new T.Vector3(),point=new T.Vector3()
  let ground,road,plants,cars,track
  function change(route){
    if(track===route)return
    if(ground){
      scene.remove(ground)
      road.dispose()
      dispose(ground)
    }
    ground=new T.Group();scene.add(ground)
    track=route
    plants=valley(ground,track)
    road=water(ground,track,mobile)
    cars=traffic(ground,track)
    roadside(ground,track)
  }
  function resize(){
    const w=canvas.clientWidth,h=canvas.clientHeight
    if(!w||!h)return
    renderer.setPixelRatio(Math.min(2,devicePixelRatio,Math.sqrt((mobile?1100000:2050000)/(w*h))))
    renderer.setSize(w,h,false)
    camera.aspect=w/h
    camera.updateProjectionMatrix()
  }
  resize()
  addEventListener('resize',resize)
  function draw(route,local,remote,kit,mode,t,victory=false){
    change(route)
    const menu=mode==='menu',result=mode==='results',still=reduced.matches
    const portrait=camera.aspect<.94,showcase=menu||result
    const me=riders[kit?0:1],other=riders[kit?1:0]
    // Stage the finish shot beyond the arch, even after a wide finish.
    if(result)local={...local,s:track.length+10,x:0,speed:0}
    const s=local.s,a=track.heading(s)
    me.base.visible=true
    me.pose(track,local,t,menu,still,victory?1:0)
    const separation=Math.abs(local.x-remote.x)
    other.base.visible=!showcase&&remote.s>s-1.15&&remote.s<s+230&&(separation>.81||remote.s>s+.78)
    if(other.base.visible)other.pose(track,remote,t,menu,still,0)
    plants(s);cars(local.elapsed,s,result)
    point.copy(me.base.position)
    const zoom=still?0:clamp((local.speed-9)/19,0,1)
    const yaw=showcase?a+(portrait ? .26:.59)+(still?0:.058*Math.sin(t*.43)):a+(track.heading(s+13)-a)*.36
    const range=showcase?(portrait?Math.max(result?4.45:3.4,1.58/camera.aspect):Math.max(result?3.14:2.56,(result?3.37:4.19)/camera.aspect)):(portrait?4.1:3.27)+zoom*.23
    const framing=portrait?(result?0:-.42):-.22*range*Math.min(2.05,camera.aspect)
    const offset=showcase?framing:-.05*local.vx
    const height=showcase?(result?1.27:1.05):1.33+.32*local.jump
    arm.set(offset,height,range).applyAxisAngle(camera.up,-yaw)
    camera.position.copy(point).add(arm)
    camera.fov=showcase?(portrait?62:51):(portrait?62:52)+zoom*8
    camera.updateProjectionMatrix()
    const introPitch=portrait?(result?-.158:-.235):result?-.094:-.105
    const pitch=showcase?introPitch:-.144+.066*local.jump
    const roll=showcase||still?0:-local.lean*.145
    camera.rotation.set(pitch,-yaw,roll,'YXZ')
    sun.target.position.copy(point)
    sun.position.copy(point).add(arm.set(-26,48,24))
    road.capture(renderer,scene,camera,s)
    renderer.render(scene,camera)
  }
  return draw
}
