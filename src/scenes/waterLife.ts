import { envelope } from "./interaction";
import * as T from "three";
import type { Frame, Habitat } from "./world";

export function plankton(h: Habitat) {
  const count = 1220;
  const geometry = new T.BufferGeometry(),
    p = new Float32Array(count * 3),
    s = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    p[i * 3] = Math.random();
    p[i * 3 + 1] = Math.random();
    p[i * 3 + 2] = Math.random();
    s[i] = (i < 34 ? 1 : -1) * (0.1 + Math.pow(Math.random(), 2));
  }
  geometry.setAttribute("position", new T.BufferAttribute(p, 3));
  geometry.setAttribute("seed", new T.BufferAttribute(s, 1));
  const off = new T.BufferAttribute(new Float32Array(count), 1);
  geometry.setAttribute("off", off);
  const pt = new T.Vector3();
  const dims = new T.Vector2(),
    ptr = new T.Vector2();
  const mat = new T.ShaderMaterial({
    depthWrite: false,
    transparent: true,
    blending: T.AdditiveBlending,
    uniforms: {
      time: h.time,
      dims: { value: dims },
      mouse: { value: ptr },
      scale: { value: 1 },
      dive: { value: 0 },
    },
    vertexShader: `
   uniform float time,scale,dive; uniform vec2 dims,mouse;
   attribute float off,seed; varying float bubble,alpha;
   void main(){
    bubble=step(0.,seed);
    vec2 p=position.xy;
    p.y=fract(p.y+time*(.006+bubble*.035)*(.47+abs(seed))+.12*dive);
    p.x=fract(p.x+.016*sin(time*.62+seed*5.+p.y*7.)+.007*cos(time*.41+position.z*30.));
    vec2 away=p-mouse;p+=away*(1.-smoothstep(0.,.13,length(away)))*.52;
    p.x+=.009*(.58*sin(time*.62)+.42*cos(time*.41));
    float z=2.8+position.z*6.;
    gl_Position=projectionMatrix*modelViewMatrix*vec4((p-.5)*dims*z/5.,5.-z,1.);
    gl_PointSize=scale*(bubble>.5?4.+abs(seed)*13.:1.+abs(seed)*2.1);
    alpha=(1.-off)*(1.+smoothstep(4.,7.,dive)*max(0.,sin(seed*72.+time*1.52))*2.8)*(.17+.23*abs(seed))*(.74+.26*sin(time*1.2+position.x*89.))*smoothstep(0.,.08,min(p.y,1.-p.y));
   }`,
    fragmentShader: `
   varying float bubble,alpha;
   void main(){
    vec2 pt=gl_PointCoord-.5; float r=length(pt);
    float glow=exp(-r*r*25.);
    if(bubble>.5)glow=.54*exp(-abs(r-.406)*41.)+1.66*exp(-95.*dot(pt+vec2(.18,.24),pt+vec2(.18,.24)))+.22*exp(-abs(r-.3)*20.);
    gl_FragColor=vec4(.65,.92,1.,glow*alpha);
   }`,
  });
  const points = new T.Points(geometry, mat);
  points.frustumCulled = false;
  h.container.add(points);
  return ({ width, height, quality, mx, my, dive, compact, t }: Frame) => {
    for (let i = 0; i < 34; i++) {
      const id = "bubble-" + i,
        b = h.reef.age(id) < 3,
        seed = s[i];
      if (Number(b) !== off.getX(i)) {
        off.setX(i, Number(b));
        off.needsUpdate = true;
      }
      if (b) continue;
      const z = 2.8 + 6 * p[3 * i + 2];
      let y = (p[3 * i + 1] + t * 0.041 * (0.47 + seed) + 0.12 * dive) % 1;
      let x =
        (1 +
          p[3 * i] +
          0.016 * Math.sin(t * 0.62 + seed * 5 + y * 7) +
          0.007 * Math.cos(t * 0.41 + p[3 * i + 2] * 30)) %
        1;
      const d =
        0.52 *
        (1 - T.MathUtils.smoothstep(Math.hypot(x - mx, y + my - 1), 0, 0.13));
      x += (x - mx) * d + 0.009 * h.reef.flow;
      y += (y + my - 1) * d;
      const a = h.project(
        pt.set(
          ((x - 0.5) * width * z) / 5,
          ((y - 0.5) * height * z) / 5,
          5 - z,
        ),
      );
      h.reef.track(
        id,
        a.x / innerWidth,
        a.y / innerHeight,
        9 / innerWidth,
        9 / innerHeight,
        20,
      );
    }
    geometry.setDrawRange(0, [210, 540, 1220][quality]);
    dims.set(width, height);
    ptr.set(mx, 1 - my);
    mat.uniforms.scale.value =
      h.renderer.getPixelRatio() * (compact ? 0.72 : 1);
    mat.uniforms.dive.value = dive;
  };
}

// Translucent, pulsing bells with trailing strands, rendered from parametric meshes.
export function jellyfish(h: Habitat) {
  const group = new T.Group();
  h.container.add(group);
  const outline = Array.from({ length: 29 }, (_, i) => {
    const a = (i / 28) * 1.68;
    return new T.Vector2(0.52 * Math.sin(a), 0.38 * Math.cos(a));
  });
  const bellGeo = new T.LatheGeometry(outline, 56);
  const mat = new T.ShaderMaterial({
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { time: h.time },
    vertexShader: `
  varying float edge; varying vec2 v;
  void main(){
   v=uv;edge=1.-abs((normalMatrix*normal).z);
   vec3 p=position;
   p.y+=.025*cos(uv.x*113.1)*uv.y*uv.y;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  }`,
    fragmentShader: `
  varying float edge; varying vec2 v;
  void main(){
   float stripe=pow(max(0.,sin(v.x*75.398)),8.);
   float a=.12+.32*edge+.22*stripe+.35*smoothstep(.93,1.,v.y);
   gl_FragColor=vec4(mix(vec3(.26,.66,1.),vec3(.74,.41,1.),v.y),a);
  }`,
  });
  const jelly = Array.from({ length: 5 }, (_, i) => {
    const g = new T.Group(),
      bell = new T.Mesh(bellGeo, mat);
    g.add(bell);
    group.add(g);
    const lines = new T.BufferGeometry();
    const pos = new T.BufferAttribute(new Float32Array(23 * 21 * 6), 3);
    lines.setAttribute("position", pos);
    const trails = new T.LineSegments(
      lines,
      new T.LineBasicMaterial({
        color: 0x97c8ff,
        transparent: true,
        opacity: 0.33,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
    );
    trails.frustumCulled = false;
    g.add(trails);
    return { g, bell, pos, i };
  });
  return ({ t, dive, quality, width, height }: Frame) => {
    group.visible = dive > 5.8;
    if (!group.visible) return;
    for (const { g, bell, pos, i } of jelly) {
      g.visible = i <= quality + 2;
      const id = "jelly-" + i;
      const boost = envelope(
        Math.min(h.reef.age(id), h.reef.age("jellies")),
        0.37,
        1.3,
        4.66,
      );
      const a = t * 1.63 + i * 2;
      if (!g.visible) continue;
      (
        g.children[1] as T.LineSegments<T.BufferGeometry, T.LineBasicMaterial>
      ).material.opacity = 0.33 + 0.36 * boost;
      g.scale.setScalar(
        (1.02 - 0.15 * i) * T.MathUtils.smoothstep(dive, 5.9, 6.86),
      );
      g.position.set(
        (0.293 + 0.1 * Math.sin(2.1 * i + t * 0.2)) * width * (1 + i * 0.22),
        height * (0.1 + 0.35 * Math.sin(0.22 * t + i * 3.8)),
        -i * 0.84,
      );
      g.position.x += width * 0.079 * boost;
      g.position.y += height * 0.117 * boost;
      const point = h.project(g.position);
      h.reef.track(
        id,
        point.x / innerWidth,
        point.y / innerHeight,
        (0.51 * g.scale.x) / width,
        (0.56 * g.scale.x) / height,
        5 + 0.84 * i,
        g,
      );
      g.rotation.z = -0.38 * boost - 0.22 + 0.12 * Math.cos(a * 0.5);
      const contraction = 1 - 0.21 * boost + 0.1 * Math.sin(a);
      bell.scale.set(contraction, 1.04 - 0.17 * Math.sin(a), contraction);
      let n = 0;
      for (let j = 0; j < 23; j++)
        for (let k = 0; k < 21; k++)
          for (let d = 0; d < 2; d++) {
            const u = (k + d) / 21,
              r =
                (0.27 + 0.14 * Math.cos(j * 11)) * contraction * (1 - u * 0.25);
            pos.setXYZ(
              n++,
              r * Math.cos(j * 1.93) +
                u * h.reef.flow * 0.125 +
                u * 0.27 * Math.sin(t + u * 6 + i) +
                u * 0.07 * Math.cos(j + t * 1.7 + u * 12),
              -0.012 - u * (1.28 + 0.65 * Math.cos(j * 5.31)),
              r * Math.sin(j * 1.93) + 0.16 * u * Math.cos(t + u * 5.4),
            );
          }
      pos.needsUpdate = true;
    }
  };
}
