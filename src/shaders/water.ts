import * as T from "three";

export const waveVertex = `
varying vec2 st;
void main(){st=uv;gl_Position=vec4(position.xy,1.,1.);}
`;
export const waveFragment = `
uniform sampler2D sun, atlas;
uniform float time, dive, aspect, pulse, quality, shadow, whaleX, tide, night;
uniform vec2 mouse, tap;
varying vec2 st;
vec2 containOcean(vec2 p){
 float ratio=aspect/1.77778;
 return (p-.5)*vec2(min(1.,ratio),min(1.,1./ratio))+.5;
}
vec3 atlasView(vec2 coord,vec2 tile){
 return texture2D(atlas, .5*(clamp(coord,.012,.988)+tile)).rgb;
}
float peak(float x){return 1.-smoothstep(.03,1.,abs(dive-x));}
void main(){
 float t=time*.48;
 vec2 p=containOcean(st);
 vec2 uv=p;
 float surface=smoothstep(.78,1.,uv.y);
 vec2 swell=sin(p.yx*vec2(65.,31.)+vec2(t,-t)*2.3)+cos(p*vec2(43.,31.)+t*.93);
 vec2 flow=sin(vec2(71.,97.)*p+swell*1.3+vec2(-t,t)*2.);
 uv+=swell*(.0006+.0019*surface)+flow*(.00032+.00125*surface);
 vec2 offset=st-tap;
 float radius=length(offset*vec2(aspect,1.));
 float ring=exp(-abs(radius-pulse*.32)*39.)*max(1.-pulse*.76,0.);
 uv.x+=.0018*tide+.0024*shadow*sin(p.y*37.+time*2.);
 uv+=offset*ring*.05+(mouse-.5)*.008;
 uv=.5+(uv-.5)*(.988-.043*pow(sin(dive*3.14159),2.));
 uv.y-=.022*sin(dive*3.14159);
 vec3 home=texture2D(sun,clamp(uv,.001,.999)).rgb;
 // Approximate mirror glints and refracted light on the underside of the surface.
 vec2 slopes=swell*.034+flow*.018;
 vec3 N=normalize(vec3(slopes.x,1.,slopes.y));
 vec3 eye=normalize(vec3((p.x-.5)*1.7,.19+p.y*.47,-1.));
 vec3 mirrored=reflect(eye,N);
 vec3 refracted=refract(eye,N,1./1.333);
 float fresnel=.02+.98*pow(1.-abs(dot(eye,N)),5.);
 vec3 reflection=texture2D(sun,clamp(uv+mirrored.xz*.018,.001,.999)).rgb;
 vec3 transmission=texture2D(sun,clamp(uv+refracted.xz*.006,.001,.999)).rgb;
 home=mix(home,mix(transmission,reflection,fresnel),surface*.31*quality);
 vec3 color=home;
 if(dive>0.001){
  vec3 reef=atlasView(uv,vec2(0.,1.));
  color=mix(home,reef,smoothstep(.02,.98,dive));
  color=mix(color,home*vec3(.16,.52,.67),peak(2.));
  color=mix(color,atlasView(uv,vec2(1.)),peak(3.));
  color=mix(color,atlasView(uv,vec2(0.)),peak(5.));
  color=mix(color,atlasView(uv,vec2(1.,0.)),smoothstep(5.,6.,dive));
  color=mix(color,vec3(.001,.006,.032)+vec3(.005,.066,.11)*pow(p.y,2.)+home*vec3(.015,.024,.08),smoothstep(6.,7.,dive));
  color*=1.-.22*smoothstep(.12,1.5,dive);
 }
 vec2 ray=p-vec2(.67,1.11);
 float a=atan(ray.x,-ray.y);
 float beam=sin(19.*a+sin(t*.86+a*5.))*.32+.45;
 beam+=.14*cos(a*57.+2.2*sin(8.*a-t))+.1*sin(a*111.+t*1.4);
 float shine=pow(max(beam,0.),2.)*pow(p.y,1.4)*(.03+.07*quality)*exp(-dive*.41);
 color+=vec3(.41,.93,1.)*shine;
 color*=vec3(.84,.97,1.)+surface*.12;
 float shade=exp(-pow(abs(st.x-whaleX+.13*(st.y-.5))*3.4,2.));
 color*=1.-shadow*(.13+.34*shade);
 vec2 net=uv*vec2(51.,36.)+swell*.87+vec2(tide,t);
 float lace=abs(sin(net.x)+sin(net.y+cos(net.x*.74+t)));
 color+=pow(max(0.,1.-lace),6.)*(1.-smoothstep(.04,.4,st.y))*vec3(.023,.044,.039)*quality;
 color*=mix(vec3(1.),vec3(.055,.135,.296),night);
 gl_FragColor=vec4(color,1.);
 #include <colorspace_fragment>
}
`;

// Project the moving light field onto view-space surfaces after skinning.
export function illuminate(
  m: T.MeshStandardMaterial,
  clock: T.IUniform<number>,
  detail: T.IUniform<number>,
  motion = "",
  id = "static",
  response: T.IUniform<number> = { value: 0 },
) {
  const key = m.customProgramCacheKey();
  m.customProgramCacheKey = () => key + id;
  m.onBeforeCompile = (shader) => {
    shader.uniforms.time = clock;
    shader.uniforms.detail = detail;
    shader.uniforms.reaction = response;
    shader.vertexShader =
      "uniform float time,reaction;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n" + motion,
      );
    shader.fragmentShader =
      "uniform float time,detail;\n" +
      shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
  vec2 coord=(vViewPosition.xz+vec2(.15,.86)*vViewPosition.yy)*3.05;
  vec2 s=sin(coord.yx*1.81+time*.52)+.57*sin(coord*2.17-time*.6);
  vec2 u=coord*2.6+s*1.45;
  float a=sin(u.x+.66*cos(u.y-time*.58))+sin(u.y+time*.72)+.49*cos(u.x*1.5+u.y+time*.43);
  float beam=pow(1.-min(abs(a)*.68,1.),5.)*.48;
  float facing=max(0.,dot(normal,normalize(vec3(.21,.91,.32))));
  outgoingLight*=vec3(.93,1.,1.02)+(beam+.09*cos(u.x*.41+time*.6))*detail*facing*vec3(.6,1.,1.2);
  #include <opaque_fragment>
  `,
      );
  };
}
export function swimming(kind: string, phase: number, rate: number) {
  const wave =
    kind === "giant-manta-ray"
      ? `
 transformed.y+=pow(abs(position.x),1.72)*.45*sin(cycle-abs(position.x)*1.6);
 transformed.z-=abs(transformed.y)*.035;
 `
      : kind === "bottlenose-dolphin" || kind === "humpback-whale"
        ? `
 transformed.y+=sin(cycle+position.z*2.4)*.23*tail;
 transformed.y+=sin(cycle*.6+position.z)*.062*smoothstep(.18,.48,abs(position.x));`
        : `
 transformed.x+=sin(cycle+position.z*3.3)*.23*tail;
 transformed.z+=tail*.029*(1.-cos(cycle*2.+position.z*6.6));
 float fin=pow(smoothstep(.09,.3,abs(position.x)),2.)*(1.-smoothstep(.12,.54,abs(position.z)));
 transformed.y+=sin(cycle*1.34+position.z*4.)*.046*fin;
 transformed.x+=sign(position.x)*fin*.034*cos(cycle*1.34);
 `;
  return (
    `float cycle=time*${rate.toFixed(3)}+${phase.toFixed(3)};
 #ifdef USE_INSTANCING
 cycle+=float(gl_InstanceID)*2.37;
 #endif
 float tail=pow(max(0.,.52-.5*position.z),2.);
 ` + wave
  );
}
