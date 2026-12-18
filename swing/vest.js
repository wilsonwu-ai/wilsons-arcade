import * as T from '../assets/vendor/three.module.min.js'

// Each row describes a horizontal cut through the fleece. Last four columns
// are the centreline heights and usable half-widths on the two 1254 px mockups.
// Keep the opening of the zipper and the Toronto seal on their respective axes.
const pattern=[
  [-.048,.268,.179,1090,1131,315,305],
  [-.031,.272,.182,1070,1110,316,305],
  [-.026,.271,.182,1063,1103,316,305],
  [ .018,.262,.174,1016, 990,313,305],
  [ .125,.251,.167, 880, 819,304,302],
  [ .241,.262,.184, 680, 669,305,303],
  [ .321,.279,.189, 571, 570,305,307],
  [ .373,.299,.198, 499, 506,310,302],
  [ .422,.316,.208, 445, 448,282,282],
  [ .486,.32, .202, 377, 375,262,261],
  [ .548,.306,.182, 313, 299,269,267],
  [ .596,.285,.146, 264, 252,282,273],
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
      const x=627+s*u*(front?fw:bw)*(1+(front?.16:.24)*(1-u*u))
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
    const panelMesh=new T.Mesh(panel(front),fabric)
    chest.add(panelMesh)
  }
}
