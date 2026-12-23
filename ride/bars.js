import * as T from '../assets/vendor/three.module.min.js'

// Separate lens keeps both grips visible on a portrait screen. All parts share
// the same steering axis, except the fork crown and rider's forearms.
export function handlebars(rearView){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(58,1,.01,5)
  const pivot=new T.Group(),bars=new T.Group()
  scene.add(pivot);pivot.add(bars)
  const sun=new T.DirectionalLight(0xffe3bf,3.7)
  const streetlamp=new T.DirectionalLight(0xffc178,0)
  scene.add(streetlamp)
  const fill=new T.HemisphereLight(0xeaf4ff,0x8ea7cc,1.82)
  sun.position.set(2,4,-2);scene.add(sun,fill)
  const silver=0x9da6b0,ink=0x151a22,rubber=0x22252a,blue=0x13327b,yellow=0xffbd04
  const mats=new Map(),up=new T.Vector3(0,1,0)
  const point=p=>new T.Vector3(...p)
  function add(geo,color){
    if(!mats.has(color))mats.set(color,new T.MeshStandardMaterial({color,metalness:color===silver?.45:.14,roughness:color===rubber?.82:.36}))
    const obj=new T.Mesh(geo,mats.get(color))
    bars.add(obj);return obj
  }
  function rod(a,b,r,col,end=r){
    const d=point(b).sub(point(a))
    const o=add(new T.CylinderGeometry(end,r,d.length(),24),col)
    o.position.lerpVectors(point(a),point(b),.5)
    o.quaternion.setFromUnitVectors(up,d.normalize())
    return o
  }
  function cable(points,r,col){
    add(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(point)),26,r,8),col)
  }
  function oval(x,y,z,w,h,d,col){
    const o=add(new T.SphereGeometry(1,24,16),col)
    o.position.set(x,y,z);o.scale.set(w,h,d)
    return o
  }
  rod([0,-.38,.13],[0,-.018,.09],.048,yellow,.042)
  rod([0,-.027,.09],[0,.016,.09],.034,ink)
  rod([0,0,0],[0,0,.09],.027,ink)
  rod([0,.016,.09],[0,.019,.09],.029,silver)
  rod([0,.019,.09],[0,.022,.09],.025,ink)
  rod([0,.022,.09],[0,.024,.09],.007,silver)
  rod([-.37,0,0],[.37,0,0],.015,ink)
  rod([-.079,0,0],[.079,0,0],.019,rubber)
  for(const s of [-1,1]){
    const sleeve=(x,l,r,col)=>rod([x*s,0,0],[(x+l)*s,0,0],r,col)
    sleeve(.367,.014,.023,silver);sleeve(.241,.127,.023,rubber)
    sleeve(.229,.014,.027,yellow);sleeve(.204,.025,.028,ink)
    sleeve(.034,.014,.024,ink);sleeve(.083,.006,.017,silver)
    for(let i=0;i<23;i++)sleeve(.242+.0054*i,.002,.024,ink)
    for(const d of [-1,1])rod([.041*s,.018,.014*d],[.041*s,.024,.014*d],.0045,silver)
    cable([[.216*s,0,0],[.225*s,.022,-.051],[.26*s,.024,-.072],[.344*s,.015,-.066]],.007,silver)
    cable([[.22*s,.008,-.032],[.18*s,.036,-.118],[.065*s,.032,-.158],[-.047*s,-.024,-.104],[0,-.25,.046]],.0031,rubber)
    const arm=rod([.533*s,-.31,.305],[.313*s,.002,.034],.079,0xb66f46,.043)
    pivot.attach(arm)
    rod([.402*s,-.125,.151],[.339*s,-.041,.075],.06,blue,.049)
    rod([.376*s,-.087,.117],[.368*s,-.078,.108],.058,yellow)
    oval(.309*s,.009,.017,.063,.047,.062,ink).rotation.z=-s*.34
    oval(.31*s,.027,.026,.056,.038,.058,blue).rotation.z=-s*.35
    for(let i=0;i<4;i++){
      const x=(.267+i*.026)*s
      oval(x,.021,-.02,.015,.029,.03,ink)
      oval(x,.037,-.015,.013,.017,.021,blue)
      oval(x,.004,-.038,.013,.019,.012,0xc78056)
    }
    oval(.264*s,-.016,.027,.027,.023,.036,ink)
    cable([[.267*s,.056,.035],[.296*s,.067,.029],[.346*s,.047,.039]],.0035,yellow)
  }
  for(const s of [-1,1]){
    rod([s*.19,.01,0],[s*.197,.08,-.02],.009,ink)
    rod([s*.197,.08,-.02],[s*.279,.132,-.025],.006,silver)
    oval(s*.292,.148,-.036,.067,.057,.019,ink)
    const rim=add(new T.TorusGeometry(.061,.004,8,36),silver)
    rim.position.set(s*.292,.148,-.014);rim.scale.y=.85
    // Horizontally reversed crops preserve left and right for the rider.
    const lens=new T.CircleGeometry(.059,44)
    const uv=lens.attributes.uv
    for(let j=0;j<uv.count;j++){
      const x=uv.getX(j)-.5,y=uv.getY(j)-.5
      const curve=1.+.44*(x*x+y*y)
      uv.setXY(j,.5-s*.162-x*.43*curve,.49+y*.77*curve)
    }
    const mirror=new T.Mesh(lens,new T.MeshBasicMaterial({map:rearView,color:0xe0eeff}))
    mirror.position.set(s*.292,.148,-.01);mirror.scale.y=.85
    bars.add(mirror)
  }
  rod([-.148,0,0],[-.148,.03,0],.012,ink)
  oval(-.148,.038,0,.032,.026,.032,silver)
  oval(-.148,.063,0,.007,.004,.007,ink)
  const screen=document.createElement('canvas');screen.width=256;screen.height=222
  const ctx=screen.getContext('2d'),tex=new T.CanvasTexture(screen)
  tex.colorSpace=T.SRGBColorSpace
  const computer=add(new T.BoxGeometry(.093,.083,.025),ink)
  computer.position.set(0,.045,.004);computer.rotation.x=-.55
  const display=new T.Mesh(new T.PlaneGeometry(.081,.071),new T.MeshBasicMaterial({map:tex}))
  computer.add(display);display.position.z=.013
  let last=''
  return (renderer,r,reduced,pan,tilt,light,lamp)=>{
    streetlamp.intensity=0
    if(lamp&&light!=='day'){
      const x=lamp[0]-r.x,z=lamp[2]-r.z,s=Math.sin(r.yaw),c=Math.cos(r.yaw)
      streetlamp.position.set(x*c+z*s,5,z*c-x*s)
      streetlamp.intensity=(light==='night'?3.5:1.7)*Math.max(0,1-(x*x+z*z)/196)**2
    }
    const night=light==='night'
    sun.color.setHex(night?0x8ebaff:light==='sunset'?0xff9c57:0xffe3bf)
    sun.intensity=night?1.4:3.7;fill.intensity=night?.62:1.82
    mats.get(yellow).color.set(r.paint??yellow)
    const speed=Math.round(r.speed*2.237)
    if(last!==light+speed){
      last=light+speed;ctx.fillStyle=night?'#061622':'#c2d3ba';ctx.fillRect(0,0,256,222)
      ctx.textAlign='center';ctx.fillStyle=night?'#65ffed':'#192029';ctx.font='bold 35px sans-serif'
      ctx.fillText('LOCAL 3',128,40);ctx.font='bold 123px monospace'
      ctx.fillText(String(speed).padStart(2,'0'),128,156)
      ctx.font='bold 32px sans-serif';ctx.fillText('MPH',128,203);tex.needsUpdate=true
    }
    const aspect=innerWidth/innerHeight
    camera.rotation.set(tilt,pan,0,'YXZ')
    camera.aspect=aspect;camera.updateProjectionMatrix()
    const z=Math.max(.53,.735/aspect)
    pivot.position.set(0,-.36*z+(reduced?0:Math.cos(r.crank*2)*.003*r.speed/12),-z)
    bars.rotation.y=-r.steer*.23
    pivot.rotation.z=reduced?0:-r.steer*.057+Math.sin(r.mileage)*.0016*r.speed
    renderer.autoClear=false;renderer.clearDepth();renderer.render(scene,camera);renderer.autoClear=true
  }
}
