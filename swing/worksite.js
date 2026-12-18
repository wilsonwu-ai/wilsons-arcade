// A small stage with three lift positions. Geometry is built once per job.
// The game supplies a continuous 0…3 progress value and owns the timing.
import * as T from '../assets/vendor/three.module.min.js'
import {makeRider} from './rider.js'

const navy=0x172340, iron=0x334363, slate=0x536580, silver=0x9ebad2, white=0xf4f7fb
const orange=0xff6018, gold=0xffbc18, cyan=0x34f8ee, blue=0x207ddd, rubber=0x131a2d
const sides=[-1,1], pi=Math.PI
function group(parent,x=0,y=0,z=0){
  const g=new T.Group()
  g.position.set(x,y,z)
  parent.add(g)
  return g
}

// Bake boxes, cylinders and other solids into one solid and one luminous
// draw per moving assembly. The fleet of tiny fasteners costs no extra draws.
function kit(){
  const cube=new T.BoxGeometry(), round=new T.CylinderGeometry(.5,.5,1,16)
  const taper=new T.CylinderGeometry(.125,.5,1,10), ball=new T.SphereGeometry(.5,10,7)
  const rim=new T.TorusGeometry(.5,.012,5,36)
  const lit=new T.MeshLambertMaterial({vertexColors:true}), flat=new T.MeshBasicMaterial({vertexColors:true})
  const batches=new Map(), tx=new T.Object3D(), v=new T.Vector3(), tint=new T.Color()
  function add(parent,shape,color,x,y,z,w,h,d,rx=0,ry=0,rz=0,bright=false){
    if(!batches.has(parent))batches.set(parent,[[],[]])
    const batch=batches.get(parent)[+bright]
    tx.position.set(x,y,z)
    tx.rotation.set(rx,ry,rz)
    tx.scale.set(w,h,d)
    tx.updateMatrix()
    tint.setHex(color)
    const src=shape.attributes.position
    for(const idx of shape.index.array){
      v.fromBufferAttribute(src,idx).applyMatrix4(tx.matrix)
      batch.push(v.x,v.y,v.z,tint.r,tint.g,tint.b)
    }
  }
  function box(g,c,x,y,z,w,h,d,rz=0,shine=false){
    add(g,cube,c,x,y,z,w,h,d,0,0,rz,shine)
  }
  function disc(g,c,x,y,z,r,len,front=false,shine=false){
    add(g,round,c,x,y,z,r*2,len,r*2,front?pi/2:0,0,0,shine)
  }
  function oval(g,c,x,y,z,w,h,d){
    add(g,ball,c,x,y,z,w,h,d)
  }
  function shade(g,x,z,w,d,y=.011){
    add(g,round,iron,x,y,z,w,.006,d)
  }
  function label(g,words,x,y,z,w,h,bg,fg,yaw=0){
    const el=document.createElement('canvas')
    el.width=512;el.height=Math.ceil(512*h/w)
    const ctx=el.getContext('2d')
    ctx.fillStyle=bg;ctx.fillRect(0,0,el.width,el.height)
    ctx.fillStyle=fg;ctx.textAlign='center';ctx.textBaseline='middle'
    ctx.font='900 '+Math.floor(el.height*.74)+'px Arial, sans-serif'
    ctx.fillText(words,256,el.height*.52,464)
    const map=new T.CanvasTexture(el)
    map.colorSpace=T.SRGBColorSpace
    const board=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}))
    board.position.set(x,y,z);board.rotation.y=yaw;g.add(board)
  }
  function build(){
    for(const [g,sets] of batches)sets.forEach((data,i)=>{
      if(!data.length)return
      const geom=new T.BufferGeometry()
      const buf=new T.InterleavedBuffer(new Float32Array(data),6)
      geom.setAttribute('position',new T.InterleavedBufferAttribute(buf,3,0))
      geom.setAttribute('color',new T.InterleavedBufferAttribute(buf,3,3))
      geom.computeVertexNormals()
      const mesh=new T.Mesh(geom,i?flat:lit)
      mesh.receiveShadow=mesh.castShadow=!i
      g.add(mesh)
    })
    batches.clear()
    for(const primitive of [cube,round,taper,ball,rim])primitive.dispose()
  }
  return {box,disc,oval,shade,label,build,add,taper,rim}
}

function rooftop(root,k,kind){
  const {box,disc,label}=k
  box(root,iron,0,-.32,0,9.2,.6,5.2)
  for(let i=-4;i<=4;i++)for(let j=-2;j<=2;j++)
    box(root,(i+j)%3?0x798ba1:0x8294ac,i,-.036,j,.987,.072,.987)
  for(const z of [-2.53,2.53]){
    box(root,navy,0,-.035,z,9.2,.19,.15)
    box(root,gold,0,.067,z,9.2,.026,.134)
    box(root,silver,0,-.37,z,9.2,.055,.16)
    for(let i=-9;i<=9;i++)box(root,slate,i*.48,-10.4,z,.082,20,.12)
  }
  // Portrait lenses see several more floors below the rooftop.
  box(root,0x253c56,0,-13.4,0,9.15,26,4.96)
  for(let i=1;i<7;i++){
    box(root,slate,0,-.4-i*2.43,0,9.33,.16,5.134)
    box(root,iron,0,-.53-i*2.43,0,9.288,.086,5.07)
  }
  for(let i=-4;i<=4;i++){
    disc(root,gold,i,.37,-2.38,.032,.75)
    box(root,navy,i,.76,-2.38,.068,.08,.071)
    for(const s of sides)box(root,iron,4.54*s,-1.86,i*.56,.12,3.1,.07)
  }
  for(const y of [.38,.74])box(root,gold,0,y,-2.38,8.05,.04,.04)
  for(const s of sides){
    box(root,navy,s*4.52,-.03,0,.16,.19,5)
    box(root,gold,s*4.52,.071,0,.13,.026,5)
    box(root,white,3.96*s,.011,0,.05,.01,4.2)
    for(let i=0;i<10;i++)box(root,gold,s*(2.18+i*.19),.013,2.08,.114,.014,.19)
    box(root,navy,s*3.45,.182,-1.56,.85,.364,.46)
    box(root,orange,s*3.45,.349,-1.56,.88,.112,.49)
    box(root,iron,s*3.45,.436,-1.56,.23,.068,.14)
    for(const v of sides)box(root,silver,s*3.45+v*.26,.267,-1.318,.056,.134,.03)
  }
  const trade={hvac:'SHEET METAL',roof:'ROOFING',steel:'IRONWORKERS'}[kind]
  label(root,trade,0,-.23,2.612,1.386,.196,'#15223a','#ffd055')
}

// Spotters have jointed arms and independently animated hard hats.
function worker(root,k,x,z,side,uniform){
  const {box,disc,oval,shade}=k
  const body=group(root,x,0,z)
  body.rotation.y=side*.37
  shade(body,-.085,.04,.79,.455,.028)
  const skin=uniform?0xb36242:0xe49a67
  const vest=uniform?0xceff32:orange
  const shirt=uniform?blue:iron
  for(const s of sides){
    box(body,navy,s*.107,.253,0,.159,.469,.191,.067*s)
    box(body,rubber,s*.124,.072,.042,.18,.127,.29)
    box(body,slate,s*.124,.024,.043,.19,.04,.299)
    box(body,silver,s*.116,.19,0,.174,.051,.203,.067*s)
  }
  box(body,shirt,0,.625,0,.365,.425,.243)
  box(body,vest,0,.646,.009,.389,.36,.258)
  box(body,navy,0,.48,0,.397,.089,.28)
  box(body,silver,0,.556,.015,.4,.052,.264)
  box(body,shirt,0,.696,.145,.069,.25,.022)
  for(const s of sides){
    box(body,white,s*.115,.681,.145,.047,.283,.018,s*.071)
    box(body,s===side?gold:iron,s*.178,.442,.083,.104,.128,.14)
    box(body,iron,s*.178,.462,.158,.083,.032,.016)
    box(body,slate,s*.125,.079,.176,.146,.043,.037)
  }
  const head=group(body,0,.827,0)
  oval(head,skin,0,.129,.024,.332,.342,.302)
  oval(head,navy,0,.139,.133,.325,.115,.106)
  box(head,0x83d9ff,.033,.157,.179,.111,.025,.017,-.05)
  box(head,iron,.006,.062,.166,.071,.015,.008,-.093)
  disc(head,uniform?white:gold,0,.243,.035,.212,.042)
  oval(head,uniform?white:gold,0,.25,0,.38,.294,.365)
  box(head,uniform?silver:0xf59817,0,.335,.003,.061,.135,.286)
  for(const s of sides)box(head,gold,s*.16,.138,-.017,.056,.133,.117)
  const arms=[]
  for(const s of sides){
    const arm=group(body,s*.217,.783,0)
    oval(arm,shirt,0,-.095,0,.156,.30,.153)
    box(arm,vest,0,-.183,0,.135,.044,.14)
    box(arm,shirt,0,-.271,.028,.117,.174,.124)
    oval(arm,gold,0,-.393,.049,.146,.164,.173)
    oval(arm,gold,-s*.046,-.359,.109,.081,.101,.079)
    arms.push({s,arm})
  }
  return (t,done)=>{
    head.rotation.set(-.085+Math.sin(t*3.5)*.066,.2*side+Math.sin(t*.93)*.17,0)
    for(const {s,arm} of arms){
      const signal=side===s
      arm.rotation.z=s*(done?2.45+.42*Math.sin(t*9+s):signal?1.46+.39*Math.sin(t*3):.36)
      arm.rotation.x=signal?-.39:-.07
    }
  }
}

function cooling(root,k,drop){
  const {box,disc,add,rim,shade,label}=k
  const unit=group(root,-1.7,0,-.18)
  shade(unit,-.09,.04,2.89,1.94,.022)
  box(unit,navy,0,.141,0,2.09,.273,1.57)
  box(unit,0xc2d5e3,0,1,0,2.03,1.586,1.5)
  box(unit,slate,0,1.805,0,2.13,.105,1.587)
  box(unit,navy,0,1.87,0,1.71,.048,1.17)
  for(let i=-5;i<=5;i++)box(unit,silver,.145*i,1.909,0,.048,.04,1.16)
  disc(unit,slate,-.169,1,.76,.729,.13,true)
  disc(unit,navy,-.169,1,.839,.673,.065,true)
  const blades=group(unit,-.169,1,.914)
  for(let i=0;i<7;i++){
    const a=i*pi*2/7
    box(blades,0x78a9db,.39*Math.cos(a),.39*Math.sin(a),0,.442,.159,.047,a+.28)
  }
  disc(unit,silver,-.169,1,.98,.158,.091,true)
  disc(unit,blue,-.169,1,1.03,.096,.035,true)
  for(const s of [.56,.899,1.24])add(unit,rim,iron,-.169,1,1.009,s,s,s)
  for(let i=0;i<3;i++)box(unit,iron,-.169,1,1.011,1.339,.021,.024,i*pi/3)
  box(unit,iron,.769,1,.775,.315,1.22,.095)
  for(let i=0;i<8;i++)box(unit,slate,.769,.58+i*.074,.833,.248,.028,.021)
  box(unit,blue,.769,1.477,.846,.25,.089,.026)
  const inlet=group(root,2.82,0,-.18)
  shade(inlet,-.055,.026,1.98,1.52,.022)
  box(inlet,navy,0,.109,0,1.41,.196,1.33)
  box(inlet,silver,0,.916,0,1.25,1.479,1.17)
  box(inlet,navy,0,.83,.578,1.075,1.096,.067)
  for(let i=0;i<8;i++)box(inlet,slate,0,.365+i*.129,.64,1.028,.048,.085)
  box(inlet,iron,0,1.666,0,1.366,.109,1.277)
  label(inlet,'AIR',0,1.506,.604,.629,.171,'#174b9d','#fff')
  for(let i=0;i<3;i++){
    const x=-.19+i*.958
    box(root,slate,x,.053,-.18,.695,.106,.909)
    for(const side of sides)box(root,iron,x,.325,-.18+.317*side,.221,.555,.075)
    const duct=drop(x,.583,-.18,.928,1.29)
    box(duct,0xa6cde2,0,.444,0,.957,.866,.884)
    box(duct,0x80abc4,0,.44,.446,.858,.75,.031)
    for(const s of sides){
      box(duct,slate,.412*s,.444,0,.077,.92,.936)
      box(duct,white,.441*s,.444,0,.021,.941,.948)
      box(duct,blue,0,.449+s*.101,.476,.337,.106,.024,-s*.664)
      for(const v of sides)disc(duct,iron,.411*s,.444+v*.311,.48,.025,.024,true)
    }
    box(duct,blue,0,.883,0,.584,.018,.122)
  }
  for(const s of sides)for(const v of sides){
    disc(unit,iron,.927*s,.996+.695*v,.775,.027,.058,true)
    disc(inlet,slate,.559*s,.902+.666*v,.589,.025,.06,true)
  }
  const active=group(unit,.766,1.286,.853)
  box(active,cyan,0,0,0,.238,.091,.038,0,true)
  for(let i=0;i<3;i++)box(active,cyan,i*.088-.088,-.14,0,.05,.068,.025,0,true)
  return (t,p,elapsed)=>{
    blades.rotation.z=elapsed*8.5
    active.visible=p===3
  }
}

function ironwork(root,k,drop){
  const {box,disc,shade}=k
  const oxide=0xb44029
  const beam=(g,y,z,w,c)=>{
    box(g,c,0,y,z,w,.291,.075)
    for(const s of sides)box(g,orange,0,y+s*.156,z,w,.055,.283)
  }
  for(let i=0;i<=3;i++){
    const x=(i-1.5)*1.95
    const posts=group(root,x,0,-.12)
    for(const z of [0,-1.57]){
      shade(posts,-.13,z,.784,.595,.024)
      box(posts,iron,0,.087,z,.457,.172,.481)
      box(posts,oxide,0,1.142,z,.113,2.112,.256)
      for(const s of sides)box(posts,0xec5024,0,1.12,z+s*.127,.263,2.2,.057)
      box(posts,slate,0,2.216,z,.32,.103,.315)
      for(let j=0;j<3;j++)disc(posts,navy,0,1.882+j*.087,z+.158,.024,.033,true)
    }
    box(posts,oxide,0,2.042,-.794,.163,.241,1.419)
    if(i===3)break
    const span=group(posts,.975,0,-1.571)
    beam(span,1.961,0,1.741,oxide)
    for(const s of sides)box(span,slate,0,1.011,.03,2.423,.065,.067,s*.739)
    const part=drop(x+.975,1.798,-.12,.374,.878)
    beam(part,.19,0,1.731,oxide)
    for(const s of sides){
      box(part,iron,.761*s,.19,.065,.168,.266,.054)
      for(const v of sides)disc(part,silver,.761*s,.19+.077*v,.104,.027,.044,true)
      box(part,gold,.445*s,.19,.062,.077,.214,.051,-.46)
    }
  }
  for(let i=0;i<3;i++)beam(group(root,.45,.025,1.52+i*.3),.184,0,2.063,oxide)
  for(const s of sides){
    box(root,iron,.45+s*.697,.209,1.82,.083,.397,.924)
    box(root,gold,.45+s*.697,.181,2.291,.086,.134,.021)
  }
}

function roofing(root,k,drop){
  const {box,disc}=k
  const slope=.297
  const deck=group(root,0,.72,-.17)
  deck.rotation.x=slope
  box(deck,iron,0,-.15,0,5.589,.295,3.42)
  for(let j=0;j<11;j++){
    const z=(j-5)*.301
    box(deck,j%2?0xb97b4d:0xd6985c,0,0,z,5.5,.09,.288)
    for(const s of sides)disc(deck,iron,s*2.658,.044,z,.018,.012)
    box(deck,0x965e3b,((j*7)%5-2)*.872,.048,z,.018,.009,.284)
  }
  for(const s of sides){
    box(deck,silver,2.812*s,.012,0,.124,.136,3.488)
    box(deck,silver,0,.015,1.698*s,5.636,.137,.088)
  }
  for(let i=0;i<3;i++){
    const panel=drop((i-1)*1.831,.799,-.146,.655,1.476)
    panel.rotation.x=slope
    box(panel,0x165d98,0,.042,0,1.82,.081,3.28)
    for(let j=-2;j<=2;j++){
      box(panel,0x3b88bc,j*.367,.095,0,.316,.036,3.257)
      box(panel,0xa1d4dc,j*.367-.162,.124,0,.042,.079,3.262)
      for(const s of sides)disc(panel,iron,j*.367-.101,.119,s*1.473,.028,.019)
    }
    box(panel,0x79bada,0,.119,1.609,1.823,.1,.106)
    box(panel,navy,0,.126,-1.602,1.821,.126,.112)
  }
  for(const s of sides){
    const roll=group(root,s*.65,.229,1.956)
    roll.rotation.z=pi/2
    disc(roll,iron,0,0,0,.206,1.152)
    disc(roll,white,0,0,0,.102,1.171)
    disc(roll,navy,0,0,0,.057,1.178)
    for(const v of sides)disc(roll,gold,0,v*.378,0,.21,.052)
  }
  box(root,iron,0,.64,-1.735,5.497,1.271,.157)
}

function transit(root,k,drop,city){
  const {box,disc,oval,shade,label,add,taper}=k
  const [stripe,trim,route]={
    toronto:[0xe42235,0x201e32,'TTC  /  ATU LOCAL 113'],
    nyc:[0x1651aa,0xffbb12,'MTA  /  TWU LOCAL 100'],
    boston:[0xf7bb14,0x29466a,'MBTA  /  ATU LOCAL 589']
  }[city]
  // A street-sized stage, with an open exit on the driver's right.
  box(root,0x485069,0,-.16,0,44,.32,24)
  for(let i=-8;i<=8;i++)box(root,0x6a7a94,i*1.12,.144,3.55,.019,.008,2.344)
  box(root,0x8895a7,0,.143,3.58,25,.007,.023)
  for(let i=-8;i<=8;i++)box(root,white,i*1.72,.015,6.02,.799,.025,.081)
  for(const s of sides){
    box(root,0xa1acb6,0,.01,3.55*s,44,.265,2.411)
    box(root,white,0,.016,2.25*s,44,.012,.044)
    for(let i=-11;i<=11;i++)box(root,gold,i*1.72,.021,1.026*s,.947,.009,.074)
  }
  for(let j=-3;j<=3;j++){
    const b=group(root,4.47*j,0,-6.873)
    box(b,j%2?0x8b5046:0xa59b8c,0,4.78,0,4.427,9.62,5.35)
    box(b,slate,0,1.28,2.68,4.34,2.45,.123)
    for(let y=0;y<4;y++)for(const x of [-1.44,0,1.44]){
      box(b,0x29415c,x,1.44+y*2.32,2.757,1.146,1.653,.128)
      box(b,silver,x,1.44+y*2.32,2.829,.056,1.664,.052)
      box(b,silver,x,.61+y*2.32,2.844,1.284,.077,.151)
    }
    box(b,j%2?0x417459:0x245286,0,2.456,3.074,4.416,.402,.995)
  }
  for(const s of sides){
    disc(root,iron,s*4.63,1.842,-2.797,.083,3.65)
    box(root,iron,s*4.63,3.565,-2.136,.157,.184,1.38)
    box(root,white,s*4.63,3.446,-1.733,.315,.111,.674,0,true)
    disc(root,0x6d5449,s*3.721,1.193,-2.943,.124,2.29)
    oval(root,0x368254,s*3.721,2.264,-2.943,1.627,1.914,1.643)
    oval(root,0x79af51,s*3.451,2.704,-2.736,1.094,1.32,1.244)
  }
  const signal=group(root,3.593,0,.951)
  disc(signal,iron,0,.126,0,.196,.252)
  disc(signal,gold,0,1.054,0,.053,2.082)
  box(signal,gold,0,2.166,0,.421,1.083,.168)
  box(signal,rubber,0,2.166,.091,.362,.986,.089)
  for(let j=-1;j<=1;j++){
    disc(signal,iron,0,2.166+j*.31,.148,.133,.056,true)
    box(signal,navy,0,2.309+j*.31,.177,.306,.043,.183)
  }
  const stop=group(signal),go=group(signal)
  disc(stop,0xff4222,0,2.476,.187,.112,.053,true,true)
  disc(go,0x3dff83,0,1.856,.187,.112,.053,true,true)
  const bus=group(root,-.03,0,-.51)
  shade(bus,0,0,6.839,2.313,.026)
  box(bus,rubber,0,.414,0,5.633,.468,1.379)
  box(bus,white,0,1.181,0,5.913,1.785,1.584)
  box(bus,stripe,0,.665,0,5.947,.607,1.607)
  box(bus,trim,0,.443,0,5.96,.122,1.612)
  box(bus,rubber,0,1.461,0,5.963,.981,1.615)
  box(bus,stripe,0,1.976,0,5.946,.109,1.629)
  box(bus,white,0,2.079,0,5.894,.13,1.57)
  box(bus,silver,-.36,2.195,0,2.782,.122,1.132)
  for(const x of [-2.49,-1.877,-1.264,.16,.773,1.386,2.581]){
    box(bus,0x365477,x,1.477,.814,.557,.75,.036)
    box(bus,0x6b8dac,x,1.736,.837,.556,.165,.018)
  }
  for(const x of [-.56,1.99]){
    box(bus,rubber,x,1.146,.833,.746,1.569,.078)
    for(const s of sides){
      box(bus,0x445977,x+.151*s,1.292,.874,.236,1.083,.027)
      box(bus,gold,x+.074*s,1.161,.889,.028,.757,.018)
    }
  }
  label(bus,route,.65,1.452,.867,1.853,.274,'#141730','#ffcb46')
  label(bus,'IN SERVICE',2.988,1.801,0,1.428,.233,'#121a2a','#ffcf57',pi/2)
  box(bus,0x3a516c,2.993,1.337,0,.053,.68,1.417)
  box(bus,navy,3.028,1.322,0,.024,.704,.054)
  box(bus,white,3.017,.844,0,.086,.213,1.596)
  box(bus,iron,3.04,.383,0,.14,.155,1.612)
  // Driver visible through the window beside the front door.
  oval(bus,0xc98864,2.604,1.466,.866,.268,.3,.147)
  oval(bus,navy,2.595,1.572,.872,.308,.175,.162)
  box(bus,navy,2.696,1.541,.891,.314,.047,.114)
  oval(bus,blue,2.589,1.187,.862,.375,.285,.158)
  box(bus,navy,2.654,1.48,.941,.196,.061,.029)
  box(bus,white,2.673,1.491,.958,.068,.018,.012)
  box(bus,navy,2.674,1.386,.942,.07,.014,.024,.13)
  box(bus,gold,2.509,1.18,.944,.062,.044,.014)
  const driver=group(bus,2.675,1.19,.934)
  box(driver,blue,.062,.013,.011,.164,.099,.085,.19)
  oval(driver,0xc98864,.134,.112,.021,.076,.178,.071)
  oval(driver,0xc98864,.121,.206,.012,.093,.108,.074)
  for(const x of [-2.62,-1.41,.096,1.243]){
    box(bus,0x6182a6,x,1.446,.833,.052,.444,.019,-.33)
    box(bus,0x577b9a,x+.079,1.469,.833,.027,.412,.019,-.33)
  }
  for(const x of [-2.831,-.036,1.524])box(bus,gold,x,.524,.811,.103,.044,.034,0,true)
  for(let j=0;j<6;j++)box(bus,trim,-2.686,.6+j*.058,.812,.318,.027,.032)
  for(const s of sides){
    box(bus,white,3.078,.829,s*.539,.064,.14,.31,0,true)
    box(bus,gold,2.803,.843,s*.81,.127,.072,.038,0,true)
    box(bus,iron,2.865,1.854,s*.944,.072,.077,.515)
    box(bus,rubber,2.875,1.733,s*1.16,.112,.315,.159)
  }
  const wheels=[]
  for(const x of [-1.906,1.198])for(const s of sides){
    const wheel=group(bus,x,.381,s*.8)
    disc(wheel,rubber,0,0,0,.39,.218,true)
    disc(wheel,silver,0,0,.12*s,.238,.056,true)
    disc(wheel,iron,0,0,.168*s,.101,.055,true)
    for(let i=0;i<6;i++)disc(wheel,slate,.17*Math.cos(pi*i/3),.17*Math.sin(pi*i/3),.16*s,.028,.045,true)
    wheels.push(wheel)
  }
  for(let i=0;i<3;i++){
    const post=drop((i-1)*1.652,.028,1.51,1.077,1.824)
    for(const s of sides){
      box(post,navy,.424*s,.042,0,.319,.084,.317)
      add(post,taper,orange,.424*s,.294,0,.266,.46,.266)
      add(post,taper,white,.424*s,.296,0,.209,.086,.209)
    }
    box(post,iron,0,.396,0,.084,.714,.079)
    box(post,iron,0,.109,0,.892,.083,.116)
    box(post,navy,0,.748,0,.9,.668,.103)
    box(post,0xffa315,0,.748,.064,.838,.607,.027,0,true)
    box(post,navy,-.033,.747,.087,.527,.105,.02)
    for(const s of sides)box(post,navy,.187,.746+s*.088,.094,.302,.102,.027,-s*.765)
  }
  return (t,p,elapsed)=>{
    stop.visible=p<3
    go.visible=!stop.visible
    driver.rotation.z=elapsed>0?Math.sin(t*14)*.43:.14
    const offset=3.186*Math.max(0,elapsed-.12)**2
    bus.position.x=offset-.03
    bus.visible=offset<17
    for(const wheel of wheels)wheel.rotation.z=-offset/.39
  }
}

export function makeWorksite(scene,kind,city,suit){
  const root=group(scene), k=kit()
  const {box,disc}=k
  const street=kind==='transit'
  if(!street)rooftop(root,k,kind)
  // The mount is at the cargo's lower center, directly over the slot.
  const loads=[]
  function drop(x,y,z,height,lift){
    const part=group(root,x,y,z)
    loads.push({part,y,height,lift})
    return part
  }
  const finish={hvac:cooling,steel:ironwork,roof:roofing,transit}[kind](root,k,drop,city)
  const crew=[worker(root,k,street?3.18:3.53,1.386,-1,false)]
  if(!street)crew.push(worker(root,k,-3.417,.228,1,true))
  const pilot=makeRider(0,suit)
  pilot.root.traverse(obj=>{if(obj.isMesh)obj.castShadow=true})
  root.add(pilot.root)
  pilot.root.scale.setScalar(.69)
  pilot.root.rotation.set(0,pi+.591,-.36,'ZXY')

  // Four illuminated corners mark the receiving slot. They travel with
  // the next assignment, so completed pieces are always left unobscured.
  const target=group(root)
  const spans={steel:[.893,.196,0],roof:[.897,1.596,.297],hvac:[.451,.49,0],transit:[.642,.22,0]}
  const [width,depth,pitch]=spans[kind]
  target.rotation.x=pitch
  for(const x of sides)for(const z of sides){
    box(target,0xffdc59,x*(width-.106),0,z*depth,.255,.042,.044,0,true)
    box(target,0xffdc59,x*width,0,z*(depth-.075),.046,.05,.181,0,true)
  }

  // The line is attached to a live hand joint and to a moving lift hook.
  const line=group(root),hook=group(root)
  const ink=suit===1?0xff3459:cyan
  disc(line,ink,0,0,0,.02,1,false,true)
  const pulse=group(line)
  disc(pulse,white,0,0,0,.025,.093,false,true)
  box(hook,navy,0,.067,0,.356,.14,.199)
  box(hook,gold,0,.112,0,.409,.104,.216)
  for(const s of sides)box(hook,navy,s*.092,.112,.115,.05,.104,.013,-.397)
  disc(hook,ink,0,.183,0,.068,.165,true,true)
  const sparks=group(root)
  for(let i=0;i<10;i++){
    const a=i*pi/5
    box(sparks,i%2?0xffcc44:white,Math.cos(a),Math.sin(a),0,.298,.044,.041,a,true)
  }
  k.build()
  const hand=new T.Vector3(),dir=new T.Vector3(),up=new T.Vector3(0,1,0)
  let last=0,locked=-Infinity
  function update(time,progress){
    const p=T.MathUtils.clamp(progress,0,3),index=Math.floor(p),done=p===3
    if(index>last)locked=time
    if(index<last)locked=-Infinity
    last=index
    const elapsed=done?Math.max(0,time-locked):0
    const phase=time-locked
    const lift=T.MathUtils.smoothstep(p-index,0,1)
    for(let i=0;i<3;i++){
      const {part,y,lift:travel}=loads[i]
      part.visible=i<=index
      part.position.y=y+(i===index?(travel+.069*Math.sin(time*3))*(1-lift):0)
    }
    for(const signal of crew)signal(time,done)
    pilot.root.position.set(-3.073,1.97+.067*Math.sin(time*2.7),1.618)
    pilot.pose({time,grip:done?0:-1,turn:-.16,dive:done?-.52:.142})
    line.visible=hook.visible=target.visible=!done
    if(!done){
      const {part,height,y}=loads[index]
      hook.position.copy(part.position)
      hook.position.y+=height
      if(kind==='roof')hook.position.z-=1.481
      target.position.copy(part.position)
      target.position.y=y+.015+.022*Math.sin(time*4)
      pilot.hands[0].getWorldPosition(hand)
      root.worldToLocal(hand)
      dir.copy(hook.position)
      dir.y+=.174
      line.position.lerpVectors(hand,dir,.5)
      dir.sub(hand)
      line.scale.y=dir.length()
      pulse.position.y=(time*1.086%1-.5)*.886
      line.quaternion.setFromUnitVectors(up,dir.normalize())
    }
    sparks.visible=index>0 && phase<.385
    if(sparks.visible){
      const {part,height}=loads[index-1]
      sparks.position.copy(part.position)
      sparks.position.y+=height*.71
      sparks.position.z+=.51
      sparks.scale.setScalar(.39+phase*1.37)
      sparks.rotation.z=phase
    }
    finish?.(time,p,elapsed)
  }
  function dispose(){
    root.removeFromParent()
    const resources=new Set()
    root.traverse(obj=>{
      if(obj.isInstancedMesh)resources.add(obj)
      if(obj.geometry)resources.add(obj.geometry)
      if(obj.material){
        if(obj.material.map)resources.add(obj.material.map)
        resources.add(obj.material)
      }
    })
    for(const resource of resources)resource.dispose()
  }
  update(0,0)
  return {update,dispose}
}
