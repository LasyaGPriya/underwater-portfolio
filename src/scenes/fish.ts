import { envelope } from "./interaction";
import { projectTarget, steer } from "./encounters";
import { whalePass } from "./visitors";
import * as T from "three";
import { illuminate, swimming } from "../shaders/water";
import type { Frame, Habitat } from "./world";

// Name, initial horizontal and vertical anchor, apparent length, distance, cruising rate, level.
const species: [string, number, number, number, number, number, number][] = [
  ["clownfish", 0.423, 0.777, 0.076, 4.6, 0.28, 0],
  ["moorish-idol", 0.928, 0.21, 0.048, 8, 0.255, 0],
  ["longnose-butterflyfish", 0.778, 0.79, 0.06, 6.7, 0.27, 0],
  ["parrotfish", 0.413, 0.206, 0.063, 10, 0.18, 0],
  ["giant-manta-ray", 0.46, 0.23, 0.207, 11.5, 0.092, 0],
  ["lionfish", 0.855, 0.525, 0.106, 7.9, 0.136, 1],
  ["titan-triggerfish", 0.53, 0.235, 0.051, 9.4, 0.19, 1],
  ["bottlenose-dolphin", 0.13, 0.255, 0.138, 13.5, 0.17, 1],
  ["humpback-whale", 0.5, 0.325, 0.54, 12.4, 0.098, 0],
  ["giant-grouper", 0.75, 0.78, 0.106, 10.5, 0.105, 2],
  ["bluefin-tuna", 0.18, 0.23, 0.104, 12, 0.15, 2],
  ["flying-fish", 0.73, 0.177, 0.045, 10.7, 0.23, 2],
  ["great-barracuda", 0.34, 0.76, 0.084, 11.7, 0.177, 2],
];
export const reefSpecies = species.map(([name]) => name);
function normalized(obj: T.Object3D) {
  let source: T.Mesh | undefined;
  obj.traverse((c) => {
    if (c instanceof T.Mesh && !source) source = c;
  });
  const geo = source!.geometry as T.BufferGeometry,
    mat = source!.material as T.MeshStandardMaterial;
  geo.center();
  geo.computeBoundingBox();
  const len = geo.boundingBox!.getSize(new T.Vector3()).z;
  geo.scale(2 / len, 2 / len, 2 / len);
  return { geo, mat };
}
export function reefFish(h: Habitat, index: number, model: T.Object3D) {
  const [name, x, y, size, depth, speed, lod] = species[index];
  const { geo, mat } = normalized(model);
  const phase = index * 2.12,
    rate = index === 8 ? 1.93 : 1.65 + speed * 13;
  const response = { value: 0 };
  const spine =
    name === "lionfish"
      ? `
    float fan=smoothstep(.16,.64,abs(position.x));
    transformed.x*=1.+fan*.34*reaction;
    transformed.y+=fan*.133*reaction+.049*fan*sin(time*2.+position.z*5.);
  `
      : "";
  illuminate(
    mat,
    index === 8 ? response : h.time,
    h.light,
    swimming(name, phase, rate) + spine,
    name,
    response,
  );
  const fish = new T.Mesh(geo, mat);
  h.container.add(fish);
  const drift = new T.Vector2(),
    turn = steer(),
    r = h.reef;
  const pair = index === 2 ? fish.clone() : undefined;
  if (pair) h.container.add(pair);
  const zones = [
    [0, 1, 2, 3, 6],
    [0, 1, 3, 6],
    [0, 1, 6],
    [1, 2, 4, 6],
    [4, 5, 6, 7],
    [1, 2, 3],
    [1, 2, 5],
    [],
    [],
    [3, 4, 5],
    [4, 7],
    [0, 1, 3],
    [3, 4, 7],
  ][index];
  let grazing = false;
  const large = name === "giant-manta-ray" || index === 7 || index === 8;
  return ({
    width: w,
    height: ht,
    t,
    dt,
    dive,
    quality,
    compact,
    mx,
    my,
  }: Frame) => {
    if (index === 8) {
      response.value = r.whaleTime;
      const p = whalePass(r.whaleTime, compact, dive);
      fish.visible = p.visible;
      if (!p.visible) return;
      const dist = 12.4 + 0.83 * Math.cos(t * 0.76);
      fish.position.set(
        ((p.x - 0.5) * w * dist) / 5,
        ((0.5 - p.y) * ht * dist) / 5,
        5 - dist,
      );
      fish.scale.setScalar((p.width * Math.min(w, ht * 1.82) * dist) / 10);
      fish.rotation.set(
        0.104 + p.angle,
        1.5 * p.direction - Math.atan2((p.x - 0.5) * w, 5),
        -0.14 + 0.057 * Math.sin(p.cycle),
        "YXZ",
      );
      projectTarget(
        h,
        fish,
        name,
        p.width * Math.min(1, (ht * 1.82) / w),
        dist,
        0.46,
      );
      return;
    }
    const window =
      1 -
      T.MathUtils.smoothstep(
        Math.min(...zones.map((z) => Math.abs(z - dive))),
        0.32,
        0.88,
      );
    const age = r.age(name),
      burst = envelope(age, 0.82, 1.64, 4.96);
    response.value = burst;
    fish.visible =
      window > 0.02 &&
      (lod <= quality || (index === 5 && Math.abs(dive - 2) < 0.61)) &&
      (!compact || index < 7 || quality === 2);
    if (pair) pair.visible = fish.visible && !compact;
    if (!fish.visible) return;
    const direction = index % 2 ? 1 : -1;
    const angle = speed * t,
      arc = large ? 0.62 : 0.195;
    const start = large ? 0.5 : T.MathUtils.clamp(x, 0.155, 0.88);
    const gate = large ? Math.cos(phase + angle) : Math.sin(angle) * direction;
    let px = start + arc * gate;
    let py =
      y +
      0.045 * Math.sin(angle * 1.29 + phase) +
      0.022 * Math.sin(t * 0.54 + phase);
    let dist =
      depth +
      (large ? 2 : 1.48) * Math.cos(angle + (large ? 1.57 : 0)) +
      0.32 * Math.sin(1.32 * angle + phase);
    const hide =
      index === 0 || index === 2
        ? Math.max(
            envelope(age, 0.84, 3.2, 5.37),
            index === 0 ? 0.96 * envelope((t + 5) % 23, 1.42, 3.6, 6.4) : 0,
          )
        : 0;
    const feed =
      index === 3 ? Math.max(envelope((t + 9) % 18, 3, 5.2, 8.6), burst) : 0;
    if (index === 0) {
      px = 0.332 + 0.105 * Math.cos(angle);
      py = 0.763 + 0.043 * Math.sin(angle * 1.53);
    }
    if (index === 3) {
      px = T.MathUtils.lerp(px, 0.164, feed);
      py = T.MathUtils.lerp(py, 0.782 + 0.009 * Math.sin(t * 8), feed);
      if (feed > 0.94 && !grazing) r.onCue?.("graze", px, py);
      grazing = feed > 0.94;
    }
    if (hide) {
      px = T.MathUtils.lerp(px, index === 0 ? 0.252 : 0.95, hide);
      py = T.MathUtils.lerp(py, index === 0 ? 0.947 : 0.894, hide);
      dist += hide * 2.76;
    }
    if (index === 4) {
      px = 0.68 + 0.242 * Math.sin(angle * 1.64 + 0.28) - burst * 0.278;
      py = 0.305 + 0.071 * Math.cos(angle * 1.7) - 0.169 * burst;
      dist -= 3.05 * burst;
    } else if (index !== 3 && index !== 0 && index !== 2) {
      px += direction * 0.087 * burst;
      py -= burst * 0.087;
    }
    if (!large && py < 0.53)
      py += 0.131 * r.shadow * Math.exp(-((px - r.whaleX) ** 2) * 21);
    const ux = ((px - mx) * w) / ht,
      uy = py - my;
    const avoid =
      (r.pointerActive ? 1 : 0) *
      (1 - T.MathUtils.smoothstep(Math.hypot(ux, uy), 0, 0.18));
    let separate = 0;
    for (let j = 0; j < r.targetCount; j++) {
      const a = r.targets[j];
      if (
        a.rx > 0.106 ||
        Math.abs(dist - a.distance) > 2.8 ||
        a.id.startsWith("bubble")
      )
        continue;
      const diff = Math.hypot(((px - a.x) * w) / ht, py - a.y);
      separate += Math.sign(py - a.y) * Math.max(0.0, 0.079 - diff) * 0.74;
    }
    const edge = Math.max(0, Math.abs(px - 0.5) - 0.34);
    drift.x = T.MathUtils.damp(drift.x, Math.sign(ux) * avoid * 0.052, 3, dt);
    drift.y = T.MathUtils.damp(
      drift.y,
      Math.sign(uy) * avoid * 0.061 +
        separate -
        Math.max(0, py - 0.59) * edge * 1.64,
      3,
      dt,
    );
    const s =
      ((Math.min(w, ht * 1.85) * size * 0.5 * depth) / 5) *
      (compact ? 1.35 : 1);
    fish.scale.setScalar(s * window * (index === 4 ? 1 + burst * 0.58 : 1));
    if (index === 0 || index === 2) {
      mat.transparent = true;
      mat.opacity = 1 - T.MathUtils.smoothstep(hide, 0.59, 0.94);
      if (hide > 0.94) {
        fish.visible = false;
        if (pair) pair.visible = false;
        return;
      }
    }
    fish.position.set(
      ((px - 0.5 + drift.x) * w * dist) / 5,
      ((0.5 - py - drift.y) * ht * dist) / 5,
      5 - dist,
    );
    const vx = large ? -Math.sin(angle + phase) : direction * Math.cos(angle);
    const vz = Math.sin(angle + (large ? 1.57 : 0));
    turn(
      fish,
      dt,
      Math.atan2(vx, vz * 0.68),
      0.087 * Math.sin(angle * 1.35 + phase),
      0.102 * Math.cos(t * 0.87 + phase) - burst * 0.24,
    );
    fish.rotation.x += feed * 0.34;
    const len = (fish.scale.x * 10) / (dist * w);
    projectTarget(h, fish, name, len, dist, index === 4 ? 0.83 : 0.66);
    if (pair && pair.visible) {
      pair.position.copy(fish.position);
      pair.position.x -= (0.073 * w * dist) / 5;
      pair.position.y += (0.048 * ht * dist) / 5;
      pair.rotation.copy(fish.rotation);
      pair.rotation.z += 0.085 * Math.cos(t * 1.42);
      pair.scale.copy(fish.scale).multiplyScalar(0.79);
      projectTarget(h, pair, name, len * 0.79, dist);
    }
  };
}

// Small spatial neighbourhood per school. One draw call renders all the sardines.
export function shoal(h: Habitat, model: T.Object3D) {
  const { geo, mat } = normalized(model);
  illuminate(mat, h.time, h.light, swimming("sardine", 0, 8.8), "sardine");
  mat.metalness = 0.14;
  mat.roughness = 0.36;
  const max = 84;
  const school = new T.InstancedMesh(geo, mat, max),
    tmp = new T.Object3D();
  school.frustumCulled = false;
  school.instanceMatrix.setUsage(T.DynamicDrawUsage);
  h.container.add(school);
  const members = Array.from({ length: max }, (_, i) => ({
    p: new T.Vector3(
      Math.sin(i * 32.7) * 1.73,
      Math.cos(i * 16.5) * 0.51,
      Math.sin(i * 4.21) * 0.76,
    ),
    v: new T.Vector3(0.59, 0, 0.15),
  }));
  const force = new T.Vector3(),
    diff = new T.Vector3(),
    target = new T.Vector3(),
    mouse = new T.Vector3();
  return ({ quality, t, dt, width, height, mx, my, compact, dive }: Frame) => {
    const count = [12, 36, 84][quality] / (compact ? 2 : 1);
    school.count = count;
    const r = h.reef;
    const flee = envelope(r.age("sardine-fish"), 0.38, 1.6, 3.45);
    mat.emissive
      .setRGB(0.13, 0.176, 0.228)
      .multiplyScalar(
        0.3 + 0.35 * flee + 0.39 * Math.pow(Math.cos(t * 0.175 + 0.78), 10),
      );
    const dodge = envelope(r.age("cave-entrance"), 1.2, 2.5, 4);
    for (let i = 0; i < count; i++) {
      const { p, v } = members[i],
        band = i % 2,
        dist = band ? 12.3 : 10.6;
      const a = t * 0.175 + band * 3.9;
      const x = 0.24 * Math.sin(a + 0.78) + 0.065,
        y = (band ? -0.248 : 0.284) + 0.054 * Math.sin(a * 1.19);
      const w = (width * dist) / 5,
        ht = (height * dist) / 5;
      target.set(
        Math.sin(a * 1.32) * 1.08,
        0.19 * Math.sin(a * 2.4),
        Math.cos(a * 1.2),
      );
      force.subVectors(target, p).multiplyScalar(0.28);
      for (let j = band; j < count; j += 2) {
        if (i === j) continue;
        const other = members[j];
        diff.subVectors(p, other.p);
        const r = diff.lengthSq();
        if (r < 0.126) force.addScaledVector(diff, 0.24 / (r + 0.006));
        if (r < 1.24) {
          force.addScaledVector(other.v, 0.088);
          force.addScaledVector(v, -0.088);
          force.addScaledVector(diff, -0.014);
        }
      }
      mouse.set((mx - 0.5 - x) * w, (0.5 - my - y) * ht, p.z);
      diff.subVectors(p, mouse);
      if (r.pointerActive && diff.lengthSq() < 2)
        force.addScaledVector(diff, 2.62);
      const fx = x + 0.5 + p.x / w,
        fy = 0.5 - y - p.y / ht;
      const wave =
        r.shadow *
        (1 -
          T.MathUtils.smoothstep(
            Math.hypot(fx - r.whaleX, fy - r.whaleY),
            0.04,
            0.32,
          ));
      force.y += Math.sign(fy - r.whaleY) * wave * 1.92;
      force.x += flee * 2.33 * Math.sin(i * 1.31) + dodge * 0.83;
      force.y += flee * 2.62 * Math.cos(i * 2.5);
      if (fy > 0.679 && Math.abs(fx - 0.5) > 0.293) force.y += 0.98;
      if (dive > 2.3 && dive < 3.8) {
        const rock = (fx - 0.78) ** 2 + (fy - 0.635) ** 2;
        if (rock < 0.027) {
          force.y += (0.635 - fy) * 7;
          force.x += (fx - 0.78) * 6;
        }
      }
      if (dive < 6.74) r.track("sardine-fish", fx, fy, 0.014, 0.016, dist);
      force.y += 0.061 * Math.sin(i * 1.73 + t) - p.y * 0.48;
      force.x += 0.19 * Math.cos(a + 0.78);
      v.addScaledVector(force, dt).clampLength(0.1, 0.83 + 1.6 * flee);
      p.addScaledVector(v, dt);
      tmp.position.set(x * w + p.x, y * ht + p.y, 5 - dist + p.z);
      tmp.scale.setScalar(
        (0.165 + 0.044 * Math.sin(i * 3.16)) * (compact ? 0.62 : 1),
      );
      tmp.rotation.set(
        -v.y * 0.45,
        Math.atan2(
          v.x + w * 0.042 * Math.cos(a + 0.78),
          v.z + 0.22 * Math.sin(a),
        ),
        v.y * 0.23,
        "YXZ",
      );
      tmp.updateMatrix();
      school.setMatrixAt(i, tmp.matrix);
    }
    school.visible = dive < 6.74;
    school.instanceMatrix.needsUpdate = true;
  };
}
