// The courier's rigid panels share a single draw call per moving joint.
import * as T from '../assets/vendor/three.module.min.js'
import {baseLayer} from './underlay.js'
import {wearVest} from './vest.js'

const skins = [
  [0x882eff,0x10ffec,0xff6308], [0xff293f,0xffd563,0x21eeff],
  [0x10a28f,0xd3ff19,0xff3677], [0xff7421,0xfef7ef,0xe60cff],
  [0x1769ff,0x33efff,0xb9fa32], [0xff2b96,0xffeecc,0x37faff],
  [0xdcff20,0x00ffe6,0xff35b1]
]
const ink=0x100d22, coal=0x292348, denim=0x353052, steel=0x787893, silver=0xe0def0
const sides=[-1,1]

function joint(parent,x=0,y=0,z=0){
  const obj=new T.Group()
  obj.position.set(x,y,z)
  parent.add(obj)
  return obj
}

// Screen-relative ink shadows and a narrow rim keep a legible silhouette against
// bright windows and night skies. Luminous insets bypass the shadow bands.
function jacketMaterial(){
  return new T.ShaderMaterial({
    side:T.DoubleSide, fog:true, uniforms:T.UniformsUtils.clone(T.UniformsLib.fog),
    vertexShader:`
      attribute vec4 dye;
      varying vec4 paint;
      varying vec3 n;
      #include <fog_pars_vertex>
      void main(){
        vec4 mvPosition=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*mvPosition;
        paint=dye;
        n=normalMatrix*normal;
        #include <fog_vertex>
      }`,
    fragmentShader:`
      varying vec4 paint;
      varying vec3 n;
      #include <fog_pars_fragment>
      void main(){
        vec3 face=normalize(n)*(gl_FrontFacing?1.:-1.);
        float key=dot(face,vec3(.58,.75,.32));
        float tone=.34+.32*step(-.15,key)+.4*step(.42,key);
        vec3 rgb=paint.rgb*tone+vec3(.005,.002,.018)*max(0.,key);
        vec3 edge=mix(vec3(.03,.34,.95),vec3(1.,.35,.04),step(0.,face.x));
        rgb+=edge*.73*(1.-smoothstep(.055,.30,abs(face.z)));
        rgb+=vec3(.14,.09,.22)*step(.79,key)*step(.48,face.y);
        gl_FragColor=vec4(mix(rgb,paint.rgb,paint.a),1.);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`
  })
}

function tailor(material,light,hero){
  const vertices=[],dyes=[],tint=new T.Color()
  function face(color,a,b,c,d){
    tint.setHex(color)
    const neon=color===light||color===0xffffff
    vertices.push(...a,...b,...c)
    if(d)vertices.push(...a,...c,...d)
    for(let i=0;i<(d?6:3);i++)dyes.push(tint.r,tint.g,tint.b,+neon)
  }
  // A profile describes cross-sections from the sole/hem up. Each ring can
  // carry its own fabric color, translation and depth.
  function cut(color,profile,n=hero?12:7){
    let last
    for(const [y,w,d=w,z=0,x=0,cloth=color] of profile){
      const row=[]
      for(let i=0;i<n;i++){
        const a=i*2*Math.PI/n
        row.push([x+w*Math.sin(a),y,z-d*Math.cos(a)])
      }
      if(last)for(let i=0;i<n;i++){
        const j=(i+1)%n
        face(cloth,last[i],row[i],row[j],last[j])
      }
      if(!last)for(let i=2;i<n;i++)face(color,row[0],row[i-1],row[i])
      last=row
    }
    for(let i=2;i<n;i++)face(color,last[0],last[i],last[i-1])
  }
  function patch(color,x,y,z,w,h,d,angle=0){
    const c=Math.cos(angle),s=Math.sin(angle)
    const pt=(i,j,k)=>[x+c*w*i-s*h*j,y+c*h*j+s*w*i,z+d*k]
    for(const v of sides){
      face(color,pt(-1,-1,v),pt(1,-1,v),pt(1,1,v),pt(-1,1,v))
      face(color,pt(v,-1,-1),pt(v,1,-1),pt(v,1,1),pt(v,-1,1))
      face(color,pt(-1,v,-1),pt(-1,v,1),pt(1,v,1),pt(1,v,-1))
    }
  }
  function sew(parent){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
    g.setAttribute('dye',new T.Float32BufferAttribute(dyes,4))
    g.computeVertexNormals()
    parent.add(new T.Mesh(g,material))
    vertices.length=dyes.length=0
  }
  return {face,cut,patch,sew}
}

function courier({hips,chest,head,arms,legs,hands,feet},index,suit){
  const hero=index===0,pearl=hero&&suit===1
  const [coat,light,scarf]=pearl?[0xf9efe0,0xff3459,0xb70c43]:skins[index%skins.length]
  const seam=pearl?0xbab6cc:hero?0x51209f:coat
  const shine=pearl?0xffb49d:0xffac24
  const {face,cut,patch,sew}=tailor(jacketMaterial(),light,hero)
  cut(coal,[[-.16,.17,.115],[-.095,.264,.167],[.045,.245,.145],[.11,.218,.144,0,0,ink]])
  patch(steel,0,.05,-.154,.056,.036,.012)
  patch(ink,0,.05,-.17,.038,.02,.009)
  sew(hips)

  // Windbreaker, harness webbing, metallic buckles and a raised battery pack.
  cut(coat,[[.02,.25,.17],[.092,.262,.17,0,0,ink],[.13,.30,.189],[.245,.258,.161,0,0,seam],
    [.433,.323,.207],[.496,.343,.191],[.588,.305,.164],[.66,.172,.142]])
  cut(ink,[[.025,.063,.018,-.17],[.2,.106,.025,-.158],[.43,.144,.035,-.188],[.62,.158,.032,-.16]])
  patch(ink,0,.359,.193,.174,.209,.044)
  patch(coal,0,.365,.24,.141,.173,.011)
  for(const s of sides){
    patch(ink,.198*s,.42,-.143,.033,.21,.032,-s*.31)
    patch(ink,.204*s,.425,.135,.034,.205,.038,-s*.38)
    if(hero){
      patch(silver,.194*s,.412,-.184,.046,.042,.006,-s*.31)
      patch(coal,.194*s,.412,-.194,.029,.025,.006,-s*.31)
      patch(ink,.192*s,.192,-.137,.068,.012,.025,s*.69)
      patch(light,s*.213,.211,-.161,.022,.009,.003,s*.69)
      patch(steel,s*.102,.33,-.192,.006,.11,.012,-s*.285)
      patch(light,s*.197,.431,.187,.034,.018,.012,-s*.38)
    }
    // Forked lightning crest, front and back.
    for(const dir of sides){
      const z=dir>0?.254:-.227
      face(light,[0,.36,z],[s*.096,.452,z],[s*.066,.37,z],[0,.303,z])
      face(light,[0,.348,z],[s*.026,.335,z],[0,.225,z])
    }
  }
  cut(scarf,[[.543,.161,.202,-.035],[.619,.266,.23],[.68,.247,.233],
    [.722,.264,.238,0,0,hero?shine:scarf],[.784,.204,.205]])
  if(hero){
    face(scarf,[-.26,.695,-.147],[.207,.619,-.19],[.023,.497,-.234],[-.161,.585,-.228])
    face(shine,[-.26,.695,-.147],[.221,.641,-.187],[.129,.59,-.22])
  }
  sew(chest)

  // Faceted helmet with a wraparound luminous visor and swept radio fins.
  cut(ink,[[-.205,.094,.131,-.05],[-.135,.188,.209,-.021],[-.065,.213,.232],
    [.089,.223,.234],[.166,.195,.204,.008,0,coal],[.226,.113,.14,.018,0,denim],[.245,.051,.07,.02,0,coal]])
  for(const s of sides){
    const v=(x,y,z)=>[x*s,y,z]
    face(light,v(0,.029,-.249),v(.114,.042,-.212),v(.114,-.027,-.212),v(0,-.047,-.25))
    face(light,v(.114,.042,-.212),v(.204,.072,-.11),v(.204,.007,-.111),v(.114,-.027,-.212))
    face(light,v(0,-.028,-.25),v(.033,-.025,-.246),v(.013,-.169,-.222),v(0,-.177,-.22))
    patch(ink,.205*s,.011,0,.031,.086,.093)
    patch(light,.238*s,.016,0,.008,.051,.055)
    patch(light,.124*s,.018,.195,.049,.012,.029,s*.28)
    face(light,v(.189,.119,-.05),v(.255,.19,-.027),v(.272,.37,.102),v(.198,.224,-.023))
    if(!hero)continue
    patch(coal,.249*s,.016,0,.005,.032,.035)
    patch(steel,.193*s,.115,0,.033,.025,.054,-s*.48)
    face(0xffffff,v(.197,.225,-.025),v(.272,.37,.102),v(.215,.234,-.026))
    face(denim,v(.184,.109,0),v(.225,.085,.063),v(.272,.37,.102),v(.255,.19,-.027))
    face(denim,v(.028,.034,-.249),v(.169,.095,-.168),v(.141,.155,-.166),v(.021,.085,-.242))
    face(coal,v(.017,.085,-.242),v(.144,.157,-.166),v(.081,.229,-.092),v(0,.194,-.173))
    face(denim,v(.046,-.058,-.243),v(.19,-.018,-.144),v(.136,-.091,-.19),v(.043,-.154,-.223))
    face(steel,v(.048,-.06,-.244),v(.186,-.023,-.152),v(.11,-.062,-.224))
    face(0xffffff,v(.078,.034,-.23),v(.098,.039,-.224),v(.08,-.033,-.231),v(.072,-.034,-.233))
    face(coal,v(.052,.185,.179),v(.169,.14,.146),v(.122,.056,.211),v(.031,.08,.237))
  }
  sew(head)

  for(const s of sides){
    const upper=joint(chest,s*.326,.492,0),elbow=joint(upper,0,-.376,0)
    cut(coat,[[-.399,.096,.102],[-.334,.131,.134],[-.277,.117,.119,0,0,seam],
      [-.191,.144,.145],[-.161,.145,.148,0,0,light],[-.131,.147,.147],
      [-.114,.147,.15,0,0,light],[0,.137,.142],[.078,.095,.105],[.098,.043,.051]])
    if(hero){
      patch(seam,s*.09,-.058,-.09,.045,.042,.026,-s*.3)
      patch(ink,s*.09,-.048,-.119,.042,.009,.007,-s*.3)
      patch(silver,s*.117,-.059,-.129,.007,.018,.005)
    }
    sew(upper)
    cut(ink,[[-.302,.079,.073],[-.24,.09,.088],[-.207,.089,.085,0,0,light],
      [-.127,.094,.085],[-.088,.115,.11,0,0,seam],[-.051,.133,.131,0,0,coat],
      [.005,.105,.111,0,0,coat],[.073,.062,.066,0,0,seam]])
    cut(coal,[[-.495,.052,.047],[-.456,.082,.08],[-.367,.074,.081],[-.307,.062,.057,0,0,ink]])
    if(hero){
      patch(ink,s*.069,-.15,-.039,.05,.063,.043)
      patch(light,s*.072,-.139,-.084,.029,.01,.004)
      patch(ink,-s*.05,-.394,-.06,.036,.052,.043,s*.3)
      for(let j=0;j<4;j++)patch(ink,.052*s,-.39-j*.024,-.001,.034,.01,.055)
    }
    sew(elbow)
    hands.push(joint(elbow,0,-.411,-.035))
    arms.push({upper,elbow,s})

    const thigh=joint(hips,.143*s,-.065,0),shin=joint(thigh,0,-.52,0)
    cut(coal,[[-.574,.075,.076],[-.495,.112,.122],[-.416,.103,.112],
      [-.353,.137,.134],[-.26,.137,.143,0,0,ink],[-.16,.156,.155],[-.039,.136,.156],[.044,.108,.119]])
    patch(denim,.104*s,-.228,-.052,.067,.102,.095)
    patch(ink,.108*s,-.179,-.055,.068,.04,.103)
    patch(light,.109*s,-.179,-.16,.043,.01,.004)
    if(hero){
      patch(ink,-.01*s,-.476,-.107,.073,.068,.03)
      patch(ink,-.016*s,-.357,-.098,.105,.022,.022,-.33*s)
      patch(steel,-.037*s,-.348,-.123,.023,.026,.004,-.33*s)
      patch(ink,-.037*s,-.348,-.13,.015,.016,.003,-.33*s)
      patch(denim,-.012*s,-.464,-.137,.06,.047,.009)
      patch(steel,.026*s,-.487,-.146,.008,.008,.004)
    }
    sew(thigh)
    cut(ink,[[-.47,.081,.078],[-.353,.089,.085],[-.288,.079,.074,0,0,coal],
      [-.177,.117,.113,.012,0,coal],[-.103,.101,.107],[-.034,.117,.129,0,0,coal],[.043,.083,.085]])
    if(hero)patch(seam,.08*s,-.179,-.043,.014,.077,.027,-.19*s)
    // Independently rotated shoes stay flush against the rooftop.
    sew(shin)
    const boot=joint(shin,0,-.473,0)
    cut(light,[[-.15,.101,.185,-.064],[-.134,.111,.192,-.065,0,light],
      [-.1,.114,.19,-.064,0,light],[-.056,.109,.181,-.056,0,coal],
      [.011,.099,.103,0,0,coat],[.066,.098,.1,0,0,ink],[.112,.101,.105,0,0,coat]])
    if(hero){
      patch(light,.097*s,-.046,-.027,.012,.012,.069,.31*s)
      patch(light,0,.007,.102,.047,.022,.007)
      patch(ink,0,-.015,.11,.027,.009,.007)
      for(let j=0;j<3;j++)patch(silver,0,.016-j*.029,-.11-j*.035,.063,.008,.017,.07*s)
      for(let j=0;j<5;j++)patch(ink,0,-.152,.052-j*.059,.073,.004,.016)
    }
    sew(boot)
    feet.push(joint(boot,0,-.136,-.046))
    legs.push({thigh,shin,boot,s})
  }

  return {scarf,shine}
}

export function makeRider(index=0,suit=0){
  const hero=index===0,climber=hero&&suit===2
  const root=new T.Group(),hips=joint(root),chest=joint(hips,0,.055,0),head=joint(chest,0,.89,0)
  const arms=[],legs=[],hands=[],feet=[]

  const rig={hips,chest,head,arms,legs,hands,feet}
  const {scarf,shine}=climber?{}:courier(rig,index,suit)
  if(climber){
    baseLayer(rig,joint)
    wearVest(chest)
  }

  // Folded scarf tails sit behind the collar. Rotate their root with the jacket
  // while wind and inertia carry their ends sideways or back along the course.
  const rows=hero?22:9
  const tails=climber?[]:sides.map(s=>{
    const geo=new T.PlaneGeometry(1,1,3,rows)
    geo.attributes.position.setUsage(T.DynamicDrawUsage)
    const colors=[]
    for(let i=0;i<=rows;i++){
      const c=new T.Color(i===rows-2?shine:scarf)
      for(const factor of [.28,.38,1,.90])colors.push(c.r*factor,c.g*factor,c.b*factor)
    }
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    const cloth=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}))
    cloth.frustumCulled=false
    root.add(cloth)
    return {s,pos:geo.attributes.position}
  })
  const attach=new T.Vector3()
  function stream(t,turn,dive,standing){
    if(!tails.length)return
    attach.set(0,.674,.173).applyEuler(chest.rotation).add(chest.position).applyEuler(hips.rotation)
    for(const {s,pos} of tails){
      for(let i=0;i<=rows;i++){
        const u=i/rows, f=(s>0 ? 1.32 : .88)*u, w=(.088-.04*u)*(i===rows ? .05 : 1)
        const wind=Math.sin(t*(standing?3:7)-6*u+s*.42)
        const x=attach.x+f*(standing ? -.84 : .26*s-turn*.45+.12*Math.sin(t*8-5*u))
        const y=attach.y+f*(standing ? .14*s-.092+.101*wind : .09+.29*dive+.10*wind)
        const z=attach.z+f*(standing ? .32+.14*wind : 1)
        // Two faces meet at a crisp fold that moves with the fabric.
        for(let k=0;k<4;k++){
          const atFold=(k===1 || k===2)
          const q=w*(atFold ? -.29+.18*wind : k===0 ? -1 : 1)
          const ridge=atFold ? .54*w : 0
          pos.setXYZ(4*i+k, x+(standing ? q*.26 : q),
            y+(standing ? q : q*.53+ridge), z+q*wind-ridge)
        }
      }
      pos.needsUpdate=true
    }
  }
  function idle(t=0,glance=0){
    const breath=Math.sin(t*2.17)
    hips.rotation.set(0,0,0)
    chest.rotation.set(-.035+.018*breath,-.132+.019*breath,.043)
    head.rotation.set(-.058+.029*Math.cos(1.8*t),.21+.095*Math.sin(.91*t),-.063)
    if(climber)head.rotation.y-=1.27*glance
    for(const {upper,elbow,s} of arms){
      upper.rotation.set(-.18+s*.105,0,s*(.206+.015*breath+s*.042)-.043)
      elbow.rotation.set(.37-.13*s+.028*breath,0,-s*.094)
    }
    for(const {thigh,shin,boot,s} of legs){
      const angle=s<0?-.22:.14
      thigh.rotation.set(s<0 ? .20 : -.046,-s*.198,angle,'YXZ')
      shin.rotation.set(s<0?-.177:-.106,0,-angle*.27)
      boot.quaternion.copy(thigh.quaternion).multiply(shin.quaternion).invert()
      boot.rotateY(-s*.276)
      // Ground both soles even with asymmetric bend and turnout.
      attach.set(0,-.473,0).applyQuaternion(shin.quaternion)
      attach.y-=.52
      attach.applyQuaternion(thigh.quaternion)
      thigh.position.y=(hero ? -1.044 : -1.05)-attach.y
    }
    stream(t,0,0,true)
  }
  function pose({time:t=0,grip=0,dive=0,turn=0,roll=0}){
    const wave=Math.sin(t*4+index*3.1)
    const pitch=grip ? .19-dive*.35 : -.55-.72*dive
    hips.rotation.set(pitch+roll,-.17*turn,-turn*.46+.08*wave)
    chest.rotation.set(-.11,-grip*.28,grip*.17)
    head.rotation.set(-.44*pitch+.13,-turn*.18,0)
    for(const {upper,elbow,s} of arms){
      const hook=grip===s
      const spread=hook ? 2.72 : grip ? .86 : 1.48+.15*wave*s
      upper.rotation.set(hook ? .39 : -.27+.28*wave*s,0,s*spread)
      elbow.rotation.set(hook ? .15 : .63+.14*wave,0,s*.08)
    }
    for(const {thigh,shin,boot,s} of legs){
      const tuck=grip?grip===s:s===1
      thigh.position.y=-.065
      thigh.rotation.set((tuck?1.12:.21)+.3*wave*s,0,s*(tuck ? .43 : .24),'XYZ')
      shin.rotation.set(-(tuck?1.4:.59)-wave*s*.28,0,0)
      boot.rotation.set(-.29+.18*s*wave,-.15*s,0)
    }
    stream(t,turn,dive,false)
  }
  pose({})
  return {root,pose,idle,hands,feet}
}
