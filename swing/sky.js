// The same sun, haze and character lighting follow the rider from the roof to the avenue.
import * as T from '../assets/vendor/three.module.min.js'

const palettes={
  day:    {fog:0xc3d3e0, sky:0xe2eeff, ground:0xc2c4ef, key:0xffdfae, rim:0x96ddff, intensity:2, direct:2.1},
  sunset: {fog:0xffb18c, sky:0xffc4d6, ground:0xc09ff2, key:0xff9b46, rim:0xffc759, intensity:1.65, direct:2.4},
  night:  {fog:0x232b52, sky:0x9fb7ff, ground:0xaf92ff, key:0x7dbeff, rim:0xff5686, intensity:1.4, direct:1.5}
}

export function atmosphere(scene,rooftop=false){
  const light={value:0}, clock={value:0}
  const sun={value:new T.Vector3()}
  const sky=new T.Mesh(new T.SphereGeometry(1,36,20),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,depthTest:true,
    uniforms:{light,clock,sun},
    vertexShader:`
      varying vec3 dir;
      void main(){
        dir=position;
        gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
        gl_Position.z=gl_Position.w;
      }`,
    fragmentShader:`
      varying vec3 dir;
      uniform float light,clock;
      uniform vec3 sun;
      float hash(vec2 p){
        vec3 q=fract(p.xyx*.1031);
        q+=dot(q,q.yzx+33.33);
        return fract((q.x+q.y)*q.z);
      }
      float noise(vec2 p){
        vec2 i=floor(p), w=fract(p);
        w=w*w*(3.-2.*w);
        return mix(mix(hash(i),hash(i+vec2(1,0)),w.x),
          mix(hash(i+vec2(0,1)),hash(i+1.),w.x),w.y);
      }
      float clouds(vec2 p){
        float sum=0.;
        float amp=.51;
        for(int i=0;i<6;i++){
          sum+=amp*noise(p);
          p=mat2(1.68,1.21,-1.21,1.68)*p+47.6;
          amp*=.5;
        }
        return sum;
      }
      void main(){
        vec3 d=normalize(dir);
        float h=max(0.,d.y);
        float r=length(d-sun);
        vec3 high=vec3(.16,.48,.82), low=vec3(.98,.945,.87);
        vec3 haze=vec3(.78,.84,.91), cloud=vec3(1.,1.,1.);
        vec3 tint=vec3(1.,.9,.68), disc=vec3(1.,1.,.96);
        if(light==1.){
          high=vec3(.44,.22,.58); low=vec3(1.,.62,.4);
          cloud=vec3(.94,.32,.36); haze=vec3(.86,.48,.52);
          tint=vec3(1.,.58,.15); disc=vec3(1.,1.,.79);
        }else if(light==2.){
          high=vec3(.027,.04,.16); low=vec3(.42,.38,.62);
          cloud=vec3(.13,.22,.44); haze=vec3(.12,.15,.29);
          tint=vec3(.41,.68,1.); disc=vec3(.98,.99,1.);
        }
        vec3 c=mix(low,high,1.-exp(-h*(light==0.?5.7:5.8)));
        if(light==2.){
          vec2 p=d.xy*326.;
          float star=hash(floor(p));
          c+=smoothstep(.992,1.,star)*(1.-smoothstep(.02,.34,length(fract(p)-.5)))
              *smoothstep(.02,.25,h)*(.8+.2*sin(star*7834.+clock*1.4));
        }
        if(h>.01){
          vec2 p=d.xz/(h+.045)*1.15;
          p.x+=clock*.019;
          float field=clouds(p);
          float opacity=smoothstep(.41,.67,field)*smoothstep(.01,.12,h);
          vec3 col=mix(cloud+tint*.16,cloud*.92,smoothstep(.52,.78,field));
          c=mix(c,col,opacity*(light==2.?.49:.83));
        }
        float glow=exp(-r*5.2)*.35+exp(-r*18.)*.33;
        c+=glow*tint*(light==2.?.45:1.);
        float radius=light==1.?.035:.021;
        c=mix(c,disc,1.-smoothstep(radius-.001,radius+.001,r));
        c=mix(c,haze,1.-smoothstep(-.16,.03,d.y));
        gl_FragColor=vec4(c,1.);
      }`
  }))
  sky.frustumCulled=false
  sky.renderOrder=500
  const hemi=new T.HemisphereLight(),key=new T.DirectionalLight(),rim=new T.DirectionalLight()
  key.position.set(3.3,4,-1.6)
  rim.position.set(-4,2,-4)
  scene.fog=new T.Fog(0xc3d3e0,45,490)
  scene.add(sky,hemi,key,rim)
  function setLight(mode){
    const p=palettes[mode]
    light.value=mode==='day'?0:mode==='sunset'?1:2
    scene.fog.color.setHex(p.fog)
    hemi.color.setHex(p.sky)
    hemi.groundColor.setHex(p.ground)
    hemi.intensity=p.intensity
    key.color.setHex(p.key)
    key.intensity=p.direct
    rim.color.setHex(p.rim)
    rim.intensity=mode==='day'?2.25:3.3
    sun.value.set(rooftop?-.18:.23,mode==='sunset'?.13:rooftop?.154:.32,-1).normalize()
  }
  setLight('day')
  return {setLight,light,clock,key}
}
