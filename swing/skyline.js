// A single instanced mesh for the skyline. Every window is sized in world units,
// so the stone mullions line up across setbacks and recede into the haze.
import * as T from '../assets/vendor/three.module.min.js'

export function skyline(scene,{light,clock}){
  let seed=420
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const blocks=[],styles=[]
  function box(x,top,z,w,h,d,yaw,type,id){
    const m=new T.Matrix4().makeRotationY(yaw).scale(new T.Vector3(w,h,d))
    m.setPosition(x,top-h/2,z)
    blocks.push(m)
    styles.push(type,id)
  }
  function tower(x,z,w,d,y,style,levels=0,spire=0,yaw=.25){
    const id=random()*131
    const height=390+y
    const slab=(u,v,h,b,t=4)=>box(x,v,z,u,h,b,yaw,t,id)
    slab(w,y,height,d,style)
    if(z<-425){
      if(spire) slab(.9,y+spire,spire,1,4)
      return
    }
    const scale=style===2?.95:.79
    for(let i=0;i<levels;i++){
      slab(w+.6,y+.65,.82,d+.6)
      w*=scale;d*=.81
      const lift=style===2?4.6:6.8+3*random()
      y+=lift
      slab(w,y,lift,d,style)
    }
    slab(w+.42,y+.58,.82,d+.42)
    slab(w-.9,y+.7,.16,d-.9,5)
    if(spire){
      slab(w*.48,y+4,3.4,d*.46,2)
      slab(w*.21,y+6,2,d*.21)
      slab(.72,y+spire,spire-6,.72)
      slab(.46,y+spire+3,3,.46)
      slab(.64,y+spire+3.2,.83,.64,6)
    }else if(z>-245){
      const count=2+Math.floor(random()*4)
      for(let i=0;i<count;i++){
        const u=(random()-.5)*w*.64,v=(random()-.5)*d*.7,h=1+random()*2
        box(x+u,y+h+.7,z+v,3,h,2.3,yaw,5,id)
        box(x+u,y+h+.76,z+v,2.6,.1,1.9,yaw,4,id)
      }
      if(random()<.6){
        box(x,y+7,z,.16,7,.16,yaw,5,id)
        box(x,y+7.2,z,.28,.3,.28,yaw,6,id)
      }
    }
  }
  // Broken silhouettes in several depth bands. Leave a valley behind the pilot.
  for(const depth of [810,640,510,381,270,189]){
    for(let x=-depth*1.72;x<depth*1.36;){
      const w=9+random()*20
      const z=-depth-random()*61
      const rise=depth>400?(.101*random()-.052)*depth:random()*43-72
      const spire=random()>.66?10+random()*18:0
      tower(x,z,w,random()*18+16,rise,Math.floor(random()*4),random()>.58?2:0,spire,random()*.7-.35)
      x+=w+random()*14
    }
  }
  for(let i=-7;i<=5;i++){
    const x=i*31
    tower(x,-135-random()*17,22+random()*8,25,-31-random()*20,Math.floor(random()*4),i%2?2:0)
  }
  // A stepped limestone landmark and glass office towers at the roofline.
  tower(-73,-114,23,24,-14,1,1,15,-.37)
  tower(-42,-95,21,21,-22,0,1,0,.44)
  tower(-29,-82,13,12,-20,2,2,12,-.21)
  tower(3,-106,20,20,-26,1,2,0,.15)
  tower(39,-108,20,21,-13,2,4,11,.49)
  tower(23,-77,15,15,-21,0,1,0,-.23)
  tower(-17,-58,15,15,-16,0,0,0,.28)
  tower(-38,-41,17,16,-8,2,0,0,-.45)
  tower(0,-61,13,14,-16,1,1,0,-.33)
  tower(22,-49,15,14,-14,3,0,0,-.48)
  tower(-9,-36,9,10,-13,2,0,0,.42)
  tower(11,-32,9,10,-11,1,0,0,.42)

  const geom=new T.BoxGeometry()
  geom.setAttribute('facade',new T.InstancedBufferAttribute(new Float32Array(styles),2))
  const mat=new T.ShaderMaterial({
    uniforms:{light,clock},
    vertexShader:`
      attribute vec2 facade;
      varying vec3 world,normalWS;
      varying vec2 pane,style;
      void main(){
        style=facade;
        world=(instanceMatrix*vec4(position,1.)).xyz;
        normalWS=normalize(mat3(instanceMatrix)*normal);
        pane=vec2(dot(world.xz,vec2(normalWS.z,-normalWS.x)),world.y);
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader:`
      varying vec3 world,normalWS;
      varying vec2 pane,style;
      uniform float light,clock;
      float hash(vec2 p){
        vec3 q=fract(p.xyx*.1031);
        q+=dot(q,q.yzx+33.33);
        return fract((q.x+q.y)*q.z);
      }
      void main(){
        float type=style.x,id=style.y;
        vec3 n=normalWS;
        float depth=length(cameraPosition-world);
        float sun=clamp(dot(n,normalize(vec3(-.86,.65,.23))),0.,1.);
        vec2 uv=pane/vec2(type==2.?.74:1.02,1.53);
        vec2 tile=fract(uv);
        float lit=hash(floor(uv)+id);
        float fade=1.-smoothstep(.32,1.35,max(fwidth(uv).x,fwidth(uv).y));
        vec3 stone=type==3.?vec3(.61,.31,.23):type==2.?vec3(.84,.77,.67):type==1.?vec3(.62,.66,.72):vec3(.30,.39,.49);
        vec3 glass=vec3(.16,.24,.34)+.09*lit+.09*hash(vec2(floor(uv.x*.25),id));
        glass+=.07*sin(id+uv.y*.34+uv.x*.24)+.12*smoothstep(-50.,9.,world.y);
        vec3 haze=vec3(.79,.84,.90);
        vec3 tint=vec3(1.0,.85,.63);
        vec3 ambient=vec3(.58,.68,.84);
        if(light==1.){
          haze=vec3(.98,.55,.46);
          ambient=vec3(.65,.38,.58);
          tint=vec3(1.,.41,.14);
        }else if(light==2.){
          haze=vec3(.12,.16,.31);
          ambient=vec3(.14,.21,.39);
          tint=vec3(.13,.23,.41);
        }
        float ao=mix(.48,1.,smoothstep(-85.,4.,world.y));
        vec3 front=(ambient*(.78+.23*n.z)+tint*sun)*ao;
        float edge=min(tile.x,1.-tile.x);
        float mullion=type==0.?.043:type==2.?.20:.106;
        float band=type==0.?.126:type==3.?.35:.20;
        vec2 aa=min(vec2(.22),fwidth(uv)*.52);
        float isWindow=smoothstep(mullion-aa.x,mullion+aa.x,edge)
            *smoothstep(band-aa.y,band+aa.y,tile.y)*(1.-smoothstep(.94-aa.y,.94+aa.y,tile.y));
        float chance=light==0.?.02:light==1.?.215:.32;
        vec3 reflectColor=glass*front+sun*tint*.17;
        if(lit<chance)reflectColor=mix(vec3(1.,.71,.38),vec3(.87,.94,1.),hash(vec2(lit,id)))*(.6+.4*lit/chance);
        vec3 wall=stone*front;
        vec3 face=mix(wall,reflectColor,mix(.67,isWindow,fade));
        face+=fade*isWindow*(.085*step(.7,tile.y)-.055*step(tile.x,.28));
        face+=fade*.065*step(.93,fract(uv.x*.25))*step(.09,edge);
        face=mix(face,(stone*.29+glass*.61)*front,(1.-fade)*.9);
        face+=fade*(.12*step(tile.y,.032)-.08*step(.946,tile.y));
        if(type>=4.||n.y>.5)face=front*(type==5.?.33:.57);
        if(type==6.)face=vec3(1.,.16,.09)*(.68+.32*sin(clock*3.+id));
        float fog=1.-exp(-depth*(light==2.?.0016:.00183));
        fog+=.53*smoothstep(-.014,.155,-world.y/depth)*smoothstep(75.,380.,depth);
        gl_FragColor=vec4(mix(face,haze,min(fog,.985)),1.);
      }`
  })
  const city=new T.InstancedMesh(geom,mat,blocks.length)
  blocks.forEach((m,i)=>city.setMatrixAt(i,m))
  scene.add(city)
}
