// Sculpted base layer for the Local 30 climber. Each sleeve, glove, leg and
// boot is assembled in joint coordinates, with a single cloth mesh per joint.
import * as T from '../assets/vendor/three.module.min.js'

const midnight=0x1c273b, ink=0x090d15, graphite=0x354154
const denim=0x29303c, leather=0x1b212e, crimson=0xc12037, ruby=0x7a1a2a
const ivory=0xf7e9d6
const sides=[-1,1], tau=2*Math.PI

function fabric(){
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.56,metalness:.08})
  mat.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 local;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\n local=position;')
    shader.fragmentShader='varying vec3 local;\n'+shader.fragmentShader.replace(
      '#include <color_fragment>',`#include <color_fragment>
      // Two diagonal threads, attenuated before the screen Nyquist limit.
      vec2 fibre=vec2(local.x+local.z,local.y)*235.;
      float detail=1.-smoothstep(.32,1.55,length(fwidth(fibre)));
      float weave=cos(fibre.x+fibre.y)*sin(fibre.y-fibre.x);
      diffuseColor.rgb*=1.+.19*detail*weave;`).replace(
      '#include <opaque_fragment>',`
      float grazing=1.-clamp(dot(normalize(vViewPosition),normal),0.,1.);
      float key=max(0.,dot(normal,vec3(.64,.62,.45)));
      outgoingLight+=vec3(.037,.069,.12)*grazing*grazing;
      outgoingLight+=vec3(.024,.027,.034)*key*key*(1.+.17*detail*weave);
      #include <opaque_fragment>`)
  }
  return mat
}

// Reflections follow the viewing angle over a single curved amber lens.
// A continuous horizon and metallic coating keep the shield legible in motion.
function visorMaterial(){
  return new T.ShaderMaterial({
    vertexShader:`
      varying vec3 vNormal,vEye;
      varying vec2 vUv;
      void main(){
        vec4 eye=modelViewMatrix*vec4(position,1.);
        vEye=eye.xyz;
        vNormal=normalMatrix*normal;
        vUv=uv;
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader:`
      varying vec3 vNormal,vEye;
      varying vec2 vUv;
      void main(){
        vec3 r=reflect(normalize(vEye),normalize(vNormal));
        float a=atan(r.x,r.z);
        float y=r.y+.13;
        float h=fract(sin(floor(a*13.))*113.382)*.162;
        vec3 copper=vec3(1.,.32,.049);
        vec3 sky=mix(vec3(1.,.85,.42),copper,smoothstep(.01,.21,y));
        sky=mix(sky,vec3(.17,.027,.038),smoothstep(.2,.71,y));
        vec3 street=mix(vec3(.62,.11,.036),vec3(.07,.012,.02),smoothstep(-.57,.05,y));
        vec3 glass=mix(street,sky,smoothstep(h-.012,h+.02,y));
        glass+=vec3(1.,.91,.71)*pow(max(0.,dot(r,normalize(vec3(.55,.19,1.)))),52.);
        float edge=max(abs(vUv.x-.5)*2.,abs(vUv.y-.5)*2.);
        glass=mix(glass,vec3(.95,.41,.06),smoothstep(.87,.991,edge)*.61);
        glass=mix(glass,vec3(.02,.94,.96),.53*smoothstep(.83,.99,abs(vUv.x-.5)*2.));
        gl_FragColor=vec4(glass,1.);
        #include <colorspace_fragment>
      }`
  })
}

function pattern(){
  const pos=[],indices=[],colors=[],tint=new T.Color(),material=fabric()
  function vertex(color,x,y,z){
    tint.setHex(color)
    pos.push(x,y,z)
    colors.push(tint.r,tint.g,tint.b)
  }
  // Horizontal sections run from the lower end up, sharing vertices around
  // each ring. Profiles may shift off axis to model the calf and thumb.
  function profile(color,rows,n=20,shape=null){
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
        vertex(color,x+Math.sin(a)*w*radius,y,z-Math.cos(a)*d*radius)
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
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    g.setIndex(indices)
    g.computeVertexNormals()
    parent.add(new T.Mesh(g,material))
    pos.length=indices.length=colors.length=0
  }
  return {profile,stroke,sew}
}

function mask(k,chest,head){
  const {profile,stroke,sew}=k
  profile(midnight,[[.587,.126,.113],[.669,.115,.116],[.739,.107,.113],[.867,.102,.108]])
  sew(chest)
  // Balaclava follows the jaw, brow and crown, with flatlock panel seams.
  profile(midnight,[[-.153,.051,.061,-.081],[-.137,.081,.088,-.064],[-.115,.095,.112,-.042],
    [-.075,.117,.135,-.021],[-.036,.134,.153,-.009],[.024,.142,.161,.001],
    [.078,.141,.157,.01],[.119,.131,.148,.015],[.151,.109,.124,.018],
    [.173,.078,.092,.019],[.187,.044,.051,.019],[.192,.009,.014,.019]],32)
  for(const s of sides){
    stroke(graphite,.0023,[[.075*s,-.128,-.098],[.092*s,-.073,-.111],[.126*s,-.028,-.064],
      [.14*s,.041,-.029],[.119*s,.107,-.061],[.081*s,.158,-.056],[.068*s,.177,.019],
      [.075*s,.15,.111],[.092*s,.091,.126],[.094*s,.026,.128],[.082*s,-.068,.091]],2)
    stroke(ink,.009,[[.132*s,.04,-.072],[.148*s,.05,-.016],[.14*s,.059,.057],[.094*s,.066,.135]],3)
    stroke(crimson,.004,[[.146*s,.041,-.071],[.151*s,.052,-.015],[.147*s,.055,.024]],3)
    stroke(graphite,.003,[[.048*s,-.132,-.135],[.082*s,-.091,-.115],[.108*s,-.05,-.093]],3)
    for(let j=0;j<3;j++)stroke(ink,.0032,[[s*(.034+j*.012),-.057,-.153+j*.004],
      [s*(.042+j*.012),-.079,-.149+j*.005],[s*(.038+j*.011),-.093,-.146+j*.005]])
  }
  const mesh=new T.PlaneGeometry(1,1,44,10)
  const points=mesh.attributes.position,uv=mesh.attributes.uv
  const top=[],bottom=[]
  for(let i=0;i<points.count;i++){
    const u=uv.getX(i)*2-1,v=uv.getY(i)
    const a=-u*1.259
    const width=1-.063*(v*2-1)**2
    const x=.156*Math.sin(a)*width
    const y=.019+.102*(v-.5)+.025*u*u+.012*(1-v)*Math.exp(-u*u*40)
    const z=-.189*Math.cos(a)*width-.002
    points.setXYZ(i,x,y,z)
    if(v===1)top.push([x,y,z])
    if(v===0)bottom.push([x,y,z])
  }
  mesh.computeVertexNormals()
  stroke(ink,.009,top)
  stroke(ink,.007,bottom)
  for(const i of [0,44])stroke(ink,.008,[top[i],bottom[i]])
  sew(head)
  head.add(new T.Mesh(mesh,visorMaterial()))
}

function sleeve(k,upper,elbow,s){
  const {profile,stroke,sew}=k
  // The deltoid rounds into the bicep. Forearm widens near the elbow.
  profile(midnight,[[-.423,.054,.062],[-.393,.068,.074],[-.359,.073,.084,.005],
    [-.32,.076,.084,.011],[-.265,.089,.105,.003],[-.216,.096,.11,-.002],
    [-.174,.095,.101,.002],[-.144,.094,.103,.006],[-.089,.108,.12,.004],
    [-.036,.118,.129],[.014,.115,.123],[.054,.09,.096],[.082,.052,.057],[.092,.017,.021]],24,
    (a,y)=>1+.037*Math.cos(3*a+y*7))
  stroke(graphite,.004,[[.037*s,.071,-.052],[.085*s,.006,-.089],[.084*s,-.081,-.079],
    [.071*s,-.143,-.071],[.05*s,-.229,-.092],[.027*s,-.303,-.08],[0,-.354,-.077]],2)
  stroke(crimson,.005,[[s*.044,-.159,-.093],[s*.081,-.149,-.053],[s*.097,-.135,.004],
    [s*.096,-.12,.043],[s*.087,-.102,.072]],2)
  stroke(graphite,.003,[[s*.046,-.17,-.088],[s*.084,-.16,-.053],[s*.097,-.144,.005],
    [s*.093,-.129,.045],[s*.082,-.11,.075]],2)
  sew(upper)
  profile(midnight,[[-.321,.054,.057],[-.278,.059,.062],[-.223,.066,.067,-.006],
    [-.167,.084,.084,-.007],[-.127,.091,.094,-.004],[-.085,.093,.1,.002],
    [-.048,.087,.092,.007],[-.007,.073,.079],[.031,.064,.068]],20,
    (a,y)=>1+.043*Math.sin(3*a-y*8))
  stroke(graphite,.003,[[s*.082,-.032,.028],[s*.094,-.095,.011],[s*.074,-.194,-.021],[s*.052,-.244,-.045]],2)
  profile(ink,[[-.335,.064,.067],[-.31,.071,.071],[-.269,.068,.071],[-.255,.071,.072]])
  profile(crimson,[[-.285,.071,.073],[-.267,.071,.074]])
  profile(ruby,[[-.299,.073,.073],[-.293,.073,.074]])
  profile(leather,[[-.443,.053,.065,-.009],[-.418,.066,.079,-.002],[-.369,.059,.073],
    [-.334,.048,.062],[-.31,.045,.057]],16)
  for(let j=0;j<4;j++){
    const z=-.061+j*.036
    const end=-.468+(j===3?.022:j===2?.008:0)
    profile(ink,[[end,.016,.013,z,-s*.016],[end+.009,.037,.017,z,-s*.016],
      [end+.028,.049,.018,z,-s*.005],[-.413,.043,.02,z,s*.014],[-.393,.031,.018,z,s*.022]],10)
    const x=.065-Math.abs(j-1.5)*.009
    stroke(graphite,.006,[[s*(x-.006),-.389,z],[s*x,-.404,z],[s*(x-.008),-.418,z]])
    stroke(ink,.005,[[s*.043,-.401,z],[s*.036,-.44,z],[s*.011,end,z]])
  }
  profile(leather,[[-.433,.014,.015,-.063,-s*.041],[-.397,.023,.029,-.075,-s*.052],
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
  stroke(ink,.005,[[s*.104,-.153,-.09],[s*.124,-.192,-.013],[s*.118,-.212,.035]],2)
  stroke(crimson,.006,[[s*.122,-.181,-.049],[s*.125,-.189,-.026]])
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
