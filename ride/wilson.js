import * as T from '../assets/vendor/three.module.min.js'

const ink=0x101c37,blue=0x104be0,gold=0xffca0b,white=0xfffaf1,skin=0xc77a52
const up=new T.Vector3(0,1,0),v=(...xyz)=>new T.Vector3(...xyz)
export function cyclist(falloff){
  const root=new T.Group(),mats=new Map()
  function part(geo,color,p,parent=root){
    if(!mats.has(color))mats.set(color,new T.MeshStandardMaterial({color,roughness:.62}))
    const obj=new T.Mesh(geo,mats.get(color))
    obj.position.copy(p);parent.add(obj);obj.castShadow=true
    return obj
  }
  function oval(p,w,h,d,c){
    const obj=part(new T.SphereGeometry(1,16,12),c,v(...p))
    obj.scale.set(w,h,d);return obj
  }
  function align(o,a,b){
    o.position.lerpVectors(a,b,.5)
    const diff=b.clone().sub(a)
    o.scale.y=diff.length();o.quaternion.setFromUnitVectors(up,diff.normalize())
  }
  function rod(a,b,r,color,end=r){
    const o=part(new T.CylinderGeometry(end,r,1,10),color,v())
    align(o,v(...a),v(...b));return o
  }
  const wheels=[]
  for(const z of [-.59,.53]){
    const wheel=new T.Group();root.add(wheel);wheels.push(wheel)
    wheel.position.set(0,.396,z)
    for(const [r,t,c] of [[.323,.032,ink],[.284,.013,0xffbf14]]){
      part(new T.TorusGeometry(r,t,9,40),c,v(),wheel).rotation.y=Math.PI/2
    }
    const spokes=[]
    for(let i=0;i<22;i++){
      const a=i*Math.PI/11
      spokes.push(0,0,0,0,Math.sin(a)*.28,Math.cos(a)*.28)
    }
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(spokes,3))
    wheel.add(new T.LineSegments(geo,new T.LineBasicMaterial({color:0xadbfd9})))
  }
  const hub=[0,.36,.045],seat=[0,.95,.18],head=[0,.93,-.46]
  rod(hub,head,.042,gold);rod(hub,seat,.029,gold);rod(head,[0,.82,.15],.03,gold)
  rod(head,[0,1.08,-.54],.024,ink)
  rod([-.34,1.08,-.54],[.34,1.08,-.54],.021,ink)
  oval([0,.96,.16],.11,.046,.17,ink)
  const legs=[]
  for(const s of [-1,1]){
    rod([s*.055,.396,-.59],head,.023,gold)
    rod([s*.058,.396,.53],[0,.82,.15],.021,gold)
    rod([s*.058,.396,.53],hub,.018,gold)
    const hand=[s*.285,1.1,-.54],elbow=[s*.292,1.245,-.246],shoulder=[s*.176,1.48,-.168]
    rod(shoulder,elbow,.09,blue,.071)
    rod([s*.257,1.315,-.222],[s*.269,1.29,-.23],.076,white)
    rod(elbow,hand,.066,skin,.042)
    oval(hand,.064,.055,.07,ink)
    legs.push({s,hip:v(s*.098,1.015,.116),thigh:rod(hub,seat,.105,ink,.074),
      calf:rod(hub,seat,.069,skin,.038),sock:rod(hub,seat,.052,blue,.043),
      shoe:oval([0,0,0],.065,.055,.14,gold),crank:rod(hub,seat,.016,ink)})
  }
  oval([0,1.04,.14],.201,.146,.181,ink)
  oval([0,1.283,-.02],.237,.363,.168,blue).rotation.x=-.56
  oval([0,1.1,.115],.202,.06,.16,gold).rotation.x=-.56
  rod([0,1.45,-.15],[0,1.63,-.235],.087,skin)
  oval([0,1.68,-.256],.135,.167,.143,skin)
  oval([0,1.71,-.216],.14,.156,.135,ink)
  oval([0,1.784,-.26],.171,.129,.194,blue)
  oval([0,1.79,-.26],.045,.132,.196,gold)
  for(const s of [-1,1]){
    oval([s*.085,1.86,-.247],.019,.036,.096,ink)
    rod([s*.131,1.7,-.277],[s*.132,1.689,-.37],.013,ink)
    oval([s*.135,1.681,-.258],.022,.037,.029,skin)
  }
  const bag=part(new T.BoxGeometry(.393,.455,.18),ink,v(0,1.371,.095))
  bag.rotation.x=-.56
  const c=document.createElement('canvas');c.width=384;c.height=448
  const ctx=c.getContext('2d')
  ctx.fillStyle='#101d3e';ctx.fillRect(0,0,384,448)
  ctx.fillStyle='#1154cf';ctx.fillRect(12,13,360,318)
  ctx.textAlign='center';ctx.fillStyle='white';ctx.font='bold 63px sans-serif';ctx.fillText('WILSON',192,84)
  ctx.font='italic 1000 236px sans-serif';ctx.fillText('8',192,289)
  ctx.fillStyle='#ffdf18';ctx.fillRect(12,331,360,105)
  ctx.fillStyle='#101d3e';ctx.font='1000 63px sans-serif';ctx.fillText('LOCAL 3',192,406)
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace
  const patch=new T.Mesh(new T.PlaneGeometry(.39,.45),new T.MeshBasicMaterial({map:tex}))
  bag.add(patch);patch.position.z=.092
  const contact=new T.Mesh(new T.PlaneGeometry(1.15,3.8),new T.MeshBasicMaterial({
    map:falloff,color:0x050614,transparent:true,opacity:.85,depthWrite:false
  }))
  const tail=new T.Mesh(new T.BoxGeometry(.108,.046,.04),new T.MeshBasicMaterial({color:0xff3020}))
  tail.position.set(0,.886,.256)
  root.add(tail)
  const glow=new T.Sprite(new T.SpriteMaterial({map:falloff,color:0xff270e,
    blending:T.AdditiveBlending,transparent:true,depthWrite:false}))
  glow.scale.set(.45,.32,1);glow.position.z=.03;tail.add(glow)
  const red=new T.Mesh(new T.PlaneGeometry(.7,2.1),new T.MeshBasicMaterial({
    map:falloff,color:0xfd1308,transparent:true,blending:T.AdditiveBlending,depthWrite:false
  }))
  red.position.set(0,-.82,.003)
  contact.add(red)
  function update(r,mode){
    glow.visible=red.visible=mode!=='day'
    contact.position.set(r.x,.106,r.z)
    contact.rotation.set(-Math.PI/2,-r.yaw,0,'YXZ')
    mats.get(gold).color.set(r.paint??gold)
    root.position.set(r.x,0,r.z);root.rotation.set(0,-r.yaw,-r.steer*r.speed*.021,'YXZ')
    for(const wheel of wheels)wheel.rotation.x=-r.mileage/.35
    // Solve a two-link leg against each opposing crank pin.
    for(const {s,hip,thigh,calf,sock,shoe,crank} of legs){
      const a=r.crank
      const foot=v(.13*s,.41+.165*s*Math.cos(a),.045-.165*s*Math.sin(a))
      const diff=foot.clone().sub(hip)
      const normal=v(0,-diff.z,diff.y).normalize()
      const knee=hip.clone().lerp(foot,.5).addScaledVector(normal,Math.sqrt(Math.max(0,.418**2-diff.lengthSq()*.25)))
      align(thigh,hip,knee);align(calf,knee,foot)
      align(sock,knee.clone().lerp(foot,.59),foot)
      align(crank,v(...hub),foot);shoe.position.copy(foot);shoe.position.z-=.045
    }
  }
  return {root,contact,update}
}
