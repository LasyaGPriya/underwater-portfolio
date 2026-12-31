import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { illuminate, swimming } from "../shaders/water";
import { envelope, type Reef } from "./interaction";
import type { Frame, Habitat } from "./world";
const { sin, cos, PI, abs } = Math;
const { smoothstep, damp } = T.MathUtils;
// Section numbers, horizontal and vertical centre, visual span, camera depth, group size, minimum detail.
export const sites: Record<
  string,
  [number[], number, number, number, number, number, number]
> = {
  "yellow-tang": [[0, 1, 6], 0.615, 0.777, 0.062, 6.1, 3, 0],
  "regal-angelfish": [[1, 6], 0.766, 0.279, 0.115, 5, 1, 0],
  "copperband-butterflyfish": [[1, 3, 6], 0.69, 0.678, 0.082, 6.3, 2, 1],
  "royal-gramma": [[0, 2, 3, 5], 0.297, 0.735, 0.061, 6.5, 1, 1],
  mandarinfish: [[2, 6], 0.295, 0.727, 0.087, 5.1, 1, 0],
  "green-chromis": [[1, 2, 3, 5], 0.185, 0.656, 0.047, 7.9, 3, 1],
  "lyretail-anthias": [[1, 2, 6], 0.785, 0.199, 0.054, 8.5, 3, 2],
  "humphead-wrasse": [[4], 0.768, 0.618, 0.181, 6.9, 1, 1],
  "giant-trevally": [[3, 4], 0.468, 0.208, 0.149, 10.8, 1, 2],
  anchovy: [[1, 3, 4], 0.58, 0.285, 0.048, 9.6, 5, 2],
  porcupinefish: [[2], 0.683, 0.276, 0.115, 4.5, 1, 0],
  "southern-stingray": [[4], 0.671, 0.758, 0.223, 5.1, 1, 0],
  "humboldt-squid": [[7], 0.288, 0.662, 0.167, 6.3, 1, 0],
  "moon-jellyfish": [[6, 7], 0.652, 0.591, 0.142, 6.2, 2, 0],
  "lions-mane-jellyfish": [[7], 0.181, 0.375, 0.189, 6.5, 1, 1],
  "purple-sea-urchin": [[1, 3, 5, 6], 0.815, 0.874, 0.064, 4.2, 1, 1],
  shrimp: [[3, 5], 0.777, 0.772, 0.067, 4.03, 2, 1],
  "american-lobster": [[5], 0.267, 0.818, 0.146, 4.05, 1, 0],
  "spotted-moray-eel": [[3, 5], 0.135, 0.743, 0.151, 5.5, 1, 0],
  "cave-entrance": [[3, 5], 0.098, 0.809, 0.34, 6.8, 1, 0],
  "shipwreck-bow": [[3], 0.755, 0.648, 0.479, 10.6, 1, 0],
  "sunken-stone-arch": [[5], 0.23, 0.65, 0.32, 9, 1, 0],
  "marble-bust": [[5], 0.747, 0.682, 0.174, 7.3, 1, 0],
};
export const arrivals = Object.keys(sites);
const lerp = T.MathUtils.lerp;
export function encounterPose(
  name: string,
  i: number,
  r: Reef,
  small: boolean,
  dive: number,
  q: number,
) {
  const [sections, cx, cy, span, d, count, lod] = sites[name];
  const delta = Math.min(...sections.map((s) => abs(s - dive)));
  if (
    delta > 0.91 ||
    q < lod ||
    i >= count - ((small || q === 0) && count > 1 ? 1 : 0)
  )
    return;
  const visibility = 1 - smoothstep(delta, 0.21, 0.91);
  const ix = arrivals.indexOf(name),
    t = r.time,
    age = r.age(name),
    phase = ix * 1.341;
  const burst = envelope(age, 0.64, 1.45, 4.55);
  let x = cx,
    y = cy,
    dist = d,
    roll = 0,
    pitch = 0,
    yaw = 0,
    action = burst,
    size = span * visibility,
    opacity = 1,
    lift = 0;
  const ang = phase + t * (0.16 + (ix % 4) * 0.026) - i * 0.194;
  const loose = i % 2 ? 1 : -1;
  const tide = r.flow;
  if (ix <= 10) {
    const wide = ix === 8 || ix === 9;
    const travel = wide ? 0.41 : ix === 10 ? 0.096 : 0.14;
    x += travel * sin(ang) + i * 0.048;
    y += 0.037 * cos(ang * 1.49) + 0.011 * sin(1.4 * t + i) + i * 0.019 * loose;
    dist += 0.76 * cos(ang) + 0.36 * i;
    if (ix === 0) {
      x += burst * (i - 1) * 0.123;
      y += burst * (i === 1 ? -0.112 : 0.028);
    } else if (ix === 10) {
      action = envelope(age, 0.91, 2.7, 4.52);
      x +=
        envelope(age - 4.1, 1.26, 2.08, 5.1) *
        0.16 *
        Math.sign(cos(phase + (t - age) * 0.212));
    } else if (ix === 2) {
      const hide = envelope(age, 0.99, 2.91, 4.95);
      dist += 4 * hide;
      x = lerp(x, 0.965, hide);
      y = lerp(y, 0.892, hide);
      opacity = 1 - smoothstep(hide, 0.72, 0.93);
    } else if (ix === 5 || ix === 3) {
      const emerge = envelope(r.age("cave-entrance"), 1.79, 3.5, 7);
      x = lerp(x, 0.179 + 0.107 * i, emerge);
      y -= 0.119 * emerge;
      y -= burst * 0.067;
    } else if (ix !== 1) {
      x += 0.085 * loose * burst;
      y -= burst * 0.053;
    }
    yaw = Math.atan2(cos(ang), 0.27 * sin(ang));
    pitch = 0.132 * cos(ang * 1.49);
    roll = 0.061 * sin(ang * 3.7) + (ix === 1 ? 0.27 * burst : 0);
  } else if (ix === 11) {
    const bed = envelope((t + 4) % 19, 2.8, 6, 8.4) * (1 - burst);
    lift = envelope(age, 1.82, 3.1, 7.5);
    x += 0.224 * sin(0.207 * t) - lift * 0.29;
    y += bed * 0.065 - lift * 0.24 + 0.015 * cos(t);
    yaw = Math.atan2(cos(0.207 * t) - lift * 1.6, 0.52 * sin(t * 0.207));
    roll = 0.13 * sin(t * 0.7) - lift * 0.34;
    pitch = 0.18 - 0.28 * lift;
    opacity = 1 - 0.6 * bed;
    dist += bed * 0.3 - lift * 1.4;
  } else if (ix === 12) {
    const jet = envelope(age, 0.92, 3.6, 7.4);
    x += 0.157 * cos(0.223 * t) - jet * 0.465;
    y += 0.053 * sin(0.41 * t) - jet * 0.195;
    roll = 0.44 + 0.53 * sin(t * 0.223) + jet * 0.81;
    yaw = -0.93;
    dist += jet * 1.16;
  } else if (ix === 13 || ix === 14) {
    const kick = envelope(age, 0.49, 1.3, 3.25);
    action = kick;
    x +=
      0.063 * sin(0.33 * t + phase + i) +
      0.021 * tide +
      i * 0.199 +
      0.091 * burst;
    y += 0.107 * cos(t * 0.24 + phase + i * 2) - 0.128 * burst - i * 0.32;
    yaw = -0.34 + 0.26 * sin(0.394 * t + i);
    roll = 0.17 * tide - 0.21 * kick;
    dist += i * 2;
    size *= 1 - i * 0.38;
    opacity = 0.69;
  } else if (ix === 15) {
    y += 0.002 * sin(0.25 * t);
    x += 0.007 * sin(0.083 * t);
    yaw = t * 0.018;
  } else if (ix === 16 || ix === 17 || ix === 18) {
    const retreat = envelope(age, ix === 16 ? 0.38 : 0.79, 3.6, 5.45);
    const dir = ix === 16 ? 1 : -1;
    x += dir * (retreat * 0.225 + 0.022 * sin(t * 0.8 + i) + i * 0.049);
    y += 0.012 * sin(t * 0.7) + retreat * 0.052 + 0.031 * i;
    opacity = 1 - smoothstep(retreat, 0.44, 0.94);
    yaw = ix === 18 ? 0.98 : ix === 16 ? -1.36 : 0.83;
    pitch = ix === 18 ? 0.16 + 0.173 * sin(t * 0.76) : 0.18;
    dist += retreat * 2.6;
    if (ix === 18) {
      x -= 0.036 * (1 + cos(t * 0.68));
      y += 0.013 * cos(t * 0.68);
    }
    action = retreat;
  } else {
    yaw = [0.289, -0.97, 0.27, -0.51][ix - 19];
    roll = [0.03, -0.206, -0.09, 0.114][ix - 19];
    if (ix === 20) pitch = 0.08;
  }
  if (small) {
    if (ix === 0) y = 0.441 - 0.025 * i + 0.015 * sin(ang);
    if (ix === 3) y = 0.365 + 0.026 * cos(ang);
    size *= ix >= 19 ? 1.24 : 1.53;
    if (ix === 12 || ix === 11) y -= 0.112;
  }
  size *= 1 - 0.1 * i;
  return { x, y, size, dist, yaw, roll, pitch, opacity, action, lift };
}
export function projectTarget(
  h: Habitat,
  o: T.Object3D,
  id: string,
  s: number,
  d: number,
  height = 0.64,
) {
  const p = h.project(o.position);
  h.reef.track(
    id,
    p.x / innerWidth,
    p.y / innerHeight,
    s * 0.54,
    (s * height * 0.55 * innerWidth) / innerHeight,
    d,
    o,
  );
}
// Follow the actual displacement of the animal. Damping prevents snapping at a turn.
export function steer() {
  let ready = false,
    angle = 0,
    pitch = 0;
  const prev = new T.Vector3(),
    vel = new T.Vector3(),
    step = new T.Vector3();
  return (
    o: T.Object3D,
    dt: number,
    base: number,
    tilt: number,
    bank: number,
    front = 0,
  ) => {
    if (!ready || dt === 0 || prev.distanceToSquared(o.position) > 1.5) {
      angle = base;
      pitch = tilt;
      vel.set(0, 0, 0);
      ready = true;
    } else {
      step.subVectors(o.position, prev).multiplyScalar(1 / dt);
      vel.lerp(step, 1 - Math.exp(-dt * 8));
      if (vel.lengthSq() > 0.00048) {
        const to = Math.atan2(vel.x, vel.z);
        const diff = Math.atan2(sin(to - angle), cos(to - angle));
        angle += T.MathUtils.clamp(
          diff * (1 - Math.exp(-dt * 8)),
          -dt * 4.45,
          dt * 4.45,
        );
        const incline = -Math.atan2(vel.y, Math.hypot(vel.x, vel.z));
        pitch = damp(pitch, T.MathUtils.clamp(incline, -0.53, 0.53), 4.9, dt);
      }
    }
    prev.copy(o.position);
    o.rotation.set(pitch + 0.23 * tilt, angle + front, bank, "YXZ");
  };
}
// All parts retain a common local coordinate system so the fins follow the vertebrae.
export function fit(model: T.Object3D) {
  const box = new T.Box3().setFromObject(model),
    size = box.getSize(new T.Vector3());
  const pivot = new T.Group();
  model.position.sub(box.getCenter(new T.Vector3()));
  pivot.add(model);
  pivot.updateMatrixWorld(true);
  const parts = new Map<T.Material, T.BufferGeometry[]>();
  pivot.traverse((o) => {
    if (!(o instanceof T.Mesh)) return;
    const g = o.geometry as T.BufferGeometry;
    g.applyMatrix4(o.matrixWorld);
    const k = 2 / Math.max(...size.toArray());
    g.scale(k, k, k);
    if (!parts.has(o.material)) parts.set(o.material, []);
    parts.get(o.material)!.push(g);
  });
  const base = new T.Group();
  for (const [m, geos] of parts) {
    const g = geos.length === 1 ? geos[0] : mergeGeometries(geos)!;
    if (geos.length > 1) geos.forEach((piece) => piece.dispose());
    base.add(new T.Mesh(g, m));
  }
  return base;
}
export function deform(name: string) {
  const ix = arrivals.indexOf(name);
  if (ix < 10) return swimming(name, ix * 1.34, 3 + (ix % 4));
  if (ix === 10)
    return `
  float rear=1.-smoothstep(-.74,-.28,position.z);
  float belly=(1.-rear)*(1.-smoothstep(.56,.94,position.z));
  transformed.x*=mix(.46,1.,reaction)*belly+1.-belly;
  transformed.y*=1.-.42*belly*(1.-reaction)*(1.-.35*position.y);
  transformed.y+=.097*belly*(1.-reaction);
  transformed.x+=.115*rear*sin(time*5.+position.z*2.);
 `;
  if (ix === 11)
    return `transformed.y+=pow(abs(position.x),1.41)*.27*sin(time*2.1+position.z*3.3);transformed.x+=.106*pow(max(-position.z,0.),2.)*sin(time*2.1+position.z*3.);`;
  if (ix === 12)
    return `float u=1.-smoothstep(-1.,.2,position.y);transformed.x+=u*.144*sin(time*2.7+position.y*4.);transformed.z*=1.+.13*sin(time*3.5+position.y);transformed.x*=1.-reaction*u*.42;`;
  if (ix === 13 || ix === 14)
    return `
  float c=sin(time*1.83+position.y*2.3),tent=1.-smoothstep(-1.,.36,position.y);
  transformed.xz*=1.+(.096*c-.21*reaction)*(1.-tent);
  transformed.y+=.083*c-.09*reaction;
  transformed.x+=tent*(.151*sin(position.y*6.+time+position.z)+.08*sin(.62*time));
  transformed.z+=.082*tent*cos(position.y*7.+time);
 `;
  if (ix === 15)
    return `transformed*=1.+(.009+.037*reaction)*sin(position.y*21.+time*2.8+position.x*26.);`;
  if (ix === 16)
    return `transformed.y+=sin(3.3*time+position.z*6.)*.06+.32*reaction*smoothstep(.12,1.,-position.z);transformed.x+=.045*sin(time*6.)*max(0.,position.y);`;
  if (ix === 17)
    return `float claw=smoothstep(.07,.7,position.z);transformed.x+=.064*sign(position.x)*claw*sin(time*3.);transformed.y+=.036*cos(time*7.+position.z*14.)*abs(position.x);`;
  if (ix === 18)
    return `transformed.y-=.093*(.51+.48*sin(time*2.2))*smoothstep(.34,.88,position.z)*(1.-smoothstep(.31,.63,position.y));transformed.x+=.054*sin(time+position.y*2.);`;
  return "";
}
export function encounter(h: Habitat, name: string, model: T.Group) {
  const base = fit(model),
    ix = arrivals.indexOf(name),
    r = h.reef;
  const response = { value: 0 },
    mats: T.MeshStandardMaterial[] = [];
  for (const child of base.children) {
    const m = (child as T.Mesh).material as T.MeshStandardMaterial;
    mats.push(m);
    if (
      (ix >= 13 && ix <= 14) ||
      ix === 2 ||
      ix === 11 ||
      (ix >= 16 && ix <= 18)
    ) {
      m.transparent = true;
      m.depthWrite = ix !== 13 && ix !== 14;
    }
    if (ix === 13 || ix === 14) m.side = T.DoubleSide;
    if (ix === 22) m.color.setRGB(0.41, 0.63, 0.59);
    illuminate(m, h.time, h.light, deform(name), "marine" + name, response);
  }
  const bodies = Array.from({ length: sites[name][5] }, () => {
    const o = base.clone();
    h.container.add(o);
    return { o, turn: steer() };
  });
  return (f: Frame) => {
    const { width: w, height: ht, t, dive, compact, dt } = f;
    bodies.forEach(({ o, turn }, i) => {
      const p = encounterPose(name, i, r, compact, dive, f.quality);
      o.visible = !!p && p.opacity > 0.003;
      if (!p || !o.visible) return;
      const u = Math.hypot(((f.mx - p.x) * w) / ht, f.my - p.y);
      const near = r.pointerActive ? 1 - smoothstep(u, 0.025, 0.137) : 0;
      response.value = Math.max(p.action, ix === 15 ? near : 0);
      if (ix === 19 && near > 0.57 && r.age(name) > 7) {
        r.fire("cave-entrance", p.x, p.y, true);
        r.fire("spotted-moray-eel", p.x, p.y, true);
      }
      if (ix === 18 && near > 0.65 && r.age(name) > 7)
        r.fire(name, p.x, p.y, true);
      const len = p.size * Math.min(w, ht * 1.8);
      const avoid = ix <= 9 ? near * 0.026 : 0;
      o.position.set(
        (((p.x - 0.5) * w + Math.sign(p.x - f.mx) * avoid * ht) * p.dist) / 5,
        (((0.5 - p.y) * ht + Math.sign(f.my - p.y) * avoid * ht) * p.dist) / 5,
        5 - p.dist,
      );
      o.scale.setScalar((len * p.dist) / 10);
      if (ix <= 11) turn(o, dt, p.yaw, p.pitch, p.roll);
      else o.rotation.set(p.pitch, p.yaw, p.roll, "YXZ");
      if (ix === 1) {
        const target =
          (Math.sign(Math.sin(o.rotation.y) || 1) * Math.PI) / 2 -
          Math.atan2((p.x - 0.5) * w, 5);
        o.rotation.y +=
          Math.atan2(sin(target - o.rotation.y), cos(target - o.rotation.y)) *
          p.action;
      }
      if (ix === 11) o.rotation.x += 0.18 - p.lift * 0.17;
      for (const m of mats) {
        m.opacity = p.opacity;
        if (ix === 13 || ix === 14) {
          m.emissive.setHex(ix === 13 ? 0x63bfd7 : 0xbe552f);
          m.emissiveIntensity = 0.31 + 0.08 * sin(t * 1.83) + p.action * 0.59;
        } else if (ix === 22) {
          m.emissive.setHex(0x69acad);
          m.emissiveIntensity = 0.035 + 0.24 * near;
        }
      }
      if (ix === 20 || ix === 21) return;
      projectTarget(
        h,
        o,
        name,
        len / w,
        p.dist,
        ix === 12 || ix === 14 ? 1.35 : ix >= 10 ? 0.94 : 0.58,
      );
    });
  };
}
