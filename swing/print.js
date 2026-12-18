// The print is evaluated in each joint's own coordinates. The threads and
// scalloped web stay attached to the fabric as a wrist turns or a knee bends.
import * as T from '../assets/vendor/three.module.min.js'

export function fabric(){
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.62,metalness:.035})
  mat.onBeforeCompile=shader=>{
    shader.vertexShader='attribute vec3 cut; varying vec3 local,cloth;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\n local=position; cloth=cut;')
    shader.fragmentShader=`
      varying vec3 local,cloth;
      float strand(float u, float w){
        float d=abs(fract(u+.5)-.5);
        // A jump by a whole number of repeats at the UV seam is continuous.
        vec2 delta=vec2(dFdx(u),dFdy(u));
        float px=clamp(length(mix(delta,delta-round(delta),step(2.,abs(delta)))),.001,.65);
        return (1.-smoothstep(w-.5*px,w+.5*px,d))*(1.-smoothstep(.42,.82,px));
      }
      `+shader.fragmentShader.replace(
      '#include <color_fragment>',`#include <color_fragment>
      vec2 fibre=vec2(local.x+local.z,local.y)*325.;
      float detail=1.-smoothstep(.32,1.55,length(fwidth(fibre)));
      float weave=cos(fibre.x+fibre.y)*sin(fibre.y-fibre.x);
      float part=cloth.z;
      float web=0.;
      if(part>.5){
        float a=atan(cloth.x,cloth.y);
        float u=a*1.59155;
        float v=local.y*14.+.1*cloth.y;
        float width=.034;
        if(part<1.5){
          // Radiating spokes meet at the bridge between the lenses.
          vec3 p=normalize(vec3(local.x/.142,(local.y-.014)/.181,local.z/.164));
          float r=acos(clamp(-p.z,-1.,1.));
          u=atan(p.y,p.x)*1.90986;
          v=3.13*r;
          width=clamp(.029/max(.5,sin(r)),.032,.06);
        }else if(part>2.5){
          u=a*1.27324;
          v=local.y*16.+.13*cloth.x;
        }
        float span=fract(u)-.5;
        v+=.175*(1.-4.*span*span);
        web=max(strand(u,width),strand(v,.034));
        vec3 clothColor=vec3(.86,.017,.046);
        if(part>1.5 && part<2.5 && cloth.x<-.72 && local.y<-.155)
          clothColor=vec3(.013,.056,.15);
        diffuseColor.rgb=mix(clothColor,vec3(.008,.002,.009),web);
        // The halftone is visible in the close view and filters out at speed.
        vec2 cell=vec2(local.x+.72*local.z,local.y)*110.;
        vec2 dots=vec2(cell.x+cell.y,cell.y-cell.x);
        float dotTone=1.-smoothstep(.17,.33,length(fract(dots)-.5));
        diffuseColor.rgb*=1.-dotTone*.31*(1.-smoothstep(.4,.95,length(fwidth(dots))));
      }
      diffuseColor.rgb*=1.+.17*detail*weave;`).replace(
      '#include <opaque_fragment>',`
      float grazing=1.-clamp(dot(normalize(vViewPosition),normal),0.,1.);
      float key=dot(normal,vec3(.64,.62,.45));
      float tone=.34+.4*smoothstep(-.16,-.10,key)+.4*smoothstep(.44,.48,key);
      outgoingLight=mix(outgoingLight,diffuseColor.rgb*tone,part>.5?.54:.19);
      vec3 rim=mix(vec3(.048,.43,1.),vec3(1.,.05,.165),step(0.,normal.x));
      outgoingLight+=rim*.3*smoothstep(.55,.89,grazing);
      outgoingLight*=1.-.78*smoothstep(.83,.97,grazing);
      #include <opaque_fragment>`)
  }
  return mat
}
