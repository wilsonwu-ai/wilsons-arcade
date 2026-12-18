import * as T from '../assets/vendor/three.module.min.js'

// Each row describes a horizontal cut through the fleece. Last four columns
// are the centreline heights and usable half-widths on the two 1254 px mockups.
// Keep the opening of the zipper and the Toronto seal on their respective axes.
const pattern=[
  [-.048,.268,.179,1090,1131,315,305],
  [-.031,.272,.182,1070,1110,316,305],
  [-.026,.271,.182,1063,1103,316,305],
  [ .018,.262,.174,1016, 908,313,305],
  [ .125,.251,.167, 880, 791,304,302],
  [ .241,.262,.184, 680, 667,305,303],
  [ .321,.279,.189, 571, 582,305,307],
  [ .373,.299,.198, 499, 527,310,302],
  [ .422,.316,.208, 445, 475,282,282],
  [ .486,.32, .202, 377, 407,262,261],
  [ .548,.306,.182, 313, 341,269,267],
  [ .596,.285,.146, 264, 279,282,273],
  [ .619,.247,.14,  248, 226,243,229],
  [ .642,.198,.137, 232, 200,195,186],
  [ .659,.147,.134, 216, 167,138,125],
  [ .692,.139,.127, 191, 126,118,104],
  [ .731,.137,.124, 170,  86,102, 99],
  [ .735,.131,.121, 167,  79, 97, 94],
  [ .728,.112,.101, 182,  90, 92, 90]
]
function panel(front){
  const pos=[],uv=[],elements=[],s=front?-1:1
  const segments=56
  for(let i=0;i<pattern.length;i++){
    const [y,w,d,fy,by,fw,bw]=pattern[i]
    for(let j=0;j<=segments;j++){
      const a=Math.PI*(j/segments-.5),u=Math.sin(a),v=Math.cos(a)
      // A straighter front over the sternum, rounded side panels at the ribs.
      const depth=Math.pow(v,.77)
      const taper=Math.sin(Math.PI*Math.min(1,Math.max(0,(y+.05)/.65)))
      const ripple=.003*Math.sin(u*14+y*31)*u*u*taper
      const zipper=front?.004*Math.exp(-u*u*700):0
      const seam=y<.09?(1-u*u)*(.09-y)*.10:0
      pos.push(u*(w+ripple),y-seam*(front?.4:1.6),s*depth*(d+ripple+zipper))
      // Keep the seal circular over the taper of the torso. Blend back to
      // the garment seam only past the outside of the teeth.
      const edge=(bw-5)*(.7+.3*Math.abs(u))
      const backX=y>.55?u*bw:Math.sign(u)*Math.min(1062*w*Math.abs(u),edge)
      const x=627+(front?-u*fw*(1+.16*(1-u*u)):backX)
      const py=front?fy:by
      uv.push(x/1254,1-py/1254)
      if(j<segments&&i<pattern.length-1){
        const k=i*(segments+1)+j,r=k+segments+1
        if(front)elements.push(k,r,r+1,k,r+1,k+1)
        else elements.push(k,r+1,r,k,k+1,r+1)
      }
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(elements)
  geo.computeVertexNormals()
  return geo
}

// At racing distance the fine embossed lettering would disappear into
// the fleece. Keep a simplified version of the round Toronto mark.
function distanceSeal(){
  const c=document.createElement('canvas')
  c.width=c.height=256
  const g=c.getContext('2d')
  g.translate(128,128)
  const silver=g.createLinearGradient(0,-120,0,120)
  silver.addColorStop(0,'#ffffff')
  silver.addColorStop(.5,'#dce3ed')
  silver.addColorStop(1,'#adb5c1')
  const disk=(r,fill)=>{
    g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.fillStyle=fill;g.fill()
  }
  disk(127,'#10121e');disk(119,silver);disk(106,'#161823')
  g.fillStyle=silver
  const skyline=new Path2D('M-70 -41h8v-20h12v12h9v-23h12v21h14v-9h8l3-15h-6v-7h7L0-104 3-82h7v7H4l3 15h8v8h10v-22h13v14h9v-7h13v26h10v7H-70Z')
  g.fill(skyline)
  g.font='900 132px Arial, sans-serif'
  g.textAlign='center'
  g.lineWidth=5
  g.strokeStyle='#f9fcff'
  g.strokeText('30',0,65)
  g.fillText('30',0,65)
  const t=new T.CanvasTexture(c)
  t.colorSpace=T.SRGBColorSpace
  t.anisotropy=4
  return t
}

// Retain the actual embossed artwork, including the two trades and skyline.
// A local contrast pass keeps the tooling lit on the shadowed side at night.
let smallSeal
function emboss(shader){
  shader.uniforms.smallSeal={value:smallSeal??=distanceSeal()}
  // Use one distance for the entire garment. An oblique shoulder must never
  // switch marks while the centre of the same seal is still in close-up.
  shader.vertexShader='varying float farView;\n'+shader.vertexShader.replace(
    '#include <begin_vertex>',`#include <begin_vertex>
      farView=step(4.4,length(modelViewMatrix[3].xyz));`)
  shader.fragmentShader='varying float farView; uniform sampler2D smallSeal;\n'+shader.fragmentShader.replace(
    '#include <opaque_fragment>',`
      vec2 stamp=(vMapUv*1254.-vec2(626.,632.))/234.;
      float r=length(stamp);
      vec3 mark=texture2D(smallSeal,stamp*.5+.5).rgb;
      float base=texture2D(map,vMapUv,2.6).r;
      float relief=diffuseColor.r-base;
      float silver=smoothstep(-.092,.175,relief+.31*(diffuseColor.r-.159));
      vec3 pressed=mix(vec3(.018,.019,.03),vec3(.79,.815,.87),silver);
      float ring=1.-smoothstep(.005,.019,abs(r-.865));
      pressed+=vec3(.13)*ring;
      vec3 metal=mix(pressed,mark,farView);
      float light=.69+.31*clamp(dot(normal,normalize(vec3(-.36,.6,.71))),0.,1.);
      float coverage=1.-smoothstep(.97,1.005,r);
      outgoingLight=mix(outgoingLight,metal*light,coverage);
      #include <opaque_fragment>`)
}

// Material instances belong to the scene. The browser reuses the same decoded
// image sources between the lobby, a race and each new work site.
const loader=new T.TextureLoader()
export function wearVest(chest){
  for(const front of [true,false]){
    const path=front?'../assets/local30-front.png':'../assets/local30-back.png'
    const tex=loader.load(new URL(path,import.meta.url).href)
    tex.colorSpace=T.SRGBColorSpace
    tex.anisotropy=4
    const fabric=new T.MeshStandardMaterial({
      map:tex,roughness:.92,metalness:0,side:T.DoubleSide,
      bumpMap:tex,bumpScale:.0018,emissive:0x686465,emissiveMap:tex
    })
    if(!front)fabric.onBeforeCompile=emboss
    const panelMesh=new T.Mesh(panel(front),fabric)
    chest.add(panelMesh)
  }
}
