import * as T from '../assets/vendor/three.module.min.js'
import {sunDir,random} from './route.js'

// Tileable noise, mipmapped so the sun reflection softens at the horizon.
export function noiseMap(size,seed){
  const rand=random(seed),px=new Uint8Array(size*size)
  for(let i=0;i<px.length;i++)px[i]=255*rand()
  const t=new T.DataTexture(px,size,size,T.RedFormat)
  t.wrapS=t.wrapT=T.RepeatWrapping
  t.generateMipmaps=true
  t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipMapLinearFilter;t.needsUpdate=true
  return t
}
const vertexShader=`
  varying vec3 ray;
  void main(){
    ray=position;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    gl_Position.z=gl_Position.w;
  }`
const fragmentShader=`
  varying vec3 ray;
  uniform vec3 sun;
  uniform float time;
  uniform sampler2D tex;
  float noise(vec2 p){return texture2D(tex,p/256.).r;}
  float field(vec2 p){
    mat2 m=mat2(1.73,1.11,-1.11,1.73);
    float a=noise(p)*.5;
    p=m*p;a+=noise(p)*.25;
    p=m*p;a+=noise(p)*.125;
    p=m*p;a+=noise(p)*.063;
    p=m*p;a+=noise(p)*.032;
    return a+noise(m*p)*.016;
  }
  void main(){
    vec3 d=normalize(ray);
    float a=max(0.,dot(d,sun)),dSun=length(d-sun);
    float warmth=pow(a,7.);
    vec3 haze=mix(vec3(.76,.815,.83),vec3(1.,.874,.685),warmth);
    vec3 col;
    if(d.y>0.){
      float alt=d.y;
      vec2 uv=d.xz/(alt+.038);
      vec2 q=uv*vec2(1.45,2.4)+vec2(3.3,12.8);
      float clouds=field(q+field(q*.38)*2.);
      float depth=smoothstep(.39,.71,clouds);
      float wisps=smoothstep(.5,.73,field(uv*vec2(1.4,7.)));
      col=mix(haze,mix(vec3(.135,.42,.677),vec3(.46,.59,.73),warmth),1.-exp(-alt*5.6));
      col+=vec3(.13,.105,.078)*wisps;
      vec3 lit=mix(vec3(.99,.954,.89),vec3(1.,.839,.624),warmth);
      vec3 cloud=mix(lit,vec3(.528,.599,.716)+warmth*vec3(.28,.16,.04),smoothstep(.54,.84,clouds));
      col=mix(col,cloud,depth*smoothstep(.006,.12,alt));
      col+=vec3(1.,.79,.44)*(.031/(dSun+.013)+.085*pow(a,10.));
      col+=vec3(1.,1.,.86)*(1.-smoothstep(.022,.025,dSun));
    }else{
      float h=-d.y;
      vec2 p=cameraPosition.xz+d.xz*cameraPosition.y/max(h,.0001);
      vec2 q=vec2(atan(d.x,-d.z)*130.,log(h+.042)*132.);
      q+=cameraPosition.xz*vec2(.055,.099)+.023*p;
      float w=noise(q*.21+time*.19);
      float chop=noise(q*.66-time*.35+w)+noise(1.52*q+time*.65)*.6;
      float ripple=chop+w*.5-1.05;
      float lobe=max(0.,dot(normalize(d.xz),normalize(sun.xz)));
      col=mix(vec3(.226,.449,.578),vec3(.035,.29,.405),smoothstep(.03,.63,h));
      col+=vec3(.057,.071,.079)*ripple;
      col=mix(col,haze,.65*exp(-h*11.));
      float sparkle=pow(lobe,95.)*exp(-9.*abs(sun.y-h));
      col+=vec3(1.,.845,.628)*(.21*pow(lobe,18.)+sparkle*(.56+smoothstep(.03,.34,ripple)*3.8));
      col+=smoothstep(.36,.55,ripple)*.49;
      col=mix(haze,col,smoothstep(.0,.031,h));
    }
    gl_FragColor=vec4(col,1.);
  }`
export function sky(scene){
  const uniforms={sun:{value:sunDir},time:{value:0},tex:{value:noiseMap(256,191)}}
  const globe=new T.Mesh(new T.SphereGeometry(2600,40,22),new T.ShaderMaterial({
    uniforms,vertexShader,fragmentShader,side:T.BackSide,depthWrite:false
  }))
  globe.renderOrder=10
  globe.frustumCulled=false
  scene.add(globe)
  return (camera,seconds)=>{
    globe.position.copy(camera.position)
    uniforms.time.value=seconds
  }
}
