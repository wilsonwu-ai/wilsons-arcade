import {pavementReflection} from '../src/reflections.js'
import {lighting} from './lighting.js'
import * as T from '../assets/vendor/three.module.min.js'
import {handlebars} from './bars.js'
import {traffic,walkers} from './traffic.js'
import {atmosphere} from '../swing/sky.js'
import {random,materials} from './paint.js'
import {Batch,building,street,tree} from './blocks.js'
import {cyclist} from './wilson.js'
import {mint} from './mint.js'
import {distance} from './streets.js'

const SIZE=128
function tiles(data,map,scene,materialsSet){
  const index=new Map(),loaded=new Map()
  function tile(x,z){
    const id=Math.floor(x/SIZE)+','+Math.floor(z/SIZE)
    if(!index.has(id))index.set(id,{buildings:[],roads:[]})
    return index.get(id)
  }
  for(const row of data.buildings)tile(row[2],row[3]).buildings.push(row)
  for(const road of map.roads){
    tile((road.a.x+road.b.x)/2,(road.a.z+road.b.z)/2).roads.push(road)
    materialsSet.label(road.name)
  }
  const ground=new Batch(materialsSet)
  ground.polygon(data.coast,0,0xffffff,'walk')
  const rand=random(348)
  for(const park of data.parks){
    ground.polygon(park,.013,0x739848)
    for(let i=0;i<park.length;i+=2){
      const j=(i+2)%park.length,x=park[i],z=park[i+1]
      const u=park[j]-x,v=park[j+1]-z
      const length=Math.hypot(u,v)
      for(let d=5;d<length;d+=9+rand()*9){
        const tx=x+u*d/length,tz=z+v*d/length
        const snap=map.nearest({x:tx,z:tz})
        if(!snap||snap.d>snap.road.w/2+1)(tile(tx,tz).trees??=[]).push([tx,tz])
      }
    }
  }
  const ctx=document.createElement('canvas').getContext('2d')
  // Fill the larger park interiors in addition to the trees lining the streets.
  for(const park of data.parks){
    let minX=Infinity,minZ=Infinity,maxX=-Infinity,maxZ=-Infinity
    const area=new Path2D()
    for(let i=0;i<park.length;i+=2){
      const x=park[i],z=park[i+1]
      minX=Math.min(minX,x);maxX=Math.max(maxX,x)
      minZ=Math.min(minZ,z);maxZ=Math.max(maxZ,z)
      area.lineTo(x,z)
    }
    for(let x=minX;x<maxX;x+=25)for(let z=minZ;z<maxZ;z+=25){
      const u=x+rand()*25,v=z+rand()*25
      if(!ctx.isPointInPath(area,u,v))continue
      const snap=map.nearest({x:u,z:v})
      if(!snap||snap.d>snap.road.w/2+2)(tile(u,v).trees??=[]).push([u,v])
    }
  }
  ground.box(0,-2,0,50000,0,50000,0x56aacd)
  scene.add(ground.finish())

  function build(id,near){
    const batch=new Batch(materialsSet)
    const {buildings,roads,trees=[]}=index.get(id)
    for(const [x,z] of trees)tree(batch,x,z,random(x*23+z))
    for(const row of buildings)building(batch,row,near)
    for(const road of roads)street(batch,road,near)
    const mesh=batch.finish()
    scene.add(mesh);loaded.set(id,{mesh,near,lamps:batch.lamps})
  }
  const cars=traffic(scene,materialsSet),people=walkers(scene)
  function animate(r,t,roads){cars(r,t,roads);people(r,t,roads)}
  let localRoads=[],previous='',pending=[]
  function remove(id){
    const old=loaded.get(id)
    if(!old)return
    scene.remove(old.mesh)
    for(const child of old.mesh.children)child.geometry.dispose()
    loaded.delete(id)
  }
  return (rider,t,title)=>{
    const x=Math.floor(rider.x/SIZE),z=Math.floor(rider.z/SIZE),center=x+','+z
    if(previous!==center){
      previous=center
      const keep=new Set()
      pending=[];localRoads=[]
      for(let u=-4;u<=4;u++)for(let v=-4;v<=4;v++){
        const id=(x+u)+','+(z+v)
        if(!index.has(id))continue
        const radius=Math.max(Math.abs(u),Math.abs(v)),near=radius<=2
        keep.add(id)
        if(!loaded.has(id)||(near&&!loaded.get(id).near))pending.push({id,near,radius})
        if(near)localRoads.push(...index.get(id).roads)
      }
      for(const id of loaded.keys())if(!keep.has(id))remove(id)
      pending.sort((a,b)=>a.radius-b.radius)
    }
    // Keep the previous low-detail tile until the new one is ready. Spread
    // distant work across frames instead of blocking a whole street crossing.
    const until=performance.now()+2
    while(pending.length){
      const {id,near}=pending.shift()
      remove(id);build(id,near)
      if(!title&&pending[0]?.radius>1&&performance.now()>=until)break
    }
    animate(rider,t,localRoads)
    let nearest=null,limit=14**2
    for(const {lamps} of loaded.values())for(const lamp of lamps){
      const d=(lamp[0]-rider.x)**2+(lamp[2]-rider.z)**2
      if(d<limit){nearest=lamp;limit=d}
    }
    return nearest
  }
}

function waypoint(scene){
  const ring=new T.Mesh(new T.TorusGeometry(3.6,.18,8,48),new T.MeshBasicMaterial({color:0xffde08}))
  const arrow=new T.Mesh(new T.ConeGeometry(1.25,1.7,4),new T.MeshBasicMaterial({color:0xffde08}))
  arrow.rotation.z=Math.PI
  const pad=new T.Mesh(new T.CircleGeometry(5,40),new T.MeshBasicMaterial({color:0xffdf00,transparent:true,opacity:.49}))
  pad.rotation.x=-Math.PI/2
  scene.add(ring,arrow,pad)
  return (r,stop,t)=>{
    ring.visible=arrow.visible=pad.visible=!!stop
    if(!stop)return
    ring.position.set(stop.x,2.1,stop.z);ring.rotation.y=-r.yaw
    pad.position.set(stop.x,.12,stop.z)
    arrow.position.set(stop.x,7+Math.sin(t*3)*.35,stop.z);arrow.rotation.y=t
  }
}
export function world(canvas,data,map){
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'})
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(70,1,.12,1500)

  const air=atmosphere(scene),sun=air.key
  const rear=new T.PerspectiveCamera(65,2,.15,156)
  const rearView=new T.WebGLRenderTarget(448,224)
  const bars=handlebars(rearView.texture)
  const reflection=pavementReflection(.038),surfaces=materials(),illuminate=lighting(surfaces,reflection)
  scene.add(sun.target)
  for(const light of scene.children)if(light.isLight)light.layers.enable(1)
  let mode,lastMirror=-1
  function setLight(next){
    if(mode===next)return
    mode=next;lastMirror=-1
    air.setLight(next)
    const night=next==='night',sunset=next==='sunset'
    for(const light of scene.children){
      if(light.isDirectionalLight&&light!==sun)light.intensity=night?.33:sunset?.62:.22
      if(light.isHemisphereLight&&night)light.intensity=.53
    }
    sun.intensity=night?.46:sunset?2.25:2.7
    scene.fog.near=night?60:88;scene.fog.far=night?365:545
    if(night)scene.fog.color.setHex(0x141c39)
    renderer.shadowMap.enabled=!night
  }
  renderer.shadowMap.type=T.PCFShadowMap
  sun.castShadow=true;sun.shadow.mapSize.set(1536,1536)
  Object.assign(sun.shadow.camera,{left:-60,right:60,top:60,bottom:-60,near:5,far:490})
  sun.shadow.normalBias=.08;sun.shadow.bias=-.00015
  const load=tiles(data,map,scene,surfaces),goal=waypoint(scene),money=mint(scene)
  const rider=cyclist(surfaces.halo.map);scene.add(rider.root,rider.contact)
  let w,h,drag,pan=0,tilt=0
  canvas.onpointerdown=e=>{
    if(drag)return
    canvas.setPointerCapture(e.pointerId)
    drag={id:e.pointerId,x:e.clientX,y:e.clientY}
  }
  canvas.onpointermove=e=>{
    if(drag?.id!==e.pointerId)return
    pan=T.MathUtils.clamp((e.clientX-drag.x)/w*3,-1.65,1.65)
    tilt=T.MathUtils.clamp((e.clientY-drag.y)/h*2,-.68,1.23)
  }
  canvas.onlostpointercapture=e=>{if(drag?.id===e.pointerId)drag=null}
  canvas.oncontextmenu=e=>e.preventDefault()
  function render(r,view,target,t,reduced,coins=[],light='day'){
    setLight(light)
    illuminate(r,light)
    if(w!==innerWidth||h!==innerHeight){
      w=innerWidth;h=innerHeight
      camera.aspect=w/h
      renderer.setPixelRatio(Math.min(1.6,devicePixelRatio,Math.sqrt(2100000/(w*h))))
      renderer.setSize(w,h,false)
    }
    const title=view==='title',follow=view==='chase',aspect=w/h
    const lamp=load(r,t,title)
    money(r,coins,t,reduced)
    const back=title?4.45:follow?4.45:0
    const s=Math.sin(r.yaw),c=Math.cos(r.yaw)
    const v=reduced?0:r.speed/13
    camera.fov=(title?49:follow?59:67)+(aspect<1?12:0)+v*5
    camera.updateProjectionMatrix()
    camera.position.set(r.x-s*back,(title?1.36:follow?2.17:1.65)+Math.sin(r.crank*2)*v*.022,r.z+c*back)
    camera.rotation.set(title?(aspect>1?.028:-.23):follow?-.135:-.015,-r.yaw+(title&&aspect>1?.31:0),-.036*r.steer*v,'YXZ')
    if(!drag){pan*=reduced?0:.84;tilt*=reduced?0:.84}
    if(!title){camera.rotation.y+=pan;camera.rotation.x+=tilt}
    air.clock.value=t
    rider.contact.visible=rider.root.visible=title||follow
    if(rider.root.visible)rider.update(r,mode)
    sun.target.position.set(Math.round(r.x/10)*10,0,Math.round(r.z/10)*10)
    sun.position.copy(sun.target.position).add(new T.Vector3(115,300,-76))
    goal(r,target&&distance(r,target)<460?target:null,t)
    reflection.capture(renderer,scene,camera)
    renderer.render(scene,camera)
    if(view==='bike'){
      // Two convex mirrors sample different parts of one rear view. Updating
      // at 20 Hz keeps the handlebars responsive on mobile GPUs.
      if(t<lastMirror||t-lastMirror>=.05){
        lastMirror=t
        rear.position.set(r.x,1.58,r.z)
        rear.rotation.set(-.07,Math.PI-r.yaw,0,'YXZ')
        renderer.shadowMap.autoUpdate=false
        // The forward pavement projection is outside the rear camera's view.
        reflection.uniforms.underStreet.value=true
        try{
          renderer.setRenderTarget(rearView)
          renderer.render(scene,rear)
        }finally{
          renderer.setRenderTarget(null)
          renderer.shadowMap.autoUpdate=true
          reflection.uniforms.underStreet.value=false
        }
      }
      bars(renderer,r,reduced,pan,tilt,light,lamp)
    }else lastMirror=-1
  }
  return render
}
