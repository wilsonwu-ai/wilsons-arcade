// A courier in a flight jacket. Every bone owns one vertex-colored mesh.
import * as T from '../assets/vendor/three.module.min.js'

const skins = [
  [0x952fff,0x19fff0,0xff5a09], [0xff293f,0xffd563,0x21eeff],
  [0x10a28f,0xd3ff19,0xff3677], [0xff7421,0xfef7ef,0xe60cff],
  [0x1769ff,0x33efff,0xb9fa32], [0xff2b96,0xffeecc,0x37faff],
  [0xdcff20,0x00ffe6,0xff35b1]
]
const black=0x100f29, charcoal=0x25243d
// Combine the rigid details on each limb once, keeping articulated joints separate.
const matte=new T.MeshToonMaterial({vertexColors:true})
const neon=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
const shape=new T.SphereGeometry(1,10,7).toNonIndexed()
const box=new T.BoxGeometry(2,2,2).toNonIndexed()
function mesh(parent,parts,material=matte){
  const pos=[],norm=[],rgb=[],v=new T.Vector3(),c=new T.Color()
  for(const [h,x,y,z,w,t,d,r=0,hard=false] of parts){
    c.set(h)
    const p=(hard?box:shape).attributes
    const cos=Math.cos(r),sin=Math.sin(r)
    for(let i=0;i<p.position.count;i++){
      v.fromBufferAttribute(p.position,i)
      pos.push(x+v.x*w*cos-v.y*t*sin,y+v.x*w*sin+v.y*t*cos,z+v.z*d)
      v.fromBufferAttribute(p.normal,i)
      v.set(v.x/w,v.y/t,v.z/d).normalize()
      norm.push(v.x*cos-v.y*sin,v.x*sin+v.y*cos,v.z)
      rgb.push(c.r,c.g,c.b)
    }
  }
  const g=new T.BufferGeometry()
  for(const [k,a] of [['position',pos],['normal',norm],['color',rgb]]) g.setAttribute(k,new T.Float32BufferAttribute(a,3))
  const obj=new T.Mesh(g,material)
  parent.add(obj)
  return obj
}
function joint(parent,x=0,y=0,z=0){
  const obj=new T.Group()
  obj.position.set(x,y,z)
  parent.add(obj)
  return obj
}
export function makeRider(index=0){
  const [suit,light,scarf]=skins[index%skins.length]
  const root=new T.Group(),hips=joint(root),chest=joint(hips,0,.08,0),head=joint(chest,0,.86,0)
  mesh(hips,[[charcoal,0,0,0,.302,.21,.21],[black,0,.105,0,.324,.095,.23]])
  mesh(chest,[[suit,0,.34,0,.36,.435,.236],[suit,0,.50,0,.43,.218,.24],
    [black,0,.39,.175,.195,.23,.097],[scarf,0,.661,0,.30,.110,.292]])
  mesh(chest,[[light,0,.43,.277,.045,.124,.016,-.50,true],
    [light,.02,.34,.277,.033,.091,.018,-.54,true],
    [0xffffff,-.055,.39,.28,.045,.06,.012,-.50,true]],neon)
  mesh(head,[[black,0,.07,0,.34,.331,.327],[charcoal,0,.124,.014,.344,.292,.33],
    [black,0,.04,-.14,.343,.162,.236],[black,-.309,.06,0,.067,.134,.139],
    [black,.309,.06,0,.067,.134,.139],[black,0,-.094,0,.287,.133,.308]])
  mesh(head,[[light,0,.063,-.212,.336,.09,.184],[light,0,-.023,-.314,.044,.134,.054],
    ...[-1,1].flatMap(s=>[[light,s*.296,.288,0,.037,.175,.065,-.26*s,true],
    [light,s*.36,.074,.004,.027,.074,.085],
    [light,s*.234,.039,.23,.069,.017,.049,.36*s,true]])],neon)
  const arms=[],legs=[],hands=[],feet=[]
  for(const s of [-1,1]){
    const shoulder=joint(chest,s*.334,.542,0),elbow=joint(shoulder,0,-.439,0)
    mesh(shoulder,[[suit,0,-.168,0,.166,.295,.181],
      [light,s*.015,-.228,0,.165,.052,.18],[black,0,-.389,0,.13,.115,.135]])
    mesh(elbow,[[suit,0,-.129,0,.142,.218,.142],[black,0,-.302,0,.126,.132,.12],
      [light,0,-.36,0,.123,.043,.122],[black,0,-.469,0,.117,.145,.122]])
    hands.push(joint(elbow,0,-.47,0))
    arms.push([shoulder,elbow,s])
    const thigh=joint(hips,s*.163,-.063,0),shin=joint(thigh,0,-.50,0)
    mesh(thigh,[[charcoal,0,-.199,0,.172,.341,.177],
      [black,s*.115,-.25,.005,.058,.115,.124,0,true],[black,0,-.471,-.02,.146,.146,.157]])
    mesh(shin,[[black,0,-.208,0,.124,.28,.141],[suit,0,-.369,0,.128,.091,.138],
      [charcoal,0,-.474,-.074,.145,.14,.213],[light,0,-.547,-.067,.146,.066,.229]])
    feet.push(joint(shin,0,-.547,-.067))
    legs.push([thigh,shin,s])
  }
  // Twin flowing scarf tails trail behind the helmet and bend with the turn.
  const tails=[1,-1].map(s=>{
    const geo=new T.PlaneGeometry(1,1,1,10)
    const mat=new T.MeshBasicMaterial({color:scarf,side:T.DoubleSide})
    const cloth=new T.Mesh(geo,mat)
    cloth.frustumCulled=false
    root.add(cloth)
    return {s,attr:geo.attributes.position}
  })
  const attach=new T.Vector3()
  function pose({time:t=0,grip=0,dive=0,turn=0,roll=0}){
    const wave=Math.sin(t*4+index*3.1)
    const pitch=grip? .19-dive*.35 : -.55-.72*dive
    hips.rotation.set(pitch+roll,-.17*turn,-turn*.46+.08*wave)
    chest.rotation.set(-.11,-grip*.28,grip*.17)
    head.rotation.set(-.27*pitch+.1,-turn*.18,0)
    for(const [arm,elbow,s] of arms){
      const hook=grip===s
      arm.rotation.set(hook?.39:-.27+.28*wave*s,0,s*(hook?2.72:grip?.86:1.48+.15*wave*s))
      elbow.rotation.set(hook?.15:.63+.14*wave,0,s*.08)
    }
    for(const [leg,shin,s] of legs){
      const tuck=grip?grip===s:s===1
      leg.rotation.set((tuck?1.12:.21)+.3*wave*s,0,s*(tuck?.43:.24))
      shin.rotation.x=-(tuck?1.4:.59)-wave*s*.28
    }
    attach.set(0,.64,.21).applyEuler(chest.rotation).add(chest.position).applyEuler(hips.rotation)
    for(const {s,attr} of tails){
      for(let i=0;i<=10;i++){
        const u=i*.1,f=(s>0?1.6:1.12)*u,w=(.092-.055*u)*(i===10?.35:1)
        const x=attach.x+.08*s+f*(.17*s-turn*.43+.11*Math.sin(t*9-5*u))
        const y=attach.y+f*(.12+.29*dive+.09*Math.sin(6*t-7*u+s))
        for(let k=0;k<2;k++) attr.setXYZ(2*i+k,x+(k?1:-1)*w,y+(k?1:-1)*w*.47,attach.z+f)
      }
      attr.needsUpdate=true
    }
  }
  pose({})
  return {root,pose,hands,feet}
}
