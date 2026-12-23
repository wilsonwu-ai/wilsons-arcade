import * as T from '../assets/vendor/three.module.min.js'
import {Batch} from './blocks.js'
import {random} from './paint.js'
import {distance} from './streets.js'

// Build each sedan once. The same closed body, glass and wheels travel together
// as one draw call even when the vehicle changes streets.
function sedan(materials,color,taxi){
  const b=new Batch(materials),glass=0x28394a,rubber=0x19191e,trim=0xaeb8c3
  // Horizontal slices [height, tail, nose, half width, clipped corners].
  function outline([h,rear,front,w,cut]){
    return [[rear,h,-w+cut],[rear+cut,h,-w],[front-cut,h,-w],[front,h,-w+cut],
      [front,h,w-cut],[front-cut,h,w],[rear+cut,h,w],[rear,h,w-cut]]
  }
  const profile=[
    [.19,-2.23,2.23,.79,.16],[.33,-2.37,2.36,.92,.18],[.63,-2.35,2.32,.95,.2],
    [.83,-2.32,2.17,.92,.17],[.95,-1.96,1.14,.89,.16],
    [1.42,-1.15,.39,.73,.19],[1.49,-1,.32,.68,.2]
  ].map(outline)
  profile.forEach((rim,i)=>{
    const next=profile[i+1]
    for(let k=0;k<8;k++){
      const j=(k+1)%8
      if(next)b.face([rim[k],rim[j],next[j],next[k]],i===4?glass:i===0?rubber:color)
      else b.face([rim[k],rim[j],[-.4,1.54,0]],color)
    }
  })
  b.box(2.35,.35,0,.03,.32,1.06,0x161e23)
  b.box(-2.36,.44,0,.03,.22,.52,0xf2bb38)
  b.box(-2.36,.72,0,.03,.042,1.56,trim)
  for(const side of [-1,1]){
    b.box(-2.34,.61,side*.57,.09,.155,.46,0xc91c0c)
    b.box(2.29,.62,side*.59,.08,.154,.47,0xfff1cb)
    b.box(.72,.95,side*.979,.25,.15,.15,color)
    b.box(-.05,.23,side*.92,2.25,.072,.063,rubber)
    b.face([[-.53,.94,.9*side],[-.41,.94,.9*side],[-.4,1.44,.74*side],[-.54,1.44,.74*side]],rubber)
    for(const x of [-1.48,1.46]){
      for(const [r,t,col] of [[.336,.96,rubber],[.213,.968,trim],[.135,.973,glass],[.065,.977,trim]]){
        const point=i=>[x+r*Math.sin(i*Math.PI/7),.376+r*Math.cos(i*Math.PI/7),t*side]
        for(let i=0;i<14;i++)b.face([point(i),point(i+1),[x,.376,t*side]],col)
      }
    }
  }
  if(taxi){
    b.box(-.26,1.52,0,.38,.23,1,0xffe6ae)
    b.box(-.26,1.74,0,.42,.024,1.05,0x2a2622)
    for(const s of [-1,1])for(let i=0;i<9;i++)b.box(-.78+i*.17,.57+i%2*.085,s*.954,.16,.086,.01,0x1f2028)
  }
  const mesh=b.finish().children[0]
  mesh.layers.enable(1)
  const lights=new Batch(materials)
  for(const side of [-1,1]){
    lights.halo([2.4,.7,side*.59],0xfff3dc)
    lights.halo([-2.41,.69,side*.57],0xff1509)
  }
  for(const [front,end,color] of [[1,12,0xfff1c6],[-1,-5,0xff2514]]){
    lights.face([[front,.116,-2.8],[front,.116,2.8],[end,.116,2.8],[end,.116,-2.8]],color,'pool')
  }
  const beams=lights.finish()
  beams.name='lights';mesh.add(beams)
  const shadow=new T.Mesh(new T.PlaneGeometry(4.8,1.94),new T.MeshBasicMaterial({color:0x151422,transparent:true,opacity:.42,depthWrite:false}))
  shadow.rotation.x=-Math.PI/2;shadow.position.y=.094;mesh.add(shadow)
  return mesh
}

// Lane followers carry their distance across junctions. Prefer continuing on
// the same street, exclude narrow paths, and turn around only at dead ends.
function onward(road){
  let best,score=-Infinity
  for(const other of road.b.links){
    if(other===road||other.w<8)continue
    const sign=other.a===road.b?1:-1
    const rank=sign*(road.dx*other.dx+road.dz*other.dz)+(road.name===other.name?1:0)
    if(rank>score){score=rank;best=sign===1?other:reverse(other)}
  }
  return best
}
function reverse(r){return {...r,a:r.b,b:r.a,dx:-r.dx,dz:-r.dz}}
function pose(obj,road,d,offset){
  obj.position.set(road.a.x+d*road.dx-offset*road.dz,0,road.a.z+d*road.dz+offset*road.dx)
  obj.rotation.y=-Math.atan2(road.dz,road.dx)
}

export function traffic(scene,materials){
  const rand=random(152)
  const kinds=[0xffb300,0x31465b,0xe4e5df,0x912416,0x222732,0xa9b4c4].map((c,i)=>sedan(materials,c,i===0))
  const cars=Array.from({length:32},(_,i)=>{
    const mesh=kinds[i%3===0?0:i%kinds.length].clone()
    mesh.getObjectByName('lights').visible=i<13
    mesh.visible=false;scene.add(mesh)
    return {mesh,road:null,v:i<13?7+rand()*5.2:0}
  })
  let clock
  return (r,t,roads)=>{
    const dt=Math.min(.12,Math.max(0,t-(clock??t)));clock=t
    for(const car of cars){
      const {mesh,v}=car
      if(!car.road||distance(r,mesh.position)>235){
        mesh.visible=false
        for(let i=0;i<16;i++){
          const road=roads[Math.floor(rand()*roads.length)]
          if(!road||road.w<(v?11:9)||road.length<53||/^(East|West|Center) Dr$/.test(road.name))continue
          const d=16+rand()*(road.length-32)
          pose(mesh,road,d,v?-1.97:1.26-road.w/2)
          const range=distance(r,mesh.position)
          if(range<24||range>214||cars.some(c=>c.mesh.visible&&distance(mesh.position,c.mesh.position)<12))continue
          car.road=road;car.d=d;mesh.visible=true;break
        }
        if(!mesh.visible){car.road=null;continue}
      }
      if(v){
        car.d+=v*dt
        if(car.d>car.road.length){
          car.d-=car.road.length
          car.road=onward(car.road)
          if(!car.road){mesh.visible=false;continue}
        }
        pose(mesh,car.road,car.d,-1.97)
      }
      // The ride is noncompetitive with traffic. Hide very close passes to keep the lens clear.
      mesh.visible=distance(r,mesh.position)>2.85
    }
  }
}

// Share a single instanced draw across the pedestrians. Opposite arm and leg
// phases keep the weight over the planted foot as each walker crosses a block.
export function walkers(scene){
  const count=96,rand=random(2571)
  const mesh=new T.InstancedMesh(new T.SphereGeometry(1,7,6),new T.MeshLambertMaterial(),count*14)
  mesh.frustumCulled=false;mesh.castShadow=mesh.receiveShadow=true
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  scene.add(mesh)
  const pick=values=>values[Math.floor(rand()*values.length)]
  const list=Array.from({length:count},()=>({
    skin:pick([0x6b4233,0xbc8760,0xc7875e,0xf9c495,0x8e5343]),
    coat:pick([0x275dab,0x863022,0xf0e5dc,0xdbad4d,0x938976,0x314e40,0x29293d]),
    jeans:pick([0x29293c,0x484e52,0x426098,0x373334]),
    height:.91+rand()*.2,v:1.12+rand()*.53,road:null
  }))
  const matrix=new T.Matrix4(),part=new T.Object3D(),base=new T.Object3D(),color=new T.Color()
  let n=0,clock
  function limb(x,y,z,w,h,d,angle,col){
    part.position.set(x,y,z);part.rotation.z=angle
    part.scale.set(w,h,d);part.updateMatrix()
    mesh.setMatrixAt(n,matrix.multiplyMatrices(base.matrix,part.matrix))
    mesh.setColorAt(n++,color.setHex(col))
  }
  return (r,t,roads)=>{
    n=0
    const dt=Math.min(.12,Math.max(0,t-(clock??t)));clock=t
    for(const p of list){
      if(!p.road||p.d>p.road.length-8||distance(r,p)>124){
        p.road=null
        for(let i=0;i<17;i++){
          const road=roads[Math.floor(rand()*roads.length)]
          if(!road||road.length<40)continue
          const d=9+rand()*(road.length-18)
          const dist=Math.hypot(road.a.x+d*road.dx-r.x,road.a.z+d*road.dz-r.z)
          if(dist<18||dist>120)continue
          p.road=road;p.d=d;p.offset=(rand()<.5?1:-1)*(road.w/2+2.35+rand()*1.3)
          break
        }
      }
      if(!p.road)continue
      p.d+=dt*p.v
      pose(base,p.road,p.d,p.offset)
      p.x=base.position.x;p.z=base.position.z
      const phase=p.d*4.1
      base.scale.setScalar(p.height);base.position.y=.04+.03*Math.cos(2*phase)
      base.updateMatrix()
      limb(0,1.16,0,.16,.345,.222,0,p.coat)
      limb(.028,1.58,0,.108,.153,.111,0,p.skin)
      limb(.009,1.656,0,.123,.096,.117,0,0x2b2426)
      for(const s of [-1,1]){
        const a=.46*s*Math.sin(phase),b=a-.43*Math.max(0,-s*Math.cos(phase))
        const x=.43*Math.sin(a),y=.91-.43*Math.cos(a)
        limb(x*.5,.91+(y-.91)*.5,s*.104,.102,.251,.1,a,p.jeans)
        limb(x+.204*Math.sin(b),y-.204*Math.cos(b),s*.104,.083,.237,.078,b,p.jeans)
        limb(x+.41*Math.sin(b)+.04,y-.41*Math.cos(b),s*.104,.151,.072,.085,0,0x191c27)
        limb(-.155*Math.sin(a),1.211,s*.226,.078,.194,.075,-a,p.coat)
        limb(.046-.45*Math.sin(a),.951,s*.223,.059,.182,.06,.37-a,p.skin)
      }
    }
    mesh.count=n;mesh.instanceMatrix.needsUpdate=true
    if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
  }
}
