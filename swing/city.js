import * as THREE from '../assets/vendor/three.module.min.js'

// The city is drawn as a print. Its shadows, reflected sky and illuminated
// windows share one sRGB atlas so that each whole block is one draw call.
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
function makeSky(scene,rand) {
  const c=canvas(4096,2048),w=4096
  rect(c,gradient(c,1110,'#271d62','#403999','#7557cb','#ff8db7','#ffcb92'),0,0,w,2048)
  for(let i=0;i<1600;i++)rect(c,'#fff8f480',rand()*w,rand()*740,rand()*2.5,1.5)
  // Horizontally torn clouds and their sunlit edges.
  for(let i=0;i<160;i++){
    const x=rand()*w,y=500+rand()*460,a=rand()*220+35,b=rand()*21+3
    poly(c,'#ab4ca942',x,y,x+a*.36,y-b*.34,x+a*.6,y-b,x+a*.72,y-b*.45,x+a,y+2)
    poly(c,'#ffd4c275',x,y,x+a*.63,y+3,x+a,y+2)
  }
  const sx=3036,sy=881
  halo(c,sx,sy,360,'#ffaf5c')
  halo(c,sx,sy,144,'#fff29f')
  c.fillStyle='#fffcd6'
  c.beginPath();c.arc(sx,sy,57,0,Math.PI*2);c.fill()
  for(let i=0;i<4;i++)rect(c,'#ffbe92',sx-61,sy+14+i*10,122,i+1)
  for(let j=0;j<3;j++){
    const color=['#d181ad','#a668b3','#805ca3'][j]
    for(let x=0;x<w;){
      const dx=6+rand()*30,y=925+j*41+rand()*80
      rect(c,color,x,y,dx,1240-y)
      if(rand()>.47){
        rect(c,color,x+dx*.25,y-12,dx*.5,18)
        rect(c,color,x+dx*.45,y-27,1.5,30)
      }
      for(let k=0;k<9;k++)rect(c,'#ffdfc475',x+rand()*dx,y+rand()*90,2,1)
      x+=dx*.9
    }
  }
  rect(c,'#805ca3',0,1210,w,840)
  const sky=new THREE.Mesh(new THREE.SphereGeometry(1,80,42),new THREE.ShaderMaterial({
    side:THREE.BackSide, depthWrite:false, uniforms:{dome:{value:texture(c)}},
    vertexShader:`varying vec2 st;
      void main(){st=uv; vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=p.xyww;}`,
    fragmentShader:`uniform sampler2D dome; varying vec2 st;
      void main(){gl_FragColor=texture2D(dome,st);
      #include <colorspace_fragment>
      }`
  }))
  sky.material.addEventListener('dispose',()=>sky.material.uniforms.dome.value.dispose())
  sky.frustumCulled=false;sky.renderOrder=-100
  scene.add(sky)
}

function makeAtlas(rand){
  const c=canvas(2048,2048),tiles={}
  function tile(name,x,y,w,h,fill) {
    c.save();c.translate(x*256,y*256);c.beginPath();c.rect(0,0,w,h);c.clip()
    rect(c,fill,0,0,w,h)
    const a=x*256,b=y*256
    tiles[name]=[(a+3)/2048,1-(b+h-3)/2048,(a+w-3)/2048,1-(b+3)/2048]
  }
  // Each style has a different mullion rhythm, spandrel and interior light.
  const styles=[
    ['#508bcb','#153264','#14234a','#87c3fd',8,26],
    ['#ce8a96','#473663','#242454','#ffb295',7,29],
    ['#5964a6','#272348','#0e1b44','#6997d7',11,24],
    ['#984872','#3e2045','#231537','#ef9e8d',6,24],
    ['#4e6299','#191b45','#121842','#98a3e1',8,26],
    ['#d2b0b6','#355189','#162856','#ffac87',10,27],
    ['#8c70ba','#262761','#16173e','#e383ba',9,25],
    ['#4988a1','#103158','#101a39','#72d6fc',8,27]
  ]
  styles.forEach(([top,wall,glass,edge,n,m],i)=>{
    tile('f'+i,i,0,256,768,gradient(c,768,top,wall,'#151639'))
    const dx=256/n,dy=768/m
    for(let j=0;j<m;j++){
      const busy=rand()<.17
      for(let k=0;k<n;k++){
        const x=k*dx,y=j*dy,t=i%3===0?5:2
        const lit=rand()<(busy?.55:.095)
        const col=lit?(rand()>.54?(rand()>.45?'#ffdf9e':'#f8a880'):(rand()>.5?'#8deaff':'#4a91fc')):glass
        c.globalAlpha=lit?.9:.5+rand()*.42
        rect(c,col,x+t,y+3,dx-t-2,dy-(i%2?10:4))
        c.globalAlpha=1
        rect(c,'#060a3080',x+t,y+2,dx-t-2,3)
        if(i%2)rect(c,'#0f113488',x+dx*.5,y+3,2,dy-9)
        if(rand()<.48)rect(c,'#829dff38',x+t,y+9,dx-2-t,3)
        if(lit)rect(c,'#19123596',x+t,y+dy*.31,dx-t-2,2)
        if(!(i%2))rect(c,edge+'69',x,y,1.5,dy)
      }
      if(j%4===0)rect(c,'#0d1437af',0,j*dy,256,3)
    }
    if(!(i%2)){
      poly(c,'#9fd6ff24',0,40,256,330,256,438,0,148)
      poly(c,'#9fd6ff19',0,177,256,467,256,494,0,204)
    }
    c.restore()
  })
  const ads=[
    ['BOLT','#ff1359','#990442','#ffec55'],['JUMP','#00e9ee','#0056b3','#fbffab'],
    ['ECHO','#fc7716','#f21648','#ffffeb'],['LUNA','#b636ff','#5f21bc','#70fff4'],
    ['RUSH','#ff2250','#ae053d','#ffe03d'],['NOVA','#0065ed','#021855','#42ebff'],
    ['BEAT','#9742ff','#3724b8','#ff8eb1'],['JET!','#fca500','#de1760','#fff13d']
  ]
  ads.forEach(([name,hi,low,accent],i)=>{
    const vert=i<4,w=vert?256:512,h=vert?768:256
    tile('ad'+i,vert?i:(i%2)*2,vert?3:6+Math.floor((i-4)/2),w,h,gradient(c,h,hi,low))
    for(let k=0;k<14;k++){
      const x=rand()*w,y=rand()*h
      poly(c,'#ffffff35',x-80,y+21,x+80,y-21,x,y+5)
    }
    for(let y=0;y<h;y+=14)for(let x=0;x<w;x+=14)rect(c,'#ffffff28',x,y,5,5)
    c.strokeStyle=accent;c.lineWidth=6;c.strokeRect(12,12,w-24,h-24)
    c.textAlign='center';c.textBaseline='middle'
    const title=(s,x,y,size,width)=>{
      c.save();c.translate(x,y);c.transform(1,-.075,-.12,1,0,0)
      c.font='1000 '+size+'px Arial, sans-serif'
      c.lineWidth=12;c.strokeStyle=low;c.strokeText(s,5,7,width)
      c.fillStyle=accent;c.fillText(s,0,5,width)
      c.fillStyle='#fffeef';c.fillText(s,-3,-3,width)
      c.restore()
    }
    if(vert){
      for(let j=0;j<4;j++)title(name[j],123,177+j*148,176,166)
      for(const y of [49,693])for(let j=0;j<3;j++){
        const x=42+j*61;poly(c,accent,x,y+20,x+14,y,x+47,y,x+33,y+20)
      }
    }else{
      c.fillStyle=accent;c.beginPath();c.arc(299,128,99,0,Math.PI*2);c.fill()
      poly(c,low,180,37,360,38,246,106,361,106,134,226,225,138,154,138)
      title(name,249,135,158,423)
    }
    c.restore()
  })
  tile('road',4,6,512,512,'#172144')
  for(let i=0;i<48;i++){
    const x=rand()*512
    rect(c,i%2?'#030c2519':'#7983bb0c',x,0,rand()*28,512)
  }
  for(let i=0;i<16000;i++)rect(c,'#889cc428',rand()*512,rand()*512,rand()*2,rand()*5)
  for(let i=0;i<4;i++)halo(c,i%2?0:512,rand()*512,180,i%2?'#0b428e':'#711c64')
  c.restore()
  tile('glow',6,6,256,256,'black')
  halo(c,128,128,125,'#ffffff'); c.restore()
  tile('roof',7,6,256,256,'#666595')
  for(let x=0;x<256;x+=32){
    rect(c,'#393657',x,0,2,256);rect(c,'#32334d',0,x,256,2)
  }
  rect(c,'#2b2d55',14,14,228,9);rect(c,'#bbb1c5',14,226,228,5)
  c.restore()
  tile('flat',6,7,256,256,'white');c.restore()
  // A clock occupies the last square of the atlas.
  tile('clock',7,7,256,256,'#2e1b5d')
  for(const [r,col] of [[123,'#fc4664'],[113,'#fff0bc'],[105,'#422576']]) {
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
  return [texture(c),tiles]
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

function architecture(B,G,rand,chunk){
  const {box,front,side,pavement,quad}=B
  const pick=a=>a[Math.floor(rand()*a.length)]
  const light=[0xff3165,0x56f6ff,0xff994e,0xd350ff,0xff3165,0x187bff,0xf94bbc,0xff7d00]
  for(const s of [-1,1]) {
    // Each parcel has a lower frontage, a tall anchor tower, and outlying
    // blocks glimpsed beyond it when turning or flying above the roofs.
    function tower(edge,start,w,d,h,quality){
      const a=edge*s,b=(edge+w)*s,x=(a+b)/2,z=-start-d/2
      const style=Math.floor(rand()*8),lit=light[(style+chunk)%8]
      const brick=(style%2===1)
      const south=pick([0xffc3a6,0xf79299,0xffdfc9,0xffebd5])
      const high=s===1?0xffcfdd:0x8baef2
      const roof=pick([0xb48499,0xce8d83,0x8885b1,0xa8adde])
      const wall=(quality===0?0x594b89:0x898ac3)
      const tex='f'+style
      const levels=Math.max(1,Math.round(h/88))
      for(let j=0;j<levels;j++){
        const t=h/levels,y=t*j
        front(x,y,-start,w,t,j===0?wall:0xd999a8,tex,j===levels-1?south:0xd999a8)
        front(x,y,-start-d,w,t,0x6664a1,tex,0x8187bb)
        side(a,y,z,d,t,j===0?wall:0x999bde,tex,j===levels-1?high:0x999bde)
        side(b,y,z,d,t,0x666ca2,tex,0x8290ca)
      }
      pavement(x,h,z,w,d,roof,'roof')
      if(!quality)return
      // Stone piers, horizontal floor bands, and a lit parapet stand
      // proud of the wall, especially visible in the approach to a roof.
      const trim=brick?0xa8667c:0x514c81
      if(quality>1){
        for(let i=0;i<=4;i++){
          const zz=-start-.4-(d-.8)*i/4
          const xx=a+s*(.4+(w-.8)*i/4)
          box(a,0,zz,.85,h+.6,.85,trim,brick?0x573457:0x30395f,south)
          front(xx,0,-start+.11,.65,h,0x463459,'flat',trim)
          if(i===0||i===4){
            const q=12+rand()*(h*.58)
            side(a-s*.47,q,zz,.36,h-q,lit)
            front(a-s*.42,q,zz+.45,.23,h-q,lit)
          }
        }
        for(let j=12;j<h-2;j+=brick?20:32){
          box(x,j,z,w+.64,1,d+.64,trim,0x252950,0x8d7697)
          side(a-.36*s,j+.62,z,d,.22,s===1?0xef8675:0x4896e5)
        }
        if((style===2 || style===6) && start>0){
          const xx=a-s*.56
          for(let j=12;j<h-33;j+=32){
            const p=z-d*.47,q=z+d*.47
            for(const [u,v] of [[p,q],[q,p]]){
              quad([xx,j,u],[xx,j+1.4,u],[xx,j+33,v],[xx,j+31.6,v],0x454971,'flat',0x859fce)
            }
          }
        }
        side(a-.56*s,0,z,d,7,0x192145)
        for(let j=0;j<d-3;j+=4)side(a-.58*s,.6,-start-j-2,3.6,4.2,rand()>.5?0x6c8cca:0xb78391)
        side(a-.6*s,5.6,z,d,.78,lit)
      }
      box(x,h-1,z,w+.9,1.2,d+.9,trim,0x252950,roof)
      pavement(x,h+.21,z,w-1,d-1,0xc9bdd7,'roof')
      const crown=3+rand()*12
      box(x,h+.21,z,w*.55,crown,d*.48,0x5c4976,0x2b2d55,roof)
      if(quality>1){
        front(x,h+crown-1,z+d*.24+.1,w*.48,.55,lit)
        side(x-s*(w*.275+.1),h+crown-1,z,d*.45,.55,lit)
        for(let j=0;j<3;j++){
          const xx=a+s*(5+j*5),zz=-start-3
          box(xx,h+.21,zz,3.5,2.1,3,0x604162,0x3e355a,0xe4b0a7)
          pavement(xx,h+2.33,zz,2.4,2.4,0x644c6c)
        }
        if(rand()<.65){
          const mast=h+crown,hh=7+rand()*17
          box(x,mast,z,1.6,hh*.36,1.6,0x514673)
          box(x,mast,z,.43,hh,.43,0x37314f)
          box(x-.2,mast+hh*.59,z,4,.5,.5,0x574578)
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
      const label=(chunk*3+(s>0?1:3)+(start===0?1:0))%4
      const y=(start===0?16:11)+rand()*Math.min(36,h*.32)
      const height=Math.min(37+rand()*21,h-y-2)
      if(height>22&&!park&&(chunk!==7||s>0)){
        const q=height*.28
        const xx=s*(27.7+q*.5)
        box(xx,y-.5,-start+.67,q+1,height+1,1.2,0x18112f,0x222140,0xf3a3b9)
        front(xx,y,-start+1.34,q,height,0xffffff,'ad'+label)
        side(xx-s*(q/2+.56),y,-start+.67,1.2,height,light[label])
        G.front(xx,y-height*.3,-start+1.5,q*3.5,height*1.6,light[label],'glow')
        G.side(a-s*.98,y-height*.25,-start-2,35,height*1.5,light[label],'glow')
      }
      if(rand()>.21&&!park){
        const ww=23+rand()*6, hh=ww*.5
        const yy=start===0?h+1:9, cx=a+s*(w*.45)
        const sign=4+Math.floor(rand()*4)
        box(cx,yy-1,-start+1.5,ww+2,hh+2,1.3,0x160d34,0x18234f,0xe76caa)
        front(cx,yy,-start+2.25,ww,hh,0xffffff,'ad'+sign)
        G.front(cx,yy-hh,-start+2.35,ww*1.8,hh*3,light[sign],'glow')
      }
      const billboard=start===0?15:Math.min(86,h-22)
      if(rand()>.27&&!park){
        const zz=z-d*.32,AA=a-s*1,Bb=a-s*5
        const l=s>0?AA:Bb,r=s>0?Bb:AA,u=s>0?zz:zz+19,v=s>0?zz+19:zz
        quad([l,billboard,u],[r,billboard,v],[r,billboard+10,v],[l,billboard+10,u],0xffffff,'ad'+(4+label))
        G.side(Bb,billboard-7,z,37,25,light[4+label],'glow')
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
          quad(a,b,[xx,ht+4,zz],[xx,ht+4,zz],i%2?0x942952:0xac3441,'flat',0xffaa58)
          quad([xx,ht-6,zz],a,b,b,0x491c54,'flat',0xa3474d)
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

function street(B,G,rand) {
  const {pavement,box,front,quad}=B
  pavement(0,0,-50,620,100,0x121431)
  pavement(0,.017,-50,37,100,0xe1e8ff,'road')
  pavement(-123,.018,-84,209,32,0x26315c)
  pavement(123,.018,-84,209,32,0x26315c)
  for(const s of [-1,1]) {
    for(let j=0;j<20;j++){
      const x=s*(27+8*j)
      for(const z of [-90,-78])pavement(x,.074,z,4,.24,0xbbaac9)
      if(j<10)pavement(22*s,.075,-70.5-j*3,4,1.45,0xc3bfcb)
    }
    pavement(s*113,.073,-84,174,.37,0xf1ad69)
    for(let i=0;i<4;i++){
      const x=s*(29+8*i)
      box(x,.15,-74,5,1,2.4,i%2?0x523b68:0x3c2848,0x343654,i%2?0xe84062:0x444a83)
      box(x,1.15,-74,3,1,2.25,0x30204c,0x272146,0x917aa3)
    }
    pavement(s*120,.02,-34,198,69,0x3e4165)
    box(s*25,.028,-34,13,.26,68,0x44456b,0x4d5480,0x535983)
    pavement(s*18.75,.3,-34,.36,68,0xbba9bb)
    pavement(s*16,.042,-34,.2,66,0x909bbb)
    pavement(s*.29,.043,-34,.17,62,0xffbb55)
    pavement(s*25,.306,-34,.09,67,0x363857)
    for(let j=0;j<12;j++){
      pavement(s*25,.31,-j*5.6-1,12.4,.07,0x343453)
      for(const x of [5.3,10.7])pavement(x*s,.04,-j*5.4-3,.17,2.93,0x99adce)
      for(const z of [-70,-97]){
        if(j<6)pavement(s*(j*3+1.5),.045,z,1.84,4,0xbcbbcc)
      }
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
      front(x-8*s,5.5,z+.34,.55,.55,0x28feba)
      G.front(x-8*s,4,z+.42,4,4,0x18fff9,'glow')
    }
    for(let j=0;j<7;j++){
      const x=s*(23+rand()*3),z=-5-j*9.5
      const h=4+rand()*3,r=2.3+rand()*1.8
      box(x,.34,z,3.5,.33,3.5,0x2c2850,0x41385e,0x242341)
      box(x,.5,z,.48,h,.48,0x432540)
      const autumn=rand()<.52
      const strip=autumn?[0x74243e,0xbd393f,0xe84c30,0xff9740,0xffcf6a]:[0x331a46,0x7e2853,0xb72f61,0xdf436a,0xff8971]
      // Faceted crowns have a broad lit top and undersides in cool shadow.
      for(let k=0;k<8;k++){
        function point(i,v,y){
          const a=i*Math.PI*.25
          return [x+Math.cos(a)*r*v,h+y*r,z+Math.sin(a)*r*v]
        }
        const a=point(k,1,.1+k%2*.2),b=point(k+1,1,.1+(k+1)%2*.2)
        const q=point(k,.63,.83),t=point(k+1,.63,.83)
        quad([x,h-.7*r,z],a,b,b,strip[0],'flat',strip[1+k%2])
        quad(a,b,t,q,strip[k<4?2:1],'flat',strip[2+k%2])
        quad(q,t,[x,h+1.24*r,z],[x,h+1.24*r,z],strip[3],'flat',strip[4])
      }
    }
  }
}

function traffic(B,G,s,rand){
  const {box,front,pavement,quad}=B
  for(let i=0;i<5;i++){
    const x=s*(2.6+5.35*Math.floor(rand()*3)),z=-12-i*18+rand()*6
    const yellow=rand()<.25
    const color=yellow?0xffbb33:[0xbd3560,0x4664a8,0xf5f2de,0x1d2855][Math.floor(rand()*4)]
    pavement(x,.07,z,2.96,6.8,0x0c1026)
    box(x,.18,z,2.4,1.07,5.2,color,0x372744,color)
    pavement(x,2.09,z,2,1.97,color)
    if(yellow)box(x,2.1,z,1.16,.37,.5,0xffec9a)
    for(const side of [-1,1]){
      const b=z+side*1.83,t=z+side*.98,a=x+1.15*side,u=x+side
      quad([x-1.15,1.25,b],[x+1.15,1.25,b],[x+1,2.09,t],[x-1,2.09,t],0x182542,'flat',0x617ec8)
      quad([a,1.25,z+1.83],[a,1.25,z-1.83],[u,2.09,z-.98],[u,2.09,z+.98],0x161335,'flat',0x384178)
      for(const zz of [-1.55,1.55])box(a,0,z+zz,.3,.68,.84,0x15142e)
      front(x+.74*side,.68,z+2.65,.68,.28,s===1?0xff153a:0xfffcca)
      G.front(x+.74*side,-.9,z+2.76,3.6,3.4,s===1?0xff1d3e:0xffeda9,'glow')
    }
    G.pavement(x,.09,z-4*s,5,12,0xd6b483,'glow')
  }
}

export function createCity(scene) {
  let seed=7858
  function rand(){
    seed=(Math.imul(1664525,seed)+1013904223)>>>0
    return seed/4294967296
  }
  makeSky(scene,rand)
  const [map,uv]=makeAtlas(rand)
  const mat=new THREE.MeshBasicMaterial({map,vertexColors:true,side:THREE.DoubleSide,toneMapped:false})
  const glow=new THREE.MeshBasicMaterial({
    map,vertexColors:true,side:THREE.DoubleSide,toneMapped:false,fog:false,
    transparent:true,opacity:.5,depthWrite:false,blending:THREE.AdditiveBlending
  })
  glow.forceSinglePass=true
  const count=10, blocks=[]
  for(let i=0;i<count;i++) {
    const B=batch(uv,mat),G=batch(uv,glow)
    street(B,G,rand);architecture(B,G,rand,i)
    const group=new THREE.Group()
    group.add(B.mesh(),G.mesh())
    scene.add(group)
    blocks.push(group)
  }
  const cars=[]
  for(const s of [-1,1]){
    for(let i=0;i<count;i++){
      const B=batch(uv,mat),G=batch(uv,glow)
      traffic(B,G,s,rand)
      const group=new THREE.Group()
      group.add(B.mesh(),G.mesh())
      scene.add(group)
      cars.push(group)
    }
  }
  function update(distanceMeters,seconds) {
    // Keep two blocks behind the camera, even on a restart or replay.
    const start=Math.floor(distanceMeters/100)-2
    for(let j=0;j<count;j++){
      const n=start+j
      blocks[(n%count+count)%count].position.z=-100*n
      for(let k=0;k<2;k++){
        const shift=seconds*(k===0?-13:16)
        const i=Math.floor((distanceMeters-shift)/100)+j-2
        cars[k*count+(i%count+count)%count].position.z=-100*i-shift
      }
    }
  }
  update(0,0)
  return {update}
}
