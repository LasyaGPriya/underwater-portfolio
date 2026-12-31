import { reefLayout, type Reef } from "./interaction";
import * as T from "three";
import type { Frame, Habitat } from "./world";

// Two fluted valves share a hinge at the origin. The growing edge forms
// shallow lobes, while rib relief is strongest away from the hinge.
function valveGeometry(side: number) {
  const p: number[] = [],
    uv: number[] = [],
    faces: number[] = [];
  const arcs = 128,
    bands = 26;
  for (let j = 0; j <= bands; j++) {
    const r = 0.005 + (0.995 * j) / bands;
    for (let i = 0; i <= arcs; i++) {
      const u = i / arcs,
        theta = (u - 0.5) * 2.72;
      const rib = (0.5 + 0.5 * Math.cos(u * Math.PI * 34)) ** 0.55;
      const length =
        (0.91 * Math.cos(theta) + 0.095) *
        (1 + 0.023 * rib + 0.009 * Math.cos(theta * 6));
      const z = r * length * Math.cos(theta);
      const x = 1.095 * r * length * Math.sin(theta);
      const ripple =
        (rib - 0.5) * 0.044 * r ** 0.72 +
        0.0023 * Math.cos(r * 101 + rib * 2) * r;
      const y =
        side * (0.177 * 4 * r * (1 - r) * Math.cos(theta) + ripple + 0.009 * r);
      p.push(x, y, z);
      uv.push(u, r);
      if (j && i) {
        const a = j * (arcs + 1) + i;
        faces.push(a - arcs - 2, a - 1, a, a - arcs - 2, a, a - arcs - 1);
      }
    }
  }
  const g = new T.BufferGeometry();
  g.setIndex(faces);
  g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}
const vertexShader = `
varying vec3 N;
varying vec2 st;
void main(){
 st=uv;
 N=normalMatrix*normal;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`;
const valveShader = `
varying vec3 N;
varying vec2 st;
uniform float phase,peach,inner;
void main(){
 vec3 n=normalize(N);
 if(n.z<0.) n=-n;
 float x=st.x,y=st.y;
 float rib=.5+.5*cos(x*106.81415);
 float band=sin(y*84.+rib*2.)*.022+sin(y*240.+rib*3.)*.028;
 float l=max(0.,dot(n,normalize(vec3(-.37,.68,.67))));
 float irid=.5+.5*sin(5.*n.y+7.*n.x+4.*y+.4*sin(phase));
 vec3 warm=mix(vec3(.97,.59,.40),vec3(.92,.38,.38),peach);
 vec3 white=mix(vec3(.58,.95,1.),vec3(1.,.80,.80),irid);
 vec3 shell=mix(warm,white,inner*(.68-.35*pow(y,3.)));
 float growth=.44+.56*smoothstep(.05,.9,y);
 vec3 color=shell*.82*(.45+.59*l+.28*rib+band)*growth;
 color+=vec3(.058,.057,.106)*sin(y*18.+3.*rib+sin(phase))*.34;
 color=mix(color,vec3(1.,.81,.60),smoothstep(.907,1.,y)*.75);
 color+=.30*pow(max(0.,dot(n,normalize(vec3(.12*sin(phase)-.18,.44,.88)))),18.);
 color+=vec3(.26,.20,.29)*smoothstep(.97,1.,y);
 gl_FragColor=vec4(color,1.);
 #include <colorspace_fragment>
}`;
const pearlShader = `
varying vec3 N;
uniform float phase;
void main(){
 vec3 n=normalize(N);
 vec3 sun=normalize(vec3(-.38+.13*sin(phase),.57+.07*cos(phase),.71));
 float light=dot(sun,n);
 float facing=max(n.z,0.);
 vec3 c=mix(vec3(.15,.10,.26),vec3(.94,.87,.76),smoothstep(-.52,.84,light));
 float halo=pow(1.-facing,1.33);
 c+=vec3(.24,.56,.61)*halo+vec3(.02,.08,.14)*cos(9.*facing+phase);
 c+=vec3(.42,.35,.21)*smoothstep(.38,.97,-n.y);
 c+=vec3(1.,.96,.88)*(2.4*pow(max(light,0.),56.)+.48*pow(max(light,0.),5.));
 c+=vec3(.5,.69,.91)*pow(max(0.,dot(n,normalize(vec3(.68,.42,.5)))),28.);
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
}`;
function shadow(size: number) {
  const g = new T.PlaneGeometry(size, size * 0.8);
  g.rotateX(-Math.PI / 2);
  return new T.Mesh(
    g,
    new T.ShaderMaterial({
      vertexShader,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      fragmentShader: `varying vec2 st;void main(){
    float r=length((st-.5)*2.);
    gl_FragColor=vec4(.012,.032,.07,.74*(1.-smoothstep(.04,1.,r)));
   }`,
    }),
  );
}

export function buildShell(style: number) {
  const pearl = style < 2;
  const group = new T.Group(),
    hinge = new T.Group();
  const phase = { value: 0 };
  group.add(hinge);
  for (const side of [-1, 1]) {
    const mesh = new T.Mesh(
      valveGeometry(side),
      new T.ShaderMaterial({
        uniforms: {
          phase,
          peach: { value: style === 0 || style === 2 ? 1 : 0 },
          inner: { value: pearl ? 1 : 0.05 },
        },
        vertexShader,
        fragmentShader: valveShader,
        side: T.DoubleSide,
      }),
    );
    (side === 1 ? hinge : group).add(mesh);
  }
  let gem: T.Mesh | undefined, contact: T.Mesh | undefined;
  if (pearl) {
    gem = new T.Mesh(
      new T.SphereGeometry(0.171, 40, 28),
      new T.ShaderMaterial({
        vertexShader,
        fragmentShader: pearlShader,
        uniforms: { phase },
      }),
    );
    gem.position.set(0, 0.019, 0.53);
    contact = shadow(0.61);
    contact.position.set(0, -0.128, 0.53);
    group.add(gem, contact);
  }
  const base = shadow(1.61);
  base.position.set(0, -0.194, 0.49);
  group.add(base);
  function move(a: number, opening = 1) {
    phase.value = a;
    hinge.rotation.x = pearl ? (-1.14 - 0.08 * Math.sin(a)) * opening : 0;
    if (gem && contact) {
      gem.visible = contact.visible = opening > 0.09;
    }
  }
  move(0);
  return { group, move };
}

export function shellBed(h: Habitat, reef: Reef) {
  const bed = [0, 1, 2, 3, 2].map((i) => {
    const item = buildShell(i);
    h.container.add(item.group);
    return item;
  });
  return ({ width, height, compact, dive, t, dx, dy }: Frame) => {
    const sites = reefLayout(compact).shells;
    const amount = 1 - T.MathUtils.smoothstep(dive, 6, 6.84);
    const drift = 0.04 * Math.sin(dive * 1.66);
    bed.forEach(({ group, move }, i) => {
      group.visible = !!sites[i] && amount > 0.02;
      if (!group.visible) {
        if (i < 2) reef.anchor(i, 0, 0, 0, 0, false);
        return;
      }
      const [style, x, y, s] = sites[i];
      const d = 3.78 + i * 0.04;
      const k = ((Math.min(width, height * 1.78) * s * d) / 5) * amount;
      const px = (x - 0.5) * width,
        py = (0.5 - y + drift) * height;
      group.position.set(
        (px * d) / 5 + 0.126 * dx,
        (py * d) / 5 - 0.106 * dy,
        5 - d,
      );
      group.rotation.set(
        0.018,
        -Math.atan2(px, 5) +
          (style === 0 ? -0.21 : style === 1 ? 0.34 : i % 2 ? -0.93 : 0.94),
        0.066 * Math.sin(i * 13.7),
        "YXZ",
      );
      group.scale.setScalar(k);
      const open = i < 2 ? reef.openingAt(i) : 1;
      if (i < 2) {
        const span = Math.min(innerWidth, innerHeight * 1.78) * s * amount;
        const point = h.project(group.position);
        reef.anchor(
          i,
          point.x,
          point.y + span * (0.14 - 0.34 * open),
          span * 1.28,
          span * (0.64 + 0.78 * open),
        );
      }
      if (i >= 2) {
        const point = h.project(group.position);
        const spin = reef.age("shell-" + i);
        if (spin < 3)
          group.rotation.y += 0.79 * Math.sin((spin * Math.PI) / 3) ** 2;
        reef.track(
          "shell-" + i,
          point.x / innerWidth,
          point.y / innerHeight,
          s * 0.52,
          (s * 0.35 * width) / height,
          d,
          group,
        );
      }
      move(t * 0.86 + i * 1.86, open);
    });
  };
}
