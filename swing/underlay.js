// Sculpted base layer for the Local 30 climber. Each sleeve, glove, leg and
// boot is assembled in joint coordinates, with a single cloth mesh per joint.
import * as T from '../assets/vendor/three.module.min.js'
import {fabric} from './print.js'

const red=0xdf1938, ink=0x090d15, graphite=0x354154
const denim=0x143c6a, leather=0x1b212e, crimson=0xe5193d, ruby=0x7a1a2a
const ivory=0xf7e9d6
const sides=[-1,1], tau=2*Math.PI

function pattern(){
  const pos=[],cuts=[],indices=[],colors=[],tint=new T.Color(),material=fabric()
  function vertex(color,x,y,z,a=0,piece=0){
    cuts.push(Math.sign(piece)*Math.sin(a),Math.cos(a),Math.abs(piece))
    tint.setHex(color)
    pos.push(x,y,z)
    colors.push(tint.r,tint.g,tint.b)
  }
  // Horizontal sections run from the lower end up, sharing vertices around
  // each ring. Profiles may shift off axis to model the calf and thumb.
  function profile(color,rows,n=20,shape=null,piece=0){
    // Smooth long anatomical profiles without rounding cuffs or trim.
    if(rows.length>=7){
      const path=new T.CatmullRomCurve3(rows.map(([y,w,d])=>new T.Vector3(w,y,d)))
      const sections=[]
      rows.forEach((row,j)=>{
        if(j){
          const p=path.getPoint((j-.5)/(rows.length-1))
          sections.push([p.y,p.x,p.z,((rows[j-1][3]||0)+(row[3]||0))*.5])
        }
        sections.push(row)
      })
      rows=sections
    }
    const first=pos.length/3
    for(let j=0;j<rows.length;j++){
      const [y,w,d=w,z=0,x=0]=rows[j]
      const base=pos.length/3
      for(let i=0;i<n;i++){
        const a=i*tau/n
        const radius=shape?shape(a,y):1
        vertex(color,x+Math.sin(a)*w*radius,y,z-Math.cos(a)*d*radius,a,piece)
        if(j){
          const k=base+i,l=base+(i+1)%n
          indices.push(k-n,k,l,k-n,l,l-n)
        }
      }
    }
    const last=pos.length/3-n
    for(let i=2;i<n;i++)indices.push(first,first+i-1,first+i,last,last+i,last+i-1)
  }
  function stroke(color,r,points,smooth=1){
    const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
    const tube=new T.TubeGeometry(path,(points.length-1)*smooth,r,6,false)
    const start=pos.length/3,attr=tube.attributes.position
    for(let i=0;i<attr.count;i++)vertex(color,attr.getX(i),attr.getY(i),attr.getZ(i))
    for(const i of tube.index.array)indices.push(i+start)
    tube.dispose()
  }
  function sew(parent){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    g.setAttribute('cut',new T.Float32BufferAttribute(cuts,3))
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    g.setIndex(indices)
    g.computeVertexNormals()
    parent.add(new T.Mesh(g,material))
    cuts.length=pos.length=indices.length=colors.length=0
  }
  return {profile,stroke,sew}
}

// One draw call per set of pyramid studs or crown spikes.
function hardware(parent,geometry,transforms){
  const metal=new T.MeshStandardMaterial({color:0xdddfea,metalness:.42,roughness:.31})
  const parts=new T.InstancedMesh(geometry,metal,transforms.length)
  transforms.forEach((m,i)=>parts.setMatrixAt(i,m))
  parent.add(parts)
}
function cuff(elbow){
  const band=new T.Mesh(new T.CylinderGeometry(.078,.069,.078,32),
    new T.MeshStandardMaterial({color:0x100e17,roughness:.48}))
  band.position.y=-.29
  elbow.add(band)
  const matrices=[]
  for(let j=-1;j<=1;j++)for(let i=0;i<16;i++){
    const a=tau*i/16,r=.075+.003*j
    matrices.push(new T.Matrix4().makeRotationY(a).setPosition(r*Math.sin(a),-.29+j*.023,r*Math.cos(a)))
  }
  hardware(elbow,new T.BoxGeometry(.017,.016,.012),matrices)
}

const skull=[[-.153,.051,.061,-.081],[-.137,.081,.088,-.064],[-.115,.095,.112,-.042],
  [-.075,.117,.135,-.021],[-.036,.134,.153,-.009],[.024,.142,.161,.001],
  [.078,.141,.157,.01],[.119,.131,.148,.015],[.151,.109,.124,.018],
  [.173,.078,.092,.019],[.187,.044,.051,.019],[.192,.009,.014,.019]]

// Build the lens and its raised surround on the jaw/brow profile itself.
// Radial rings give the white insert a convex surface even at a side angle.
function eyepiece(side){
  const corners=[[.125,.016],[.49,.056],[1.164,.117],[1.085,.076],[1.034,.014],
    [.926,-.025],[.674,-.052],[.405,-.047],[.211,-.022]]
  const shape=new T.CatmullRomCurve3(corners.map(([a,h])=>new T.Vector3(a,h*6,0)),true)
  const pos=[],index=[],colors=[]
  const n=56
  const rings=[[.003,.023],[.24,.022],[.5,.019],[.72,.013],[.76,.012],[.78,.016],[.82,.017],[.94,.014],[1,.009],[1.015,-.002]]
  for(const [i,[scale,lift]] of rings.entries()){
    const c=new T.Color(i<5?0xfafcff:i===6?0x272338:0x090712)
    for(let j=0;j<n;j++){
      const p=shape.getPoint(j/n)
      const a=.59+(p.x-.59)*scale,y=.016+(p.y/6-.016)*scale
      const row=skull.findIndex(r=>r[0]>=y)
      const lo=skull[row-1],hi=skull[row],v=(y-lo[0])/(hi[0]-lo[0])
      const at=k=>lo[k]+(hi[k]-lo[k])*v
      pos.push(side*(at(1)+lift)*Math.sin(a),y,at(3)-(at(2)+lift)*Math.cos(a))
      colors.push(c.r,c.g,c.b)
      const k=i*n+j,l=i*n+(j+1)%n
      if(i)index.push(k-n,k,l,l,l-n,k-n)
    }
  }
  for(let j=2;j<n;j++)index.push(0,j-1,j)
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setIndex(index)
  g.computeVertexNormals()
  const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.34})
  mat.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float lightLens=smoothstep(.35,.8,diffuseColor.r);
      vec3 glass=mix(vec3(.43,.64,.83),vec3(.97,1.,1.),smoothstep(-.6,.3,normal.y));
      outgoingLight=mix(outgoingLight,glass,lightLens*.94);
      #include <opaque_fragment>`)
  }
  return new T.Mesh(g,mat)
}

function mask(k,chest,head){
  k.profile(red,[[.587,.126,.113],[.669,.115,.116],[.739,.107,.113],[.867,.102,.108]],24,null,3)
  k.sew(chest)
  k.profile(red,skull,48,null,1)
  k.sew(head)
  head.scale.setScalar(1.115)
  for(const s of sides)head.add(eyepiece(s))
  // A swept row of metal cones from the hairline to the nape.
  const crown=[[.142,-.105,-.73],[.183,-.044,-.37],[.19,.028,.08],
    [.17,.113,.58],[.122,.165,1.07],[.051,.171,1.49]]
  const spikes=crown.map(([y,z,a])=>new T.Matrix4().makeRotationX(a).setPosition(0,y-.002,z))
  const edge=[[0,-.008],[.024,-.008],[.023,.005],[.02,.009],[.002,.062],[0,.065]]
  hardware(head,new T.LatheGeometry(edge.map(([x,y])=>new T.Vector2(x,y)),16),spikes)
}

function sleeve(k,upper,elbow,s){
  const {profile,stroke,sew}=k
  // The deltoid rounds into the bicep. Forearm widens near the elbow.
  profile(red,[[-.423,.054,.062],[-.393,.068,.074],[-.359,.073,.084,.005],
    [-.32,.076,.084,.011],[-.265,.089,.105,.003],[-.216,.096,.11,-.002],
    [-.174,.095,.101,.002],[-.144,.094,.103,.006],[-.089,.108,.12,.004],
    [-.036,.118,.129],[.014,.115,.123],[.054,.09,.096],[.082,.052,.057],[.092,.017,.021]],24,
    (a,y)=>1+.037*Math.cos(3*a+y*7),2*s)
  sew(upper)
  profile(red,[[-.321,.054,.057],[-.278,.059,.062],[-.223,.066,.067,-.006],
    [-.167,.084,.084,-.007],[-.127,.091,.094,-.004],[-.085,.093,.1,.002],
    [-.048,.087,.092,.007],[-.007,.073,.079],[.031,.064,.068]],20,
    (a,y)=>1+.043*Math.sin(3*a-y*8),3)
  cuff(elbow)
  profile(red,[[-.443,.053,.065,-.009],[-.418,.066,.079,-.002],[-.369,.059,.073],
    [-.334,.048,.062],[-.31,.045,.057]],16,null,3)
  for(let j=0;j<4;j++){
    const z=-.061+j*.036
    const end=-.468+(j===3?.022:j===2?.008:0)
    profile(crimson,[[end,.016,.013,z,-s*.016],[end+.009,.037,.017,z,-s*.016],
      [end+.028,.049,.018,z,-s*.005],[-.413,.043,.02,z,s*.014],[-.393,.031,.018,z,s*.022]],10)
    const x=.065-Math.abs(j-1.5)*.009
    stroke(ruby,.004,[[s*(x-.006),-.389,z],[s*x,-.404,z],[s*(x-.008),-.418,z]])
    stroke(ink,.005,[[s*.043,-.401,z],[s*.036,-.44,z],[s*.011,end,z]])
  }
  profile(crimson,[[-.433,.014,.015,-.063,-s*.041],[-.397,.023,.029,-.075,-s*.052],
    [-.36,.029,.03,-.061,-s*.038],[-.345,.014,.018,-.051,-s*.028]],12)
  sew(elbow)
}

function leg(k,thigh,shin,s){
  const {profile,stroke,sew}=k
  profile(denim,[[-.575,.066,.076],[-.538,.089,.096,-.012],[-.493,.095,.111,-.013],
    [-.452,.093,.102,-.005],[-.408,.101,.108],[-.348,.11,.122,-.003],
    [-.281,.12,.134,-.006],[-.209,.129,.145,-.005],[-.155,.132,.151,.004],
    [-.09,.132,.155,.011],[-.018,.121,.141,.012],[.029,.116,.128,.012],[.061,.098,.114,.01]],24,
    (a,y)=>1+.028*Math.cos(3*a+3*y)+.014*Math.sin(47*y+a))
  stroke(graphite,.004,[[s*.119,-.019,-.028],[s*.135,-.13,-.018],[s*.123,-.255,-.022],
    [s*.112,-.347,-.032],[s*.094,-.409,-.042],[s*.093,-.471,-.018]],2)
  for(const i of [-1,1])stroke(ink,.003,[[s*.07,-.476+i*.029,-.071],
    [s*.04,-.478+i*.042,-.100],[0,-.473+i*.049,-.106],[-s*.049,-.478+i*.041,-.09]])
  for(const i of [0,1,2])stroke(graphite,.003,[[s*.07,-.402+i*.016,.071],
    [s*.023,-.407+i*.016,.103],[0,-.407+i*.016,.107],[-s*.053,-.392+i*.016,.097]])
  sew(thigh)
  profile(denim,[[-.433,.066,.076],[-.365,.066,.071],[-.306,.069,.074,.01],
    [-.263,.081,.084,.012],[-.206,.099,.095,.016],[-.164,.106,.105,.021],
    [-.126,.109,.11,.018],[-.091,.105,.105,.01],[-.043,.094,.097,.004],
    [.001,.089,.099],[.041,.075,.076]],22,
    (a,y)=>1+.022*Math.sin(3*a+y*5)+.024*Math.cos(88*y+a))
  stroke(graphite,.004,[[s*.086,-.008,.015],[s*.108,-.125,.018],[s*.097,-.211,.046],
    [s*.075,-.273,.044],[s*.068,-.354,.014]])
  profile(red,[[-.401,.078,.078],[-.32,.074,.08,.009],[-.26,.087,.092,.013],[-.209,.105,.1,.015],[-.197,.105,.1,.015]],22,null,3)
  profile(ink,[[-.398,.077,.076],[-.374,.076,.078],[-.359,.073,.079]])
  sew(shin)
}

function sneaker(k,boot,s){
  const {profile,stroke,sew}=k
  // The heel, toe cap and tread are independent sections of the high tops.
  profile(crimson,[[-.151,.078,.169,-.059],[-.148,.09,.185,-.064],[-.138,.095,.194,-.067]])
  profile(ivory,[[-.142,.094,.191,-.068],[-.125,.098,.197,-.068],[-.101,.097,.196,-.068]])
  profile(leather,[[-.102,.095,.196,-.068],[-.076,.094,.189,-.064],[-.06,.092,.177,-.059],
    [-.044,.091,.15,-.041],[-.012,.09,.124,-.023],[.031,.087,.103,-.004],
    [.07,.088,.094,.005],[.101,.08,.083,.006]])
  profile(crimson,[[-.093,.095,.194,-.067],[-.078,.096,.193,-.067],[-.063,.095,.182,-.062]])
  profile(ruby,[[.011,.089,.119,-.015],[.039,.09,.107,-.004]])
  profile(crimson,[[.061,.091,.099,.005],[.095,.09,.095,.004]])
  profile(ink,[[.089,.091,.095,.004],[.106,.083,.085,.006]])
  const laces=[[.076,-.106],[.052,-.114],[.028,-.129],[.004,-.144],[-.018,-.165],[-.035,-.19],[-.048,-.215]]
  for(const [y,z] of laces){
    stroke(ivory,.0055,[[-.052,y+.004,z+.019],[0,y,z],[.052,y-.004,z+.013]],3)
    for(const v of sides)stroke(graphite,.008,[[.053*v,y+.005,z+.012],[.053*v,y-.005,z+.012]])
  }
  stroke(ivory,.012,[[s*.079,-.041,-.119],[s*.095,-.034,-.047],[s*.089,-.017,.011],[s*.066,.003,.059]],2)
  stroke(crimson,.016,[[0,-.072,.117],[0,-.026,.106],[0,.028,.103],[0,.104,.09]])
  stroke(ivory,.006,[[-.045,.047,.085],[0,.05,.108],[.045,.047,.085]],2)
  for(let i=0;i<7;i++){
    const z=.062-i*.042,w=.067-.003*(i-3)**2
    stroke(ruby,.006,[[-w,-.15,z],[0,-.15,z+.014],[w,-.15,z]])
  }
  sew(boot)
}

export function baseLayer({hips,chest,head,arms,legs,hands,feet},joint){
  const k=pattern()
  k.profile(denim,[[-.171,.041,.026,.011],[-.157,.069,.057,.008],[-.138,.121,.081,.009],
    [-.112,.177,.107,.011],[-.066,.219,.134,.007],[-.021,.238,.15,.004],
    [.025,.24,.157],[.056,.225,.143]],28)
  k.profile(ink,[[-.023,.24,.153,.004],[.012,.244,.158],[.035,.235,.151]],28)
  k.sew(hips)
  mask(k,chest,head)
  for(const s of sides){
    const upper=joint(chest,s*.335,.491,0),elbow=joint(upper,0,-.376,0)
    sleeve(k,upper,elbow,s)
    arms.push({upper,elbow,s})
    hands.push(joint(elbow,0,-.411,-.035))
    const thigh=joint(hips,.128*s,-.065,0),shin=joint(thigh,0,-.52,0),boot=joint(shin,0,-.473,0)
    leg(k,thigh,shin,s)
    sneaker(k,boot,s)
    legs.push({thigh,shin,boot,s})
    feet.push(joint(boot,0,-.136,-.046))
  }
}
