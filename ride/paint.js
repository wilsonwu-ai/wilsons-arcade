import {locals,loadLocals,logo} from '../src/locals.js'
import * as T from '../assets/vendor/three.module.min.js'

// A handful of repeatable prints dress the city without any tile or image requests.
export function random(seed){
  return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
}
function print(w,h,paint){
  const c=document.createElement('canvas')
  c.width=w;c.height=h
  const ctx=c.getContext('2d')
  paint(ctx,(x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h)})
  const tex=new T.CanvasTexture(c)
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.colorSpace=T.SRGBColorSpace
  tex.anisotropy=4
  return tex
}
function paving(sidewalk){
  const rand=random(244)
  return print(512,512,(c,rect)=>{
    rect(0,0,512,512,sidewalk?'#c2bcb1':'#56596a')
    for(let i=0;i<35000;i++)rect(rand()*512,rand()*512,rand()*3,rand()*2,rand()>.5?'#ffffff1a':'#0c12302a')
    if(!sidewalk){
      // Patchwork, tar seams and tire wear across the asphalt.
      for(let i=0;i<20;i++){
        const x=rand()*512,y=rand()*512
        rect(x,y,rand()*120,rand()*180,'#1014240b')
        c.strokeStyle='#15182c45';c.lineWidth=rand()*1.5+.3
        c.beginPath();c.moveTo(x,y)
        for(let j=1;j<12;j++)c.lineTo(x+rand()*7+j*1.8,y+j*4)
        c.stroke()
      }
      for(let i=0;i<200;i++)rect(rand()*512,0,rand()*3,512,'#0c172309')
    }
    if(sidewalk)for(let i=0;i<512;i+=128){
      rect(0,i,512,1.5,'#675f5960');rect(i,0,1.5,512,'#675f5960')
    }
  })
}
const textures=['walls','shops','plane-tree','ride','racer'].map(name=>{
  const image=new Image()
  image.src=new URL('../assets/'+name+'.webp',import.meta.url)
  return image
})
// All street banners share one texture and one draw call per block.
function unionPrint(){
  return print(768,locals.length*320,(c,rect)=>{
    locals.forEach((local,i)=>{
      const {title,trade,color}=local
      const y=i*320
      rect(0,y,768,320,'#07152f')
      rect(8,y+8,752,304,'#e9e4da')
      rect(13,y+13,742,294,color)
      rect(302,y+190,412,6,'#ffcf24')
      c.fillStyle='white';c.textAlign='left'
      c.font='italic 1000 113px sans-serif';c.fillText(title,294,y+163,426)
      c.font='bold 46px sans-serif';c.fillText(trade,302,y+258,416)
      logo(c,local,156,y+160,248,256)
    })
  })
}
export const ready=Promise.all([
  ...textures.map(image=>image.decode()),
  loadLocals()
])
export function materials(){
  const [walls,shops,leaves,ride,racer]=textures
  const wall=(x,y)=>mat(print(768,512,c=>c.drawImage(walls,x*768,y*512,768,512,0,0,768,512)))

  const mat=map=>new T.MeshLambertMaterial({map,side:T.DoubleSide,vertexColors:true})
  const names=new Map(),labels=print(2048,4096,()=>{})
  // Reuse green street signs throughout the current neighbourhood.
  function label(name){
    if(names.has(name))return names.get(name)
    const id=names.size,c=labels.image.getContext('2d')
    const x=id%8*256,y=Math.floor(id/8)*32
    c.fillStyle='#006046';c.fillRect(x,y,256,32)
    c.strokeStyle='#e4fff7';c.lineWidth=1.5;c.strokeRect(x+2,y+2,252,28)
    c.fillStyle='white';c.font='bold 23px sans-serif';c.textAlign='center'
    c.fillText(name,x+128,y+24,236)
    labels.needsUpdate=true
    const uv=[(x+1)/2048,1-(y+31)/4096,(x+255)/2048,1-(y+1)/4096]
    names.set(name,uv)
    return uv
  }
  const screens=print(1024,1024,(ctx,rect)=>{
    const posters=[
      ['UNION RIDE','WILSON  /  NYC','#ffe229',ride],
      ['NEON TETHER','WILSON’S ARCADE','#3afee9',racer],
      ['LOCAL 40','IRONWORKERS','#ff682d'],
      ['LOCAL 3','POWERING NYC','#0664ff']
    ]
    posters.forEach(([title,sub,color,img],i)=>{
      const x=i%2*512,y=Math.floor(i/2)*512
      rect(x,y,512,512,'#071332')
      if(img)ctx.drawImage(img,x,y,512,512)
      else{
        rect(x,y,512,324,color)
        ctx.save();ctx.translate(x+256,y+154)
        ctx.lineWidth=23;ctx.strokeStyle='white';ctx.beginPath()
        if(i===2){
          for(const side of [-1,1]){
            ctx.moveTo(-120,side*105);ctx.lineTo(120,side*105)
            ctx.moveTo(side*82,-104);ctx.lineTo(-side*82,104)
            ctx.moveTo(side*92,-104);ctx.lineTo(side*92,104)
          }
        }else{
          ctx.moveTo(38,-103);ctx.lineTo(-63,15);ctx.lineTo(63,-6);ctx.lineTo(-35,123)
        }
        ctx.stroke();ctx.restore()
      }
      rect(x,y+320,512,192,'#071332ee')
      ctx.fillStyle=color;ctx.textAlign='center';ctx.font='italic 1000 71px sans-serif'
      ctx.fillText(title,x+256,y+411,450)
      ctx.fillStyle='white';ctx.font='bold 37px sans-serif';ctx.fillText(sub,x+256,y+477,450)
      for(let j=0;j<512;j+=4)rect(x,y+j,512,1,'#131c3928')
    })
  })
  const billboard=new T.MeshBasicMaterial({map:screens,side:T.DoubleSide})
  const tree=mat(print(600,leaves.height,c=>c.drawImage(leaves,0,0)))
  tree.alphaTest=.47
  const union=new T.MeshBasicMaterial({map:unionPrint(),side:T.DoubleSide})
  function banner(id){
    const i=Math.abs(id)%locals.length
    return [.002,1-(i+.994)/locals.length,.998,1-(i+.006)/locals.length]
  }
  return {billboard,union,banner,solid:mat(null),brick:wall(0,0),stone:wall(1,0),glass:wall(0,1),loft:wall(1,1),tree,
    shop:mat(print(shops.width,shops.height,c=>c.drawImage(shops,0,0))),
    street:mat(paving(false)),walk:mat(paving(true)),sign:mat(labels),label}
}
