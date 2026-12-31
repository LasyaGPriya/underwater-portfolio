import { envelope, type Reef } from "./interaction";
import { steer, projectTarget } from "./encounters";
import * as T from "three";
import type { Habitat, Frame } from "./world";
import { illuminate, swimming } from "../shaders/water";

export const lagoonModels = [
  "bottlenose-dolphin",
  "blue-tang-fish",
  "yellow-boxfish",
  "mahi-mahi-fish",
];
// The smaller dolphin follows the same arc with a slight delay.
// Each type of reef fish has its own stretch of water and swimming rhythm.
export const paths = [
  { row: 0, phase: 0, size: 0.176, speed: 2.85 },
  { row: 0, phase: 1.61, size: 0.122, speed: 3.44 },
  { row: 1, phase: 2.1, size: 0.086, speed: 5.3 },
  { row: 1, phase: 4.7, size: 0.057, speed: 6.7 },
  { row: 2, phase: 3.65, size: 0.069, speed: 4.1 },
  { row: 3, phase: 0.41, size: 0.101, speed: 5.55 },
  { row: 1, phase: 0.47, size: 0.04, speed: 6.8 },
];
export function pass(
  i: number,
  t: number,
  small: boolean,
  depth: number,
  quality: number,
  reef?: Reef,
) {
  const { row, phase, size, speed } = paths[i];
  const age = reef?.age(lagoonModels[row]) ?? 100;
  const turn = envelope(age, 0.94, 1.7, 4.72);
  if (row === 0 && reef) t = reef.podTime;
  const cycle = t * speed + phase;
  const visible =
    depth < 6.48 &&
    (row === 0
      ? depth < 1.72 || Math.abs(depth - 4) < 0.9
      : depth < 2.8 || depth > 5.52) &&
    (i < 3 || i === 4 || (quality >= 1 && (!small || i === 3))) &&
    (quality > 1 || i < 6);
  let x = 0,
    y = 0,
    dx = 0,
    pitch = 0;
  if (row === 0) {
    const a = (t - i * 1.34) * 0.127 + 0.086;
    x =
      0.5 +
      (0.346 + (small ? 0.034 : 0)) * Math.sin(a) -
      i * (small ? 0.16 : 0.103) * Math.cos(a);
    y =
      (small ? 0.125 : 0.195) +
      (small ? 0.014 : 0.036) * Math.sin(2 * a + 0.35) +
      0.012 * Math.cos(cycle * 0.5) +
      (small ? 0.019 : 0.038) * i;
    dx = Math.cos(a);
    pitch = 0.08 * Math.sin(cycle - 0.5) + 0.09 * Math.sin(2 * a + 0.68);
  } else {
    const a = t * (row === 3 ? 0.162 : row === 2 ? 0.316 : 0.236) + phase;
    const center = [0, 0, 0.472, 0.425, 0.874, 0.216, 0.522][i];
    x = center + 0.138 * Math.sin(a);
    y =
      [0, 0, 0.707, 0.791, 0.689, 0.187, 0.73][i] +
      0.035 * Math.sin(a * 1.44) +
      0.015 * Math.sin(t * 0.62 + phase);
    if (small) {
      x = 0.5 + (row === 1 ? 0.29 : 0.412) * Math.sin(a);
      y =
        (i === 4 ? 0.406 : i === 3 ? 0.422 : 0.382) +
        0.035 * Math.sin(a * 1.64);
    }
    dx = Math.cos(a);
    pitch = 0.083 * Math.cos(a * 1.44);
  }
  const hide = row === 1 ? envelope(age, 0.91, 2.8, 5.31) : 0;
  if (row === 0) {
    x -= turn * 0.104;
    y += turn * 0.061;
    pitch += 0.21 * Math.sin(Math.PI * turn);
  } else if (row === 1) {
    const side = i === 3 ? 0.055 : 0.946;
    x = T.MathUtils.lerp(x, side, hide);
    y = T.MathUtils.lerp(y, 0.908, hide);
  } else y -= turn * 0.085;
  const len =
    size *
    (small ? (row === 0 ? 1.43 : 1.45) : 1) *
    (1 + 0.067 * Math.sin(0.54 * t + phase));
  return {
    x,
    y,
    dx,
    len,
    pitch,
    visible: visible && hide < 0.88,
    cycle,
    hide,
    turn,
  };
}

export function lagoonGroup(h: Habitat, row: number, model: T.Object3D) {
  let source: T.Mesh | undefined;
  model.traverse((o) => {
    if (!source && o instanceof T.Mesh) source = o;
  });
  const g = source!.geometry;
  g.center();
  g.computeBoundingBox();
  const s = 2 / g.boundingBox!.getSize(new T.Vector3()).z;
  g.scale(s, s, s);
  const swimmers = paths.flatMap(({ row: r, phase, speed }, i) => {
    if (row !== r) return [];
    const mat = (source!.material as T.MeshStandardMaterial).clone();
    if (row === 1) mat.transparent = true;
    if (row === 0) {
      mat.color.multiplyScalar(1.46);
      mat.roughness = 0.37;
    }
    const name = lagoonModels[row];
    illuminate(mat, h.time, h.light, swimming(name, phase, speed), name + i);
    const body = new T.Mesh(g, mat);
    h.container.add(body);
    return [{ body, i, steerBody: steer() }];
  });
  (source!.material as T.MeshStandardMaterial).dispose();
  return ({ t, dive, width, height, quality, compact, dx, dy, dt }: Frame) => {
    for (const { body, i, steerBody } of swimmers) {
      const p = pass(i, t, compact, dive, quality, h.reef);
      body.visible = p.visible;
      if (row === 1)
        body.material.opacity = 1 - T.MathUtils.smoothstep(p.hide, 0.51, 0.86);
      if (!p.visible) {
        if (i === 0) h.reef.podRange = 10;
        continue;
      }
      const dist =
        (row === 0 ? 8.9 + i * 1.24 : 5.94 + i * 0.18) +
        0.54 * Math.cos(t * 0.42 + i) +
        2.22 * p.hide -
        (row === 0 ? 1.9 * p.turn : 0);
      if (i === 0) {
        h.reef.podX = p.x;
        h.reef.podRange = dist / 9;
      }
      const px = (p.x - 0.5) * width,
        py = (0.5 - p.y) * height;
      const z =
        0.32 * Math.sin(t * (row === 0 ? 0.127 : 0.236) + paths[i].phase);
      body.position.set(
        (px * dist) / 5 + 0.08 * dx,
        (py * dist) / 5 - 0.06 * dy,
        5 - dist,
      );
      body.scale.setScalar(
        (p.len * Math.min(width, height * 1.79) * dist) / 10,
      );
      steerBody(
        body,
        dt,
        Math.atan2(p.dx, z) - Math.atan2(px, 5),
        p.pitch,
        0.082 * Math.sin(p.cycle * 0.58) + p.turn * 0.32,
      );
      projectTarget(
        h,
        body,
        lagoonModels[row],
        (body.scale.x * 10) / width / dist,
        dist,
        row === 0 ? 0.48 : 0.85,
      );
    }
  };
}
