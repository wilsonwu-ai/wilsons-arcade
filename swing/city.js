import {roadShader,glassShader} from '../src/reflections.js'
import {locals,loadLocals,logo} from '../src/locals.js'
import * as THREE from '../assets/vendor/three.module.min.js'

// The city is drawn as a print. Its shadows, reflected sky and illuminated
// windows share one sRGB atlas. Block geometry is batched and reused.
const canvas=(w,h)=>{
  const c=document.createElement('canvas')
  c.width=w; c.height=h
  return c.getContext('2d')
}
function texture(c) {
  const t=new THREE.CanvasTexture(c.canvas)
  t.colorSpace=THREE.SRGBColorSpace
  t.anisotropy=4
  return t
}
function rect(c,col,x,y,w,h){c.fillStyle=col;c.fillRect(x,y,w,h)}
function gradient(c,h,...colors) {
  const g=c.createLinearGradient(0,0,0,h)
  colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col))
  return g
}
function poly(c,col,...pts){
  c.fillStyle=col;c.beginPath();c.moveTo(pts[0],pts[1])
  for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1])
  c.closePath(); c.fill()
}
function halo(c,x,y,r,color) {
  const g=c.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,color);g.addColorStop(.25,color+'66');g.addColorStop(1,color+'00')
  rect(c,g,x-r,y-r,r*2,r*2)
}
// Mark interior lights in the atlas alpha channel. The opaque pass reads the
// marker before Three forces alpha to 1, so changing time doesn't upload a map.
function illuminated(c,x,y,w,h,strength=0.8){
  c.save()
  c.globalCompositeOperation='destination-out'
  c.globalAlpha=strength
  rect(c,'black',x,y,w,h)
  c.restore()
}

// City-specific tiles share the same UVs. Swap just the illustrations,
// street blades and transit livery, keeping every block and car in place.
const districts={
  toronto:{
    streets:['King St','Queen St','Spadina Ave','Yonge St','Dundas St','College St','Bloor St','Bay St','Front St','Bathurst St'],
    banners:['CUPE LOCAL 2','UA LOCAL 787','IUEC LOCAL 50','LIUNA LOCAL 183','CARPENTERS LOCAL 27','IAM LOCAL 2323','IATSE LOCAL 873','UNIFOR LOCAL 112'],
    shops:['LAKE HOTEL','ARCADE  08','JUNCTION CAFE','NOODLES','KENSINGTON','QUEEN BIKES','CENTRAL','PARK'],
    agency:'TTC',route:'29  DUFFERIN',color:'#ec2427',sign:'#155795',
    posters:[
      ['ATU','LOCAL','113','bus'],['SMART','LOCAL','540','metal'],
      ['IRONWORKERS','LOCAL','721','steel'],['SHEET METAL','& ROOFERS','LOCAL 30','metal'],
      ['HAMMER','HEADS','TORONTO','hammer'],['IBEW','LOCAL','353','power'],
      ['CUPE','LOCAL','416','city'],['CUPE','LOCAL','79','city']
    ]
  },
  nyc:{
    streets:['W 42 St','Broadway','5 Ave','Madison Ave','Park Ave','Lexington Ave','8 Ave','Canal St','Houston St','Bowery'],
    banners:['ATU LOCAL 726','UA LOCAL 1','IUEC LOCAL 1','LIUNA LOCAL 79','TEAMSTERS LOCAL 282','AFM LOCAL 802','IATSE LOCAL ONE','32BJ SEIU'],
    shops:['MIDTOWN','ARCADE  08','SOHO CAFE','NOODLES','BROOKLYN DELI','BIKES','42ND DINER','PARK'],
    agency:'MTA',route:'M42  42 ST',color:'#0871cb',sign:'#147254',
    posters:[
      ['TWU','LOCAL','100','bus','twu'],['SMART','LOCAL','28','metal','smart'],
      ['IRONWORKERS','LOCAL','40','steel'],['ROOFERS','LOCAL','8','metal'],
      ['DISTRICT','COUNCIL','37','city','dc37'],['IBEW','LOCAL','3','power','ibew'],
      ['NYC DISTRICT','COUNCIL OF','CARPENTERS','hammer','nycdcc'],['STEAMFITTERS','LOCAL','638','metal']
    ]
  },
  boston:{
    streets:['Boylston St','Beacon St','Newbury St','Mass Ave','Tremont St','State St','Park St','Hanover St','Atlantic Ave','Congress St'],
    banners:['TEAMSTERS LOCAL 25','PIPEFITTERS 537','IUEC LOCAL 4','LIUNA LOCAL 22','CARPENTERS LOCAL 327','IAM LOCAL 264','IATSE LOCAL 481','USW LOCAL 8751'],
    shops:['BACK BAY HOTEL','ARCADE  08','NORTH END','NOODLES','MARKET','HARBOR BIKES','COMMON BOOKS','PARK'],
    agency:'MBTA',route:'1  HARVARD',color:'#ffbf12',sign:'#176b54',
    posters:[
      ['SMART','LOCAL','17','metal'],['IBEW','LOCAL','103','power'],
      ['IRONWORKERS','LOCAL','7','steel'],['ROOFERS','LOCAL','33','metal'],
      ['CARMEN’S','UNION','LOCAL 589','bus'],['BOSTON','TEACHERS','UNION','book'],
      ['LABORERS','LOCAL','223','hammer'],['PLUMBERS','LOCAL','12','metal']
    ]
  }
}

// Screen-printed trade illustrations double as fallbacks for the NYC signs.
function poster(c,[name,line,number,trade,id],color) {
  const ink='#111c37',paper='#fff6db'
  rect(c,ink,0,0,256,448)
  rect(c,color,0,0,256,191)
  for(let i=-3;i<=6;i++){
    const x=i*55
    poly(c,'#ffffff28',x,0,x+22,0,x-79,190,x-101,190)
  }
  c.save()
  c.translate(128,96)
  if(trade==='bus'){
    rect(c,ink,-72,-67,144,134)
    rect(c,paper,-60,-32,120,62)
    rect(c,ink,-3,-33,6,64)
    rect(c,color,-38,-56,76,13)
    for(const s of [-1,1]){
      rect(c,paper,46*s-10,44,20,10)
      rect(c,ink,47*s-12,65,24,13)
      rect(c,ink,82*s-6,-28,12,29)
    }
  }else if(trade==='power'){
    poly(c,ink,-16,-78,61,-78,12,-14,64,-14,-68,87,-22,14,-77,14)
  }else if(trade==='hammer'){
    c.rotate(.61)
    rect(c,ink,-15,-49,30,128)
    poly(c,ink,-80,-71,39,-71,80,-22,33,-32,-80,-32)
    rect(c,paper,-66,-71,6,39)
  }else if(trade==='city'){
    for(let j=0;j<7;j++){
      const x=-103+30*j,y=10-(j*59)%92
      rect(c,ink,x,y,27,73-y)
      for(let k=y+10;k<58;k+=16)rect(c,paper,x+5,k,12,4)
    }
  }else if(trade==='book'){
    for(const s of [-1,1]){
      poly(c,ink,4*s,-44,88*s,-69,88*s,47,4*s,73)
      poly(c,paper,9*s,-35,79*s,-58,79*s,38,9*s,59)
    }
  }else if(trade==='steel'){
    for(const x of [-87,66])rect(c,ink,x,-75,21,150)
    for(const y of [-70,58])rect(c,ink,-103,y,206,12)
    for(const s of [-1,1])poly(c,ink,-74*s,-60,-54*s,-60,78*s,60,55*s,60)
  }else{
    for(let j=0;j<3;j++){
      const y=j*42-78
      poly(c,ink,-91,y+27,10,y,91,y+27,-10,y+54)
      poly(c,paper,-91,y+27,-10,y+54,-10,y+63,-91,y+36)
    }
  }
  c.restore()
  const local=id&&locals.find(entry=>entry.id===id)
  if(local?.image){
    rect(c,local.color,0,0,256,191)
    logo(c,local,128,95,224,176)
    rect(c,color,0,186,256,5)
  }
  c.textAlign='center';c.textBaseline='middle'
  function lettering(text,y,size,fill) {
    c.font='1000 '+size+'px Arial, sans-serif'; c.fillStyle=fill
    c.fillText(text,128,y,224)
  }
  lettering(name,241,name.length>7?55:70,paper)
  lettering(line,301,line==='LOCAL'?36:49,color)
  lettering(number,382,number.length>3?62:106,paper)
  for(let y=0;y<448;y+=4)rect(c,'#0a1b3218',0,y,256,1)
  illuminated(c,0,0,256,448,.16)
}

const accents=['#ef4242','#23c8cc','#ffa729','#f28544','#ffcb30','#69b7ff','#58d7c5','#ee6754']
const accentHex=accents.map(color=>parseInt(color.slice(1),16))
function paintDistrict(c,tile,district,rand){
  // Curtain walls pick up a skyline reflection. On the masonry towers,
  // recessed sashes, stone sills and blinds break up the regular grid.
  const styles=[
    ['#a2d2ee','#44627e','#213349',12,25],
    ['#e7d4b7','#cfbfa9','#796c64', 9,23],
    ['#7496ae','#3c536e','#243444',15,21],
    ['#bd7c58','#a2634d','#744638',10,22],
    ['#89b8cf','#355565','#223956',10,21],
    ['#dee1dc','#a7abb1','#676975',10,23],
    ['#9baec9','#48526a','#2f364e',13,24],
    ['#c2b4a5','#9b857a','#685754', 8,21]
  ]
  if(district===districts.boston){
    styles[0]=['#d97e59','#a55942','#6d3426',10,21]
    styles[1]=['#c37854','#9d513d','#723f32',9,23]
    styles[5]=['#e1ab81','#c88258','#7d4c37',10,23]
    styles[6]=['#dd9976','#a36148','#804731',10,22]
  }else if(district===districts.nyc){
    styles[0]=['#a8babf','#646c7b','#293547',15,25]
    styles[1]=['#ddd2bf','#948880','#665e51',11,23]
    styles[6]=['#c9c5ba','#787d81','#4f555e',17,23]
    styles[7]=['#d5c6b0','#c8a889','#715646',10,22]
  }
  styles.forEach(([top,wall,base,n,m],i)=>{
    const stone=i%2===1||(district===districts.boston&&(i===0||i===6))
    tile('f'+i,i,0,256,768,gradient(c,768,top,wall,base))
    if(stone&&district===districts.boston){
      for(let j=0;j<192;j++){
        rect(c,'#f2d2bb49',0,4*j,256,.75)
        for(let k=0;k<26;k++)rect(c,'#f2d2bb49',k*10+(j%2)*5,4*j,1,4)
      }
    }
    const dx=256/n,dy=768/m
    const sky=gradient(c,768,'#c3e4f4','#6992b0','#304963','#17293e')
    const panes=gradient(c,768,'#6991aa','#294159','#1f3146')
    const skyline=Array.from({length:n},()=>rand()*.42+.2)
    for(let j=0;j<m;j++){
      const floor=rand()<.22, row=j*dy
      if(stone)rect(c,'#301d1545',0,row+1,256,1)
      for(let k=0;k<n;k++){
        const inset=stone?dx*.17:1
        const x=k*dx+inset,y=row+(stone?dy*.21:1)
        const w=dx-2*inset,h=dy*(stone?.65:.77)
        const lit=rand()<(floor?.79:.16)
        rect(c,'#13202e',x-1.5,y-1.5,w+3,h+3)
        rect(c,stone?panes:sky,x,y,w,h)
        const reflected=Math.max(0,Math.min(h,y+h-skyline[k]*768))
        if(reflected)rect(c,'#101f354e',x,y+h-reflected,w,reflected)
        if(rand()<.55)rect(c,'#0a121a33',x,y,w,h)
        if(rand()<.27)rect(c,'#efddbd88',x,y,w,rand()*h*.78)
        if(lit)illuminated(c,x,y,w,h,rand()<.32?.4:.8)
        rect(c,'#0d1d2a99',x,y,w,2)
        if(stone){
          rect(c,'#0b1d2fcc',x+w*.47,y,1.3,h)
          rect(c,'#152132ca',x,y+h*.28,w,1.4)
          rect(c,'#3626207a',x-3,y+h+3,w+6,2)
          rect(c,'#fff4dfce',x-3,y+h+1,w+6,1.5)
        }else{
          rect(c,'#ccedff9c',x-1,y,1,dy)
          rect(c,'#15223781',x,y+h,w,4)
        }
      }
      if(!stone)rect(c,'#e0f5ff69',0,row+dy-1,256,1)
    }
    c.restore()
  })
  district.banners.forEach((name,i)=>{
    tile('banner'+i,i<4?4:6,(i<4?5:7)+(i%4)*.25,256,64,'#122335')
    for(let x=0;x<28;x+=11)poly(c,accents[i],x,58,x+14,6,x+21,6,x+7,58)
    c.font='1000 35px Arial, sans-serif';c.fillStyle='#fff8df'
    c.fillText(name,49,45,195)
    illuminated(c,0,0,256,64,.12)
    c.restore()
  })
  const {shops}=district
  shops.forEach((name,i)=>{
    tile('shop'+i,4+i%4,3+Math.floor(i/4),256,256,gradient(c,256,'#343854','#705e55','#263748'))
    for(let j=0;j<6;j++){
      const x=j*43
      rect(c,'#0d1c2b',x,49,5,208)
      for(let k=0;k<4;k++)rect(c,rand()<.5?'#efbe8066':'#91d4e844',x+7,80+rand()*125,30,15)
      illuminated(c,x+5,60,38,190,.68)
    }
    rect(c,'#101527',0,0,256,64)
    rect(c,accents[i],0,47,256,11)
    c.font='bold 35px Arial, sans-serif';c.fillStyle='#fff9de';c.textAlign='center'
    c.fillText(name,128,39,230)
    illuminated(c,0,0,256,60,.24)
    c.restore()
  })
  const {streets,agency,route,color,sign,posters}=district
  posters.forEach((data,i)=>{
    tile('ad'+i,i%4,3+Math.floor(i/4)*1.75,256,448,'#121d33')
    poster(c,data,accents[i])
    c.restore()
  })
  streets.forEach((name,i)=>{
    tile('sign'+i,(i%5)*.75,6.5+Math.floor(i/5)*.25,192,64,sign)
    c.strokeStyle='white';c.lineWidth=1.5;c.strokeRect(6,6,180,52)
    c.fillStyle='white';c.textAlign='center';c.font='bold 36px Arial, sans-serif'
    c.fillText(name,96,45,161)
    illuminated(c,0,0,192,64,.09)
    c.restore()
  })
  tile('paint',3.75,6.5,64,128,color);c.restore()
  tile('fleet',0,7,512,144,'#f2f2eb')
  rect(c,color,0,0,512,22)
  rect(c,'#212630',0,22,512,68)
  for(let i=0;i<8;i++){
    const x=i*64
    rect(c,gradient(c,98,'#8aabc3','#1b2b37'),x+5,27,54,58)
    rect(c,'#212630',x+5,38,54,3)
    if(i===2||i===6)illuminated(c,x+5,42,54,39,.23)
    if(i===0||i===5){
      rect(c,'#131824',x+1,22,62,121)
      for(const d of [4,33])rect(c,'#3d5366',x+d,42,26,89)
    }else rect(c,color,x,112,64,40)
  }
  c.font='bold 29px Arial, sans-serif';c.fillStyle='#10182b';c.fillText(agency,83,112)
  c.restore()
  for(const [i,text] of [route,'504  KING',agency,'TTC'].entries()){
    const badge=i>=2
    tile('line'+i,2+i%2,7+Math.floor(i/2)*.5,256,128,badge?color:'#111218')
    c.textAlign='center';c.fillStyle=badge?'#fffef7':'#ffc342'
    c.font='1000 '+(badge?94:68)+'px Arial, sans-serif';c.fillText(text,128,91,231)
    illuminated(c,0,0,256,128,badge?.05:.22)
    c.restore()
  }
  tile('tram',0,7.5625,512,112,'#cdd1d2')
  rect(c,'#101d2b',0,14,512,61)
  for(let i=0;i<6;i++)rect(c,'#40566d',i*86+5,18,76,52)
  rect(c,'#eb2228',0,82,512,30)
  rect(c,'#111924',168,14,176,98)
  for(const x of [175,261])rect(c,'#415469',x,18,75,78)
  c.restore()
}

function makeAtlas(rand){
  const c=canvas(2048,2048),tiles={}
  rect(c,'#424649',0,0,2048,2048)
  function tile(name,x,y,w,h,fill) {
    c.save();c.translate(x*256,y*256);c.beginPath();c.rect(0,0,w,h);c.clip()
    rect(c,fill,0,0,w,h)
    const a=x*256,b=y*256
    tiles[name]=[(a+3)/2048,1-(b+h-3)/2048,(a+w-3)/2048,1-(b+3)/2048]
  }
  paintDistrict(c,tile,districts.toronto,rand)
  tile('lamp',7,5.5,128,128,'white')
  illuminated(c,0,0,256,256,.2); c.restore()
  tile('walk',5,5,256,256,'#beb6ad')
  for(let x=0;x<256;x+=32){
    rect(c,'#60575095',x,0,1,256);rect(c,'#60575095',0,x,256,1)
  }
  const shade=c.createRadialGradient(128,134,28,128,134,92)
  shade.addColorStop(0,'#1822308a');shade.addColorStop(1,'#18223000')
  rect(c,shade,0,0,256,256)
  c.restore()
  tile('lane',6,5,256,256,'#a93e30')
  for(let i=0;i<96;i++)rect(c,'#fdb49711',rand()*256,0,rand()*5,256)
  c.textAlign='center';c.fillStyle='#f6e4c8';c.font='bold 41px Arial, sans-serif'
  c.fillText('BUS',128,105);c.fillText('ONLY',128,150)
  c.restore()
  tile('drain',7,5,128,128,'#66696d')
  for(let i=0;i<12;i++)rect(c,'#242833',6,5+i*10,116,5)
  c.restore()
  tile('leaves',7.5,5,128,128,'#d4e3d3')
  for(let i=0;i<630;i++){
    const x=128*rand(),y=128*rand()
    poly(c,i%2?'#2e574640':'#fffbdfa0',x-6,y,x,y-4,x+5,y,x+1,y+3)
  }
  c.restore()
  tile('road',4,6,512,512,'#515560')
  for(let i=0;i<48;i++){
    const x=rand()*512
    rect(c,i%2?'#030c2519':'#7983bb0c',x,0,rand()*28,512)
  }
  for(let i=0;i<16000;i++)rect(c,'#889cc428',rand()*512,rand()*512,rand()*2,rand()*5)
  for(let i=0;i<6;i++)for(const offset of [8,40]) rect(c,'#0e192822',35+74*i+offset,0,11,512)
  c.restore()
  tile('glow',6,6,256,256,'black')
  halo(c,128,128,125,'#ffffff'); c.restore()
  tile('roof',7,6,256,256,'#aaa9aa')
  for(let x=0;x<256;x+=32){
    rect(c,'#6e706f',x,0,2,256);rect(c,'#737479',0,x,256,2)
  }
  rect(c,'#2b2d55',14,14,228,9);rect(c,'#bbb1c5',14,226,228,5)
  c.restore()
  tile('flat',7.5,5.5,128,128,'white');c.restore()
  // A clock occupies the last square of the atlas.
  tile('clock',7,7,256,256,'#262d40')
  for(const [r,col] of [[123,'#bc8243'],[113,'#fff0bc'],[105,'#172034']]) {
    c.fillStyle=col;c.beginPath();c.arc(128,128,r,0,2*Math.PI);c.fill()
  }
  c.translate(128,128)
  for(let i=0;i<12;i++){
    rect(c,'#ffe6bf',-4,-95,8,19)
    c.rotate(Math.PI/6)
  }
  c.rotate(.72);rect(c,'#ffc654',-4,-86,8,95)
  c.rotate(-1.95);rect(c,'#f6fcff',-6,-68,12,79)
  c.restore()
  const map=texture(c)
  return {map,tiles,paint(district){
    paintDistrict(c,tile,district,cityRandom())
    map.needsUpdate=true
  }}
}

function batch(uvs,mat) {
  const vertices=[],colors=[],indices=[],uv=[]
  const col=new THREE.Color()
  function quad(a,b,c,d,tint,tex='flat',top=tint){
    const n=vertices.length/3
    vertices.push(...a,...b,...c,...d)
    col.setHex(tint)
    colors.push(col.r,col.g,col.b,col.r,col.g,col.b)
    col.setHex(top)
    colors.push(col.r,col.g,col.b,col.r,col.g,col.b)
    const [u,v,U,V]=uvs[tex]
    uv.push(u,v,U,v,U,V,u,V)
    indices.push(n,n+1,n+2,n,n+2,n+3)
  }
  function pavement(x,y,z,w,d,color,tex) {
    const a=x-w/2,b=x+w/2,u=z+d/2,v=z-d/2
    quad([a,y,u],[b,y,u],[b,y,v],[a,y,v],color,tex)
  }
  function front(x,y,z,w,h,tint,tex,top) {
    quad([x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+h,z],[x-w/2,y+h,z],tint,tex,top)
  }
  function side(x,y,z,d,h,tint,tex,top) {
    quad([x,y,z+d/2],[x,y,z-d/2],[x,y+h,z-d/2],[x,y+h,z+d/2],tint,tex,top)
  }
  function box(x,y,z,w,h,d,base,sides=base,cap=base){
    front(x,y,z+d/2,w,h,base)
    front(x,y,z-d/2,w,h,sides)
    side(x-w/2,y,z,d,h,sides)
    side(x+w/2,y,z,d,h,sides)
    pavement(x,y+h,z,w,d,cap)
  }
  function mesh(){
    const geo=new THREE.BufferGeometry()
    geo.setIndex(indices)
    for(const [name,ar,k] of [['position',vertices,3],['color',colors,3],['uv',uv,2]])
      geo.setAttribute(name,new THREE.Float32BufferAttribute(ar,k))
    geo.computeBoundingSphere()
    return new THREE.Mesh(geo,mat)
  }
  return {quad,pavement,front,side,box,mesh}
}

function architecture(B,G,rand,chunk,heights){
  const {box,front,side,pavement,quad}=B
  const pick=a=>a[Math.floor(rand()*a.length)]
  const light=accentHex
  for(const s of [-1,1]) {
    // Each parcel has a lower frontage, a tall anchor tower, and outlying
    // blocks glimpsed beyond it when turning or flying above the roofs.
    function tower(edge,start,w,d,h,quality){
      const a=edge*s,b=(edge+w)*s,x=(a+b)/2,z=-start-d/2
      const style=Math.floor(rand()*8)
      const brick=(style%2===1)
      const south=pick([0xfff4ec,0xe2d9d4,0xf2efeb,0xeae4d9])
      const high=s===1?0xafbbcb:0xfff9f5
      const roof=pick([0xe1dddb,0xc9c5c4,0xa8b3be,0xddd4cf])
      const wall=quality===0?0x818b98:0xb2bfce
      const tex='f'+style
      const levels=Math.max(1,Math.round(h/84))
      if(s===1&&quality===2)heights[chunk*2+Number(start>0)]=h
      for(let j=0;j<levels;j++){
        const t=h/levels,y=t*j
        front(x,y,-start,w,t,j===0?wall:0xc7cbd2,tex,south)
        front(x,y,-start-d,w,t,wall,tex,0xe4e6eb)
        side(a,y,z,d,t,j===0?wall:0xd0d4d8,tex,high)
        side(b,y,z,d,t,wall,tex,0xbfcadd)
      }
      pavement(x,h,z,w,d,roof,'roof')
      if(!quality)return
      // Stone piers, horizontal floor bands, and a lit parapet stand
      // proud of the wall, especially visible in the approach to a roof.
      const trim=brick?0xb5a79a:0x697e8d
      const trimSide=brick?0x897a6e:0x435261
      if(quality>1){
        const count=brick?2:4
        for(let i=0;i<=count;i++){
          const zz=-start-.4-(d-.8)*i/count
          const xx=a+s*(.4+(w-.8)*i/count)
          box(a,0,zz,.71,h+.6,.8,trim,trimSide,south)
          front(xx,0,-start+.11,.48,h,trimSide,'flat',trim)
        }
        for(let j=9;j<h-2;j+=brick?18:32){
          box(x,j,z,w+.64,.98,d+.64,trim,trimSide,0x9c9d9e)
          side(a-.36*s,j+.68,z,d,.22,0xc8c2b9)
        }
        if((style===2 || style===6) && start>0){
          const xx=a-s*.56
          for(let j=12;j<h-33;j+=32){
            const p=z-d*.47,q=z+d*.47
            for(const [u,v] of [[p,q],[q,p]]){
              quad([xx,j,u],[xx,j+1.4,u],[xx,j+33,v],[xx,j+31.6,v],0x798288,'flat',0xb4bec9)
            }
          }
        }
        // Wrap the corner in glazed retail units with a fabric canopy.
        for(let j=0;j<3;j++){
          const shop=(chunk*3+j+(s===1?5:0)+(start?4:0))%8
          const zz=-start-(j+.5)*d/3
          side(a-s*.56,0,zz,-s*(d/3-.25),8,0xffffff,'shop'+shop)
          box(a-s*1.15,5.88,zz,1.34,.24,d/3-.28,0x262632,trimSide,light[shop])
          front(x-w/3+j*w/3,0,-start+.51,w/3-.25,8,0xffffff,'shop'+shop)
        }
      }
      box(x,h-1,z,w+.9,1.2,d+.9,trim,trimSide,roof)
      pavement(x,h+.21,z,w-1,d-1,0xc9c5bf,'roof')
      const tiers=style%3===1&&h>90?3:1
      const crown=4+rand()*6
      for(let i=0;i<tiers;i++){
        const half=.46-i*.09, y=h+.24+i*crown
        box(x,y,z,w*half*2,crown,d*half*2,trim,trimSide,roof)
        if(tiers===1){
          for(let j=-2;j<=2;j++){
            front(x+j*w*.16,y+crown*.41,z+d*half+.05,w*.13,crown*.29,0x657080,'drain')
            side(x-s*(w*half+.05),y+crown*.41,z+j*d*.16,d*.13,crown*.29,0x53616b,'drain')
          }
          break
        }
        for(let k=0;k<3;k++){
          front(x,y+.7+k*crown*.29,z+d*half+.08,w*half*1.94,crown*.19,0x4e697f)
          side(x-s*(w*half+.08),y+.7+k*crown*.29,z,d*half*1.94,crown*.19,0x3b566a)
        }
        front(x,y+crown-.25,z+d*half+.1,w*half*2,.24,0xffebbb,'lamp')
      }
      if(quality>1){
        for(let j=0;j<3;j++){
          const xx=x-5+j*5,zz=z+d*(tiers===1?.31:.14)
          const y=h+tiers*crown+.24
          pavement(xx-.52,y+.02,zz+.48,4.4,3.76,0x58575c)
          box(xx,y,zz,3.5,2.1,3,0x938a81,0x696561,0xd8d3cd)
          pavement(xx,y+2.12,zz,2.4,2.4,0x9199a0,'drain')
        }
        if(start===0&&tiers===1&&style%2===1){
          waterTank(B,x,h+crown+.24,z-4)
        }else if(rand()<.65||tiers>1){
          const mast=h+crown*tiers,hh=7+rand()*17
          box(x,mast,z,1.6,hh*.36,1.6,0x414654)
          box(x,mast,z,.43,hh,.43,0x373844)
          box(x-.2,mast+hh*.59,z,4,.5,.5,0x575b62)
          box(x,mast+hh,z,.9,1,.9,0xff4755)
          G.front(x,mast+hh-3,z+1,7,7,0xff1935,'glow')
        }
      }
      if(quality<2)return
      // At the two clock towers in the park district, leave the lower walls
      // free of advertising. Give the office district a different cadence.
      const park=chunk===3||chunk===4
      if(park&&start===0){
        const r=Math.min(19,h-16)
        box(x,h-r-3,1,r+2,r+2,1.3,0x513e69,0x242549,0xf9b878)
        front(x,h-r-2,1.7,r,r,0xffffff,'clock')
        side(a-s*.86,h-r-2,z,-s*r,r,0xffffff,'clock')
        return
      }
      // The large front-facing panels are read at speed from the avenue.
      // Repeat each pair in a different block to suit the varying swing arc.
      if(start===0&&!park){
        const banner=chunk<3?chunk:chunk-2
        if(s===(banner%2?-1:1)){
          const center=a+s*w*.5
          box(center,8,.77,24.4,5.4,.51,0x141d28)
          front(center,8.2,1.08,24,5,0xffffff,'banner'+banner)
        }
        const pair=[3,0,1,0,0,2,3,1,0,2][chunk]
        const label=pair*2+Number(s===1)
        const height=Math.min(32,h-11),width=height*.57
        const xx=s*(28+width*.5),y=Math.min(h-height-1,17+chunk%3*4)
        box(xx,y-.44,.68,width+.88,height+.88,1.18,0x182438,0x152434,0xadb6bf)
        front(xx,y,1.33,width,height,0xffffff,'ad'+label)
        side(xx-s*(width/2+.47),y,.68,1.2,height,light[label])
        G.side(a-s*.98,y-height*.25,-2,35,height*1.5,light[label],'glow')
      }
    }
    const first=chunk===3||chunk===4?38+rand()*18:chunk%3===1&&s===1?42:65+rand()*87
    if((chunk===3&&s<0)||(chunk===4&&s>0)){
      // A pocket park opens up the cross street opposite each clock.
      const x=51*s
      box(x,.1,-14,41,.32,27,0x446171,0x38375a,0x2b5466)
      pavement(x,.45,-14,41,3,0x9c91ac)
      pavement(x,.46,-14,3,27,0x9c91ac)
      for(let j=0;j<10;j++){
        const xx=s*(35+(j%5)*8),zz=j<5?-6:-22
        const ht=7+rand()*6
        box(xx,.4,zz,.6,ht,.65,0x47315a)
        for(let i=0;i<7;i++){
          const u=i*Math.PI*2/7,v=(i+1)*Math.PI*2/7
          const a=[xx+4*Math.cos(u),ht-3,zz+4*Math.sin(u)]
          const b=[xx+4*Math.cos(v),ht-3,zz+4*Math.sin(v)]
          quad(a,b,[xx,ht+4,zz],[xx,ht+4,zz],i%2?0x477941:0x437236,'flat',0xafc45f)
          quad([xx,ht-6,zz],a,b,b,0x192c21,'flat',0x577042)
        }
      }
      box(x,.46,-14,7,1,7,0x8883a6,0x514970,0x6fd6ff)
      box(x,1.46,-14,1.2,6,1.2,0x66e8ff)
      G.front(x,-2,-12,15,15,0x55ebff,'glow')
    }else tower(32,0,29+rand()*11,27,first,2)
    tower(32,29,31+rand()*11,39,126+rand()*59,2)
    for(let j=0;j<2;j++){
      const edge=80+rand()*8
      tower(edge,34*j,35+rand()*18,32,52+rand()*156,1)
      tower(152,34*j,50,32,85+rand()*152,0)
      tower(218,34*j,61,31,65+rand()*195,0)
    }
  }
}

function waterTank({box,quad},x,y,z) {
  for(const a of [-2,2])for(const b of [-2,2])box(x+a,y,z+b,.31,3.5,.31,0x434955)
  const edge=(i,h,r=4)=>[x+Math.cos(i*Math.PI/6)*r,y+h,z+Math.sin(i*Math.PI/6)*r]
  for(let i=0;i<12;i++){
    const wood=i%2?0x82533c:0x724732
    quad(edge(i,3.5),edge(i+1,3.5),edge(i+1,11),edge(i,11),wood,'flat',0xba8253)
    for(const h of [3.5,7,10.7])quad(edge(i,h,4.04),edge(i+1,h,4.04),edge(i+1,h+.3,4.04),edge(i,h+.3,4.04),0x464750)
    quad(edge(i,11,4.3),edge(i+1,11,4.3),[x,y+13.5,z],[x,y+13.5,z],i%2?0x586271:0x454e5f)
  }
}

function street(B,G,rand,chunk) {
  const {pavement,box,front,quad}=B
  pavement(0,0,-50,620,100,0x35393e)
  pavement(0,.017,-50,37,100,0xffffff,'road')
  pavement(-123,.018,-84,209,32,0x555963)
  pavement(123,.018,-84,209,32,0x555963)
  for(const s of [-1,1]) {
    for(let j=0;j<20;j++){
      const x=s*(27+8*j)
      for(const z of [-90,-78])pavement(x,.074,z,4,.24,0xbbaac9)
      if(j<10)pavement(22*s,.075,-70.5-j*3,4,1.45,0xfffaf1)
    }
    pavement(s*113,.073,-84,174,.37,0xf1ad69)
    for(let i=0;i<4;i++){
      const x=s*(29+8*i)
      box(x,.15,-74,5,1,2.4,i%2?0x525868:0x3c3848,0x343654,i%2?0xe84042:0x446a83)
      box(x,1.15,-74,3,1,2.25,0x30204c,0x272146,0x917aa3)
    }
    pavement(s*120,.02,-34,198,69,0x48484e)
    box(s*25,.028,-34,13,.26,68,0x757575,0x72767b,0x8b8d8b)
    for(let j=0;j<5;j++)pavement(s*25,.30,-6.8-j*13.6,12.9,13.6,0xe3e0db,'walk')
    pavement(s*18.75,.31,-34,.36,68,0xeedbbb)
    for(let j=0;j<2;j++)pavement(s*15,.026,-18.5-31*j,6,31,0xffffff,'lane')
    pavement(s*12,.042,-34,.22,62,0xffffff)
    for(const z of [-3,-65])pavement(s*9,.05,z,18,.36,0xffffff)
    pavement(s*.29,.043,-34,.17,62,0xffbc31)
    for(let j=0;j<12;j++){
      pavement(6*s,.04,-j*5.2-5,.18,2.95,0xf5fcff)
      for(const z of [-70,-97])pavement(s*(j*1.5+.75),.045,z,.93,4,0xfffaf4)
    }
    for(const z of [-6,-43]){
      const x=s*19.37
      box(x,.3,z,.23,9,.25,0x2c2649)
      box(x-s*2,9.3,z,4.2,.18,.27,0x8f8fb2)
      box(x-s*3.2,9.1,z,2.2,.32,.66,0xffecbe)
      G.front(x-s*3,5,z+.4,10,9,0xffb776,'glow')
      G.pavement(x-s*4,.34,z,15,22,0x85606f,'glow')
    }
    for(const z of [-1,-66]){
      const x=s*17.7
      box(x,.05,z,.27,7,.27,0x25203c)
      box(x-5*s,7,z,10.2,.19,.22,0x262640)
      box(x-8*s,5.3,z,.87,2,.6,0x121632)
      front(x-8*s,5.5,z+.34,.55,.55,0x28feba,'lamp')
      if(z===-66){
        box(x-3.5*s,7.11,z,7.1,2.05,.19,0x24303b)
        front(x-3.5*s,7.16,z+.14,7,1.95,0xffffff,'sign'+chunk)
      }
      G.front(x-8*s,4,z+.42,4,4,0x18fff9,'glow')
    }
    // Groups of commuters at the crosswalks.
    for(let i=0;i<7;i++){
      const x=s*(20+(i%4)*2.6+rand()*1.5),z=i<3?-rand()*4:-64-rand()*4
      const jacket=[0x2f4659,0x933537,0x9a8265,0x21252c][i%4]
      pavement(x,.32,z,.85,.64,0x484341)
      for(const dir of [-1,1])box(x+dir*.13,.32,z,.16,.77,.27,0x272d38)
      box(x,1.09,z,.4,.75,.35,jacket)
      for(const dir of [-1,1])box(x+dir*.28,1.03,z,.13,.67,.24,jacket)
      box(x,2.11,z,.32,.11,.33,0x33251e)
      box(x,1.84,z,.31,.35,.32,0xb98261,0x80543e,0x302420)
    }
    for(let j=0;j<5;j++){
      const x=s*(23+rand()*3),z=-8-j*13
      const h=4+rand()*2.4,r=2+rand()*1.3
      box(x,.34,z,3.5,.33,3.5,0x5a5b58,0x61605d,0x3b2c25)
      box(x,.5,z,.48,h,.48,0x473c2f)
      const autumn=rand()<.32
      const strip=autumn?[0x313923,0x646534,0x8a922d,0xa6a038,0xd7c559]:[0x1d322a,0x325332,0x468240,0x53903d,0x97bd52]
      // Shared ring vertices avoid cracks where the irregular facets meet.
      const equator=[],shoulder=[]
      for(let k=0;k<9;k++){
        const a=k*Math.PI*2/9, radius=r*(.86+rand()*.26)
        const dx=Math.cos(a)*radius,dz=Math.sin(a)*radius
        equator.push([x+dx,h+r*(.08+.19*rand()),z+dz])
        shoulder.push([x+dx*.72,h+r*(.76+.13*rand()),z+dz*.72])
      }
      for(let k=0;k<9;k++){
        const m=(k+1)%9
        const a=equator[k],b=equator[m],q=shoulder[k],t=shoulder[m]
        quad([x,h-.65*r,z],a,b,b,strip[0],'leaves',strip[1+k%2])
        quad(a,b,t,q,strip[k<4?2:1],'leaves',strip[2+k%2])
        quad(q,t,[x,h+1.15*r,z],[x,h+1.15*r,z],strip[3],'leaves',strip[4])
      }
    }
  }
}

// Toronto alone has a pair of live streetcar tracks. Keep these quads in
// their own mesh so switching cities never rebuilds the static blocks.
function tracks({pavement,quad,box}){
  for(const s of [-1,1]){
    const x=s*3.2
    for(const rail of [x-.87,x+.87]){
      pavement(rail,.08,-50,.32,100,0x252e35)
      pavement(rail,.09,-50,.13,100,0xcccdca)
    }
    quad([x-.04,6,0],[x+.04,6,0],[x+.04,6,-100],[x-.04,6,-100],0x3a3840)
    for(const z of [-10,-57]){
      box(19.7*s,.31,z,.18,7.1,.18,0x353842)
      quad([0,6,z],[19.7*s,7.2,z],[19.7*s,7.27,z],[0,6.07,z],0x383640)
    }
  }
}

function transit({pavement,front,side,box,quad},x,z,tram){
  const w=3.52,h=3.82,half=tram?15.8:7.76
  const body=tram?'tram':'fleet',n=tram?5:1
  const nose=z+half
  pavement(x,.15,z,w+.68,2*half+.8,0x282e38)
  if(tram)box(x,.47,z,w-.49,h-.58,half*1.8,0x31353a)
  for(let i=0;i<n;i++){
    const length=2*half/n,zz=nose-length*(i+.5),d=length-(tram?.37:0)
    box(x,.31,zz,w,h-.31,d,0xf1f2ee,0x30343c,0xdde0dd)
    for(const s of [-1,1]){
      side(x+s*(w/2+.02),.32,zz,d*s,h-.32,0xffffff,body)
      for(const offset of [-.32,.32]){
        box(x+s*(w/2-.14),.06,zz+d*offset,.38,.85,.96,0x151822)
        side(x+s*(w/2+.07),.31,zz+d*offset,.43,.43,0x7c8592)
      }
    }
    pavement(x,h+.03,zz,w,d,0xffffff,'paint')
    box(x,h+.04,zz,2.99,.18,d-.98,0x89929c,0x9096a2,0xd3d6dc)
    if(i===0)pavement(x,h+.25,zz,2.83,tram?2.6:4.3,0xffffff,tram?'line3':'line2')
    else pavement(x,h+.25,zz,2.24,d*.51,0x939998,'drain')
  }
  // Route boxes face the chase camera on both incoming and outgoing vehicles.
  if(tram){
    // A sloped windscreen and a swept-back nose distinguish the streetcar
    // from the squared-off buses, even when approaching at street level.
    quad([x-w/2,.31,nose],[x+w/2,.31,nose],[x+w/2,1.35,nose+.88],[x-w/2,1.35,nose+.88],0xffffff,'paint')
    quad([x-w/2,1.35,nose+.88],[x+w/2,1.35,nose+.88],[x+w/2,3.75,nose+.01],[x-w/2,3.75,nose+.01],0x0a1725,'flat',0x50758c)
    for(const s of [-1,1]){
      const xx=x+s*w/2
      quad([xx,.31,nose-.22],[xx,1.35,nose+.88],[xx,3.75,nose],[xx,3.75,nose-.22],0xcd2026)
    }
  }else{
    front(x,.33,nose+.02,w,1,0xffffff,'paint')
    front(x,1.39,nose+.04,w-.14,2.36,0x121c2c)
    front(x,1.52,nose+.08,w-.39,1.46,0x1a273b,'flat',0x718495)
    front(x,1.49,nose+.1,.09,1.51,0x17243a)
    front(x,.43,nose+.09,w,.14,0x282c34)
  }
  front(x,3.02,nose+(tram?.29:.08),w-.28,.71,0xffffff,tram?'line1':'line0')
  for(const s of [-1,1]){
    front(x+s*1.27,.77,nose+(tram?.66:.08),.57,.26,x>0?0xff3344:0xfffcd6,'lamp')
    box(x+s*1.86,2.54,nose-.45,.34,.56,.26,0x23262c)
  }
  if(tram){
    // A hinged pantograph touches the wire above the second section.
    for(const s of [-1,1]){
      const xx=x+s*.51
      quad([xx,4.01,z+4],[xx,5.22,z+7],[xx,5.33,z+7],[xx,4.25,z+4],0x272e35)
      quad([xx,5.22,z+7],[xx,5.9,z+5],[xx,6,z+5],[xx,5.33,z+7],0x262d35)
    }
    box(x,5.9,z+5,2.3,.12,.18,0x20262c)
  }
}

function traffic(B,G,s,rand,chunk,tram){
  const {box,front,pavement,quad}=B
  for(let i=0;i<5;i++){
    const z=-12-i*18+rand()*6
    if(i===0&&(chunk+(s<0?1:0))%2===0){
      transit(B,s*15,-11,false)
      continue
    }
    const lane=tram?(1+Math.floor(rand()*2)):Math.floor(rand()*3)
    const x=s*(3+6*lane)
    const yellow=rand()<.25
    const color=yellow?0xffbb33:[0xc52229,0x2a4f86,0xf5f2ed,0x20283a][Math.floor(rand()*4)]
    pavement(x,.07,z,2.96,6.3,0x26262b)
    box(x,.18,z,2.38,.81,5.2,color,0x34373d,color)
    box(x,.99,z,2.32,.26,4.05,color,color,color)
    for(const dir of [-1,1]){
      quad([x-1.19,.99,z+dir*2.6],[x+1.19,.99,z+dir*2.6],[x+1.16,1.25,z+dir*2.025],[x-1.16,1.25,z+dir*2.025],color)
    }
    pavement(x,2.09,z,2,1.97,color)
    if(yellow)box(x,2.1,z,1.16,.37,.5,0xffec9a)
    for(const side of [-1,1]){
      const b=z+side*1.83,t=z+side*.98,a=x+1.15*side,u=x+side
      quad([x-1.15,1.25,b],[x+1.15,1.25,b],[x+1,2.09,t],[x-1,2.09,t],0x18232e,'flat',0x788e9c)
      quad([a,1.25,z+1.83],[a,1.25,z-1.83],[u,2.09,z-.98],[u,2.09,z+.98],0x161b2b,'flat',0x354859)
      for(const zz of [-1.55,1.55])box(a,0,z+zz,.3,.68,.84,0x15142e)
      front(x+.74*side,.68,z+2.65,.68,.28,s===1?0xff153a:0xfffcca,'lamp')
      G.front(x+.74*side,-.9,z+2.76,3.6,3.4,s===1?0xff1d3e:0xffeda9,'glow')
    }
    front(x,.56,z+2.64,1,.34,0x20232a)
    front(x,.55,z+2.67,.58,.22,0xffe6aa)
    front(x,.33,z+2.65,2.4,.12,0x22262a)
    if(yellow)front(x,2.15,z+.28,.94,.21,0x26262e)
    G.pavement(x,.09,z-4*s,5,12,0xd6b483,'glow')
  }
}

// The sun projects the east row of towers across the road. Their repeated
// footprints and per-block heights give moving cars and walls the same
// shadow boundaries without a shadow camera, render target or extra passes.
function lightCity(mat,glow,heights,reflection){
  const ambient={value:new THREE.Vector3()},sun={value:new THREE.Vector3()}
  const twilight={value:0}
  mat.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,reflection.uniforms,{ambient,sun,twilight,heights:{value:heights}})
    shader.vertexShader='varying vec3 avenue;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\n avenue=(modelMatrix*vec4(position,1.)).xyz;'
    )
    shader.fragmentShader=`
      ${roadShader}
      ${glassShader}
      varying vec3 avenue;
      uniform vec3 ambient, sun;
      uniform float twilight;
      uniform vec2 heights[10];
    `+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      if(underStreet&&avenue.y<.4)discard;
      float reach=max(0.,32.-avenue.x);
      float projection=mod(-avenue.z+reach*.85,1000.);
      float parcel=mod(projection,100.);
      vec2 towers=heights[min(9,int(projection*.01))];
      float roof=parcel<27.?towers.x:parcel>=29.&&parcel<68.?towers.y:0.;
      float ray=avenue.y+reach*mix(1.48,.56,twilight);
      float visible=smoothstep(-.36,.36,ray-roof);
      float exposure=.76+.24*smoothstep(0.,52.,avenue.y);
      vec3 base=diffuseColor.rgb;
      vec3 color=base*(ambient*exposure+sun*visible);
      // Only windows and electric signs carry an emission marker.
      float marker=1.-diffuseColor.a;
      if(marker>.04){
        if(vMapUv.y>.625){
          vec3 glow=mix(vec3(.17,.42,.88),vec3(1.,.61,.23),smoothstep(.45,.75,marker));
          color+=glow*twilight*marker*.91;
        }else{
          color+=base*(.46+.58*twilight)*min(1.,marker*5.);
        }
      }
      // Glass catches the sky at grazing angles. Deep shade retains the
      // diagonal halftone and cool ink of the printed streets.
      vec3 look=normalize(cameraPosition-avenue);
      vec3 wall=normalize(cross(dFdx(avenue),dFdy(avenue)));
      float rim=pow(1.-abs(dot(look,wall)),3.);
      if(marker>.04 && vMapUv.y>.625){
        float horizon=smoothstep(-.25,.34,-look.y);
        color+=mix(vec3(.10,.18,.33),vec3(.48,.73,1.),horizon)
          *(.08+.49*rim)*marker*(1.-twilight);
      }
      if(!underStreet && avenue.y<.021 && avenue.y>.01){
        color=wetRoad(color,avenue,twilight,(base.g-.09)*6.);
      }
      if(!underStreet && vMapUv.y>.625 && abs(wall.y)<.1 && base.b>base.r*1.16){
        vec3 glass=glassView(avenue,wall,look,twilight);
        color=mix(color,glass,(.22+.39*rim)*(1.-marker));
      }
      float floorBounce=1.-smoothstep(0.,10.,avenue.y);
      color*=1.-.25*floorBounce*smoothstep(23.,33.,abs(avenue.x));
      vec2 dots=mat2(.8,.6,-.6,.8)*gl_FragCoord.xy/5.;
      float ink=1.-smoothstep(.16,.32,length(fract(dots)-.5));
      color*=1.-ink*(1.-visible)*.165;
      diffuseColor.rgb=color;
    `)
  }
  return mode=>{
    const night=mode==='night',sunset=mode==='sunset'
    if(night){
      ambient.value.set(.066,.097,.24)
      sun.value.set(.012,.027,.12)
    }else if(sunset){
      ambient.value.set(.56,.26,.41)
      sun.value.set(1.75,.49,.13)
    }else{
      ambient.value.set(.49,.57,.71)
      sun.value.set(.96,.67,.39)
    }
    twilight.value=night?1:sunset?.52:0
    glow.opacity=night?.67:sunset?.28:0
    glow.visible=night||sunset
  }
}

function cityRandom(){
  let seed=7858
  return ()=>{
    seed=(Math.imul(1664525,seed)+1013904223)>>>0
    return seed/4294967296
  }
}

export function createCity(scene,reflection) {
  const rand=cityRandom()
  const {map,tiles:uv,paint}=makeAtlas(rand)
  const mat=new THREE.MeshBasicMaterial({map,vertexColors:true,side:THREE.DoubleSide,toneMapped:false})
  const glow=new THREE.MeshBasicMaterial({
    map,vertexColors:true,side:THREE.DoubleSide,toneMapped:false,fog:false,
    transparent:true,opacity:.5,depthWrite:false,blending:THREE.AdditiveBlending
  })
  glow.forceSinglePass=true
  // Fade additive lamps before their parent buildings dissolve into fog.
  glow.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      vColor*=1.-smoothstep(95.,300.,-mvPosition.z);
    `)
  }
  const count=10,blocks=[],heights=new Float32Array(count*2)
  const torontoOnly=[]
  let district=districts.toronto
  function setCity(city) {
    const next=Object.hasOwn(districts,city)?districts[city]:districts.toronto
    if(district===next)return
    district=next
    paint(next)
    if(next===districts.nyc&&!locals.some(l=>l.image)){
      loadLocals().then(()=>{if(district===next)paint(next)})
    }
    for(const part of torontoOnly)part.visible=next===districts.toronto
  }
  function addRail(group,build){
    const rail=batch(uv,mat)
    build(rail)
    const mesh=rail.mesh()
    torontoOnly.push(mesh)
    group.add(mesh)
  }
  for(let i=0;i<count;i++) {
    const B=batch(uv,mat),G=batch(uv,glow)
    street(B,G,rand,i);architecture(B,G,rand,i,heights)
    const group=new THREE.Group()
    group.add(B.mesh(),G.mesh())
    addRail(group,tracks)
    scene.add(group)
    blocks.push(group)
  }
  const cars=[]
  for(const s of [-1,1]){
    for(let i=0;i<count;i++){
      const B=batch(uv,mat),G=batch(uv,glow)
      const tram=i%3===(s===1?1:0)
      traffic(B,G,s,rand,i,tram)
      const group=new THREE.Group()
      group.add(B.mesh(),G.mesh())
      if(tram)addRail(group,rail=>transit(rail,s*3.2,-46,true))
      scene.add(group)
      cars.push(group)
    }
  }
  function position(group,z,distance) {
    const ahead=-z-distance
    group.position.z=z
    group.visible=ahead>-140&&ahead<530
    group.children[1].visible=ahead<310
  }
  function update(distanceMeters,seconds) {
    // Keep two blocks behind the camera, even on a restart or replay.
    const start=Math.floor(distanceMeters/100)-2
    for(let j=0;j<count;j++){
      const n=start+j
      position(blocks[(n%count+count)%count],-100*n,distanceMeters)
      for(let k=0;k<2;k++){
        const shift=seconds*(k===0?-13:16)
        const i=Math.floor((distanceMeters-shift)/100)+j-2
        position(cars[k*count+(i%count+count)%count],-100*i-shift,distanceMeters)
      }
    }
  }
  for(const group of [...blocks,...cars])for(const mesh of group.children)mesh.layers.enable(1)
  const setLight=lightCity(mat,glow,heights,reflection)
  setLight('day')
  update(0,0)
  return {update,setLight,setCity}
}
