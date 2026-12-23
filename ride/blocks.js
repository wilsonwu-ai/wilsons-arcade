import * as T from '../assets/vendor/three.module.min.js'
import {random} from './paint.js'

const colors=new Map()
function rgb(color){
  if(!colors.has(color))colors.set(color,new T.Color(color).toArray())
  return colors.get(color)
}
// A tile submits one mesh per material. Vertices have flat normals for hard edges.
export class Batch{
  constructor(materials){this.materials=materials;this.parts=new Map();this.lamps=[]}
  face(points,col,kind='solid',uv=[0,0,1,1]){
    if(!this.parts.has(kind))this.parts.set(kind,{p:[],colors:[],uv:[],index:[]})
    const part=this.parts.get(kind),base=part.p.length/3,color=rgb(col)
    for(const p of points){part.p.push(...p);part.colors.push(...color)}
    part.index.push(base,base+1,base+2)
    if(points.length===4)part.index.push(base,base+2,base+3)
    if(kind!=='solid'){
      const [x,y,u,v]=uv
      part.uv.push(x,y,u,y,u,v)
      if(points.length===4)part.uv.push(x,v)
    }
  }
  halo(point,color){
    this.face([point,point,point,point],color,'halo')
  }
  // Oriented horizontal rectangle and solid box in street coordinates.
  box(x,y,z,w,h,d,col,dx=1,dz=0){
    const f=(s,t,v)=>[x+s*w*dx-t*d*dz,v,z+s*w*dz+t*d*dx]
    const a=f(-.5,-.5,y),b=f(.5,-.5,y),c=f(.5,.5,y),e=f(-.5,.5,y)
    const A=f(-.5,-.5,y+h),B=f(.5,-.5,y+h),C=f(.5,.5,y+h),E=f(-.5,.5,y+h)
    this.face([A,E,C,B],col)
    if(!h)return
    this.face([a,A,B,b],col);this.face([b,B,C,c],col)
    this.face([c,C,E,e],col);this.face([e,E,A,a],col)
  }
  polygon(flat,y,col,kind='solid'){
    const loop=[]
    for(let j=0;j<flat.length;j+=2)loop.push(new T.Vector2(flat[j],flat[j+1]))
    for(const [a,b,c] of T.ShapeUtils.triangulateShape(loop,[])){
      const tri=[a,b,c].map(i=>[loop[i].x,y,loop[i].y])
      this.face(tri,col,kind)
      if(kind==='walk'){
        const uv=this.parts.get(kind).uv
        uv.splice(-6,6,...tri.flatMap(([x,,z])=>[x/8,z/8]))
      }
    }
  }
  finish(){
    const group=new T.Group()
    for(const [kind,p] of this.parts){
      const geo=new T.BufferGeometry()
      geo.setAttribute('position',new T.Float32BufferAttribute(p.p,3))
      geo.setAttribute('color',new T.Float32BufferAttribute(p.colors,3))
      if(p.uv.length)geo.setAttribute('uv',new T.Float32BufferAttribute(p.uv,2))
      geo.setIndex(p.index);geo.computeVertexNormals()
      const mesh=new T.Mesh(geo,this.materials[kind])
      if(!['walk','street','solid','pool'].includes(kind))mesh.layers.enable(1)
      mesh.castShadow=!['street','walk','pool','halo'].includes(kind)
      mesh.receiveShadow=true
      group.add(mesh)
    }
    return group
  }
}

const masonry=['brick','stone','loft']
const tint=[0xffffff,0xffefd6,0xeee5dc,0xffeeea,0xe4ecff]
const choose=(rand,arr)=>arr[Math.floor(rand()*arr.length)]
export function building(batch,row,detail){
  const [height,special,...p]=row,rand=random(p[0]*73+p[1]*47)
  const mirror=special===2||(!special&&height>50&&rand()<.55)
  const color=choose(rand,tint)
  const facade=mirror?'glass':choose(rand,masonry)
  let h=special===1?59:height
  for(let i=0;i<p.length;i+=2){
    const j=(i+2)%p.length,x=p[i],z=p[i+1],u=p[j],v=p[j+1],len=Math.hypot(u-x,v-z)
    if(len<.5)continue
    function wall(y,top,c,k,uv){
      batch.face([[x,y,z],[u,y,v],[u,top,v],[x,top,z]],c,k,uv)
    }
    const shop=detail&&h>6&&len>5
    wall(shop?4.3:0,h,color,facade,[0,0,Math.max(1,Math.round(len/2.4))/8,Math.round(h/3.3)/4])
    if(shop){
      const sign=Math.floor(rand()*4)
      wall(0,4.3,0xffffff,'shop',[Math.max(1,Math.round(len/16)),1-(sign+1)/4+.005,0,1-sign/4-.005])
      if(len>7&&rand()>.4)batch.box((x+u)/2,4.22,(z+v)/2,len,.18,1.45,0x40333a,(u-x)/len,(v-z)/len)
    }
    // Theatre District screens face outwards from the surveyed street walls.
    if(detail&&len>9&&h>18&&Math.hypot(x-1220,z+887)<225){
      const size=Math.min(len-.5,h-6,37)
      const screen=(offset,y)=>[x+((u-x)*offset+(v-z)*.49)/len,y,z+((v-z)*offset-(u-x)*.49)/len]
      const panel=Math.floor(rand()*4),left=(panel%2)*.5,top=1-Math.floor(panel/2)*.5
      batch.face([screen(0,5),screen(size,5),screen(size,size+5),screen(0,size+5)],0xffffff,'billboard',
        [left+.496,top-.496,left+.004,top-.004])
    }else if(detail&&len>13&&h>11&&Math.abs(x*13+v*11)%7<2){
      const width=Math.min(18,len-1,(h-5)*2.4)
      const point=(s,y)=>[(x+u)/2+((u-x)*s+(v-z)*.22)/len,y,(z+v)/2+((v-z)*s-(u-x)*.22)/len]
      const left=width/2,right=-left,top=5+width/2.4
      batch.face([point(left,5),point(right,5),point(right,top),point(left,top)],0xffffff,'union',
        batch.materials.banner(Math.round(x+3*v)))
    }
    if(detail&&!mirror)wall(h,h+.5,0x65554f)
  }
  batch.polygon(p,h,0x8a8079)
  if(special===1){
    for(const [top,w,d] of [[81,104,47],[109,73,40],[266,53,37],[300,44,32],[320,33,27],[338,18,16],[381,7,7],[443,1.8,1.8]]){
      const x=1208,z=171,dx=.875,dz=.484
      const pts=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>[x+(a*w*dx-b*d*dz)/2,z+(a*w*dz+b*d*dx)/2])
      for(let i=0;i<4;i++){
        const [a,b]=pts[i],[c,e]=pts[(i+1)%4]
        batch.face([[a,h,b],[c,h,e],[c,top,e],[a,top,b]],0xffedce,'stone',[0,0,(i%2?d:w)/19,(top-h)/14])
      }
      batch.polygon(pts.flat(),top,0xdac9b0);h=top
    }
  }else if(special===2){
    batch.box(-1111,h,4110,3,115,3,0xdce4ea)
  }else if(detail&&p.length>=8&&h>11&&h<65&&rand()>.64){
    let x=0,z=0
    for(let i=0;i<p.length;i+=2){x+=p[i]*2/p.length;z+=p[i+1]*2/p.length}
    batch.box(x,h,z,3,1.5,3,0x554036)
    for(let i=0;i<10;i++){
      const a=i*Math.PI/5,b=a+Math.PI/5
      const q=(rot,y)=>[x+2.1*Math.sin(rot),y,z+2.1*Math.cos(rot)]
      batch.face([q(a,h+1.5),q(b,h+1.5),q(b,h+6),q(a,h+6)],i%2?0x924e35:0x9a604b)
      batch.face([q(a,h+6),q(b,h+6),[x,h+7.6,z]],0x354151)
    }
  }
}

export function tree(batch,x,z,rand){
  const h=6+rand()*6,r=h*(.35+rand()*.14)
  const tint=choose(rand,[0xd6e4ab,0xffedac,0xc6e6c8,0xf0f1d2])
  for(const a of [.53,2.1]){
    const u=Math.sin(a)*r,v=Math.cos(a)*r
    batch.face([[x-u,0,z-v],[x+u,0,z+v],[x+u,h,z+v],[x-u,h,z-v]],tint,'tree')
  }
}

export function street(batch,road,detail){
  const {a,b,w,dx,dz,length:l,i}=road,rand=random(i*117)
  const pos=(s,t,h)=>[a.x+s*dx-t*dz,h,a.z+s*dz+t*dx]
  function strip(s,e,t,u,y,col,kind='solid'){
    batch.face([pos(s,t,y),pos(s,u,y),pos(e,u,y),pos(e,t,y)],col,kind,[0,0,(u-t)/8,(e-s)/8])
  }
  function box(s,t,y,width,height,depth,color){
    const [x,,z]=pos(s,t,y)
    batch.box(x,y,z,width,height,depth,color,dx,dz)
  }
  const r=w/2
  strip(-r*.6,l+r*.6,-r-.25,r+.25,.021,0xe8e6dc)
  strip(-r*.58,l+r*.58,-r,r,.038,0xffffff,'street')
  if(!detail||w<6||l<12)return
  const side=w>=12
  const margin=n=>Math.min(l*.4,Math.max(...n.links.map(e=>e.w))/2+1)
  const m=margin(a),end=l-margin(b)
  if(side){
    strip(m,end,r-2.8,r-.1,.055,0x86e7b2,'street')
    for(let s=m+7;s<end-5;s+=36){
      for(const side of [-1,1]){
        const a=r-1.45,b=a+side*.72
        batch.face([pos(s,a,.08),pos(s-.9,b,.08),pos(s-1.25,b,.08),pos(s-.36,a,.08)],0xf1f1df)
      }
    }
    strip(m,end,r-2.92,r-2.8,.07,0xfffaf4)
    for(let s=m+4;s<end-1;s+=6){
      strip(s,s+2.7,.03,.16,.068,0xffedb1)
      if(w>15)strip(s,s+2.7,-3.65,-3.54,.067,0xeae7dd)
    }
  }
  for(const [node,s,dir] of [[a,m,1],[b,end,-1]]){
    if(node.links.length<3||l<28)continue
    for(let t=-r+.38;t<r-.65;t+=.97)strip(s,s+dir*2.8,t,t+.56,.082,0xf4f3df)
    strip(s+dir*4,s+dir*4.27,-r,r,.076,0xf9f6ed)
    const t=(r+1)*dir
    const cross=node.links.find(e=>e.name!==road.name)
    if(!cross)continue
    box(s,t,0,.16,6,.16,0x35455a)
    box(s,t,0,.32,.92,.32,0x35455a)
    box(s,dir*2,5.72,.13,.14,(r+1)*2-4,0x344453)
    box(s,dir*2.36,4.46,.48,1.26,.55,0xffac12)
    box(s+dir*.25,dir*2.36,4.51,.065,1.17,.48,0x162238)
    batch.halo(pos(s+dir*.36,dir*2.36,4.74),0x12ffa5)
    for(let j=0;j<3;j++)box(s+dir*.3,dir*2.36,4.6+j*.36,.06,.28,.28,j?0x42382a:0x26ffae)
    for(const face of [-1,1]){
      const sign=(u,h)=>pos(s+face*.12,t-u*face,h)
      batch.face([sign(-2.2,3.5),sign(2.2,3.5),sign(2.2,4.12),sign(-2.2,4.12)],0xffffff,'sign',batch.materials.label(cross.name))
    }
  }
  // Bracket signs face both directions, clear of the cycle lane.
  if(l>=45&&(i%3===0||road.name==='5th Ave')){
    // Put the Local 3 departure sign at the north end of the starting block.
    const flatiron=a.x===879&&a.z===938&&road.name==='5th Ave'
    const t=(flatiron?1:-1)*(r+1.35),s=flatiron?l-2:l*.5
    box(s,t,0,.16,5.6,.16,0x27384a)
    box(s,t,3.1,.16,2.5,6,0x142d40)
    const id=flatiron?0:Math.floor(i/3)
    for(const face of [-1,1]){
      const point=(u,h)=>pos(s+face*.09,t-u*face,h)
      batch.face([point(-3,3.1),point(3,3.1),point(3,5.6),point(-3,5.6)],0xffffff,'union',batch.materials.banner(id))
    }
  }
  // Alternating fixtures leave space between the street trees.
  for(let s=m+4,n=0;s<end-1;s+=32,n++){
    const t=((i+n)%2?1:-1)*(r+1.25),arm=t-Math.sign(t)*3.6
    box(s,t,0,.14,7.2,.14,0x434c56)
    box(s,t,0,.31,.87,.31,0x252f41)
    box(s,(t+arm)/2,7,.13,.17,3.7,0x424953)
    box(s,arm,6.85,.68,.26,1.75,0x273544)
    const lamp=pos(s,arm,6.77)
    batch.face([pos(s-.31,arm-.76,6.84),pos(s-.31,arm+.76,6.84),
      pos(s+.31,arm+.76,6.84),pos(s+.31,arm-.76,6.84)],0xfff4bc,'lamp')
    batch.lamps.push(lamp)
    batch.halo(lamp,0xffda89)
    const mid=arm*.62
    batch.face([pos(s-12,mid-7,.101),pos(s-12,mid+7,.101),pos(s+12,mid+7,.101),pos(s+12,mid-7,.101)],0xffb35b,'pool')
  }
  for(let s=m+9;s<end-7;s+=12+rand()*9){
    for(const t of [r+1.8,-r-1.8]){
      const [x,,z]=pos(s,t,0)
      if(rand()<.88)tree(batch,x,z,rand)
      else{
        box(s,t,0,.13,6.7,.13,0x586878)
        box(s,t*.74,6.65,.16,.14,Math.abs(t)*.57,0x566374)
        box(s,t*.44,6.45,.39,.25,1.35,0xfff4d1)
      }
    }
  }
}
