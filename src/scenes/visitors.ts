import * as T from "three";
import { buildOctopus } from "./octopus";
import type { Habitat, Frame } from "./world";
import { envelope, type Reef } from "./interaction";
const { sin, PI } = Math;

export function octoTrack(
  i: number,
  small: boolean,
  t: number,
  depth: number,
  reef: Reef,
) {
  const elapsed = reef.inkAge[i];
  const jet = envelope(elapsed, 0.51, 3.8, 5.8);
  const crawl = envelope(reef.age("crawl" + i), 2.3, 3.6, 6);
  const dir = i === 0 ? 1 : -1;
  const x =
    (small ? (i ? 0.892 : 0.107) : i ? 0.924 : 0.09) +
    0.023 * sin(0.55 * t + i) +
    dir * (0.054 * crawl - jet * (small ? 0.33 : 0.246));
  const y =
    (small ? (i ? 0.352 : 0.165) : i ? 0.612 : 0.819) +
    0.014 * sin(0.89 * t + i * 3) -
    jet * (small ? 0.041 : -0.036) +
    0.022 * sin(depth * 1.4);
  const local = 1 - T.MathUtils.smoothstep(depth, 5.9, 6.95);
  const size =
    local *
    (small ? 0.211 : i ? 0.111 : 0.119) *
    (1 + 0.05 * sin(1.18 * t + 3 * i));
  return {
    x,
    y,
    size,
    cycle: 1.84 * t + i * 1.56 + 3.57 * jet,
    roll: 0.12 * sin(t * 0.84 + 3 * i) - dir * jet * 0.41,
    jet,
  };
}
export function whalePass(t: number, small: boolean, dive: number) {
  const sec = t + 2.95;
  const direction = Math.floor(sec / 28) % 2 ? 1 : -1;
  const p = sec % 28;
  const x = 0.5 + direction * (p - 11.6) * (small ? 0.11 : 0.098);
  const y =
    (small ? 0.286 : 0.325) +
    0.052 * sin(t * 0.54 + 0.48) +
    0.057 * sin(dive * 0.82);
  return {
    x,
    y,
    direction,
    width: small ? 0.87 : 0.54,
    angle: 0.055 * sin(t * 1.32),
    cycle: 1.93 * t,
    visible: x > -0.5 && x < 1.5,
  };
}

export function oceanVisitors(h: Habitat, reef: Reef) {
  const pair = [buildOctopus(0), buildOctopus(1)];
  h.container.add(...pair.map((o) => o.root));
  let last = -1;
  return ({ compact, width, height, t, dive, quality }: Frame) => {
    const refresh = t - last > 1 / [15, 24, 36][quality] || last < 0;
    if (refresh) last = t;
    const k = Math.min(width, height * 1.78);
    pair.forEach(({ root, pose }, i) => {
      const a = octoTrack(i, compact, t, dive, reef);
      root.visible = a.jet < 0.998 && a.size > 0.001;
      const dist = 4.16 + 0.26 * sin(0.51 * t + i) + 3.66 * a.jet;
      const px = (a.x - 0.5) * width;
      root.position.set(
        (px * dist) / 5,
        ((0.5 - a.y) * height * dist) / 5,
        5 - dist,
      );
      root.scale.setScalar((k * a.size * (dist - 3.18 * a.jet)) / 12);
      if (refresh) pose(a.cycle);
      root.rotation.order = "ZYX";
      root.rotation.y =
        (i ? -0.33 : 0.33) + 0.2 * sin(a.cycle) - Math.atan2(px, 5);
      root.rotation.z = a.roll;
      const target = h.project(root.position);
      const w = Math.min(innerWidth, innerHeight * 1.78) * a.size;
      reef.anchor(
        4 + i,
        target.x,
        target.y - 0.027 * w,
        w * 0.91,
        w * 0.92,
        a.jet < 0.1 && a.size > 0.001,
      );
    });
  };
}
export function drawOctopuses(
  ctx: CanvasRenderingContext2D,
  sheet: HTMLImageElement,
  t: number,
  small: boolean,
  dive: number,
  w: number,
  h: number,
  reef: Reef,
) {
  for (let i = 0; i < 2; i++) {
    const a = octoTrack(i, small, t, dive, reef),
      f = Math.floor((a.cycle * 20) / (2 * PI)) % 20;
    const span = Math.min(w, h * 1.78) * a.size;
    ctx.save();
    ctx.translate(w * a.x, h * a.y);
    ctx.rotate(-a.roll);
    ctx.drawImage(
      sheet,
      (f % 10) * 208,
      (2 * i + Math.floor(f / 10)) * 208,
      208,
      208,
      -span / 2,
      -span / 2,
      span,
      span,
    );
    ctx.restore();
    reef.anchor(
      4 + i,
      w * a.x,
      h * a.y - 0.027 * span,
      span * 0.9,
      span * 0.9,
      a.jet < 0.1 && a.size > 0.001,
    );
  }
}
