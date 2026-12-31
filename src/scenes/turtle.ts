import * as T from "three";
import { illuminate } from "../shaders/water";
import type { Frame, Habitat } from "./world";
import { strokeClock } from "./motion";

export function turtle(
  scene: T.Object3D,
  time: T.IUniform<number>,
  light: T.IUniform<number>,
  h?: Habitat,
) {
  const shell = new T.Group(),
    pitch = new T.Group();
  shell.add(pitch);
  pitch.add(scene);
  scene.position.y = -0.315;
  scene.traverse((m) => {
    if (m instanceof T.SkinnedMesh) {
      m.frustumCulled = false;
      illuminate(m.material, time, light);
      m.material.color.setRGB(1.24, 1.065, 0.96);
    }
  });
  const joint = (name: string) => scene.getObjectByName(name) as T.Bone;
  const neck = joint("neck"),
    head = joint("head");
  const fins = [1, -1].map((sign) => {
    const end = sign > 0 ? "L" : "R";
    return {
      sign,
      front: joint("front" + end),
      tip: joint("tip" + end),
      back: joint("rear" + end),
    };
  });
  const advance = strokeClock();
  // Joint angles trace a fast power stroke and a slower folded recovery.
  // The outer edge flexes after the shoulder, then trails as the turtle glides.
  function pose(cycle: number, turn: number, nod: number, bank: number) {
    const a = cycle - 0.94;
    const beat = a + 0.31 * Math.sin(a - 0.46);
    for (const { sign, front, tip, back } of fins) {
      const phase = beat + sign * (0.11 + 0.34 * bank);
      front.rotation.set(
        0.16 * Math.cos(phase - 0.24),
        sign * (0.26 * Math.cos(phase + 0.38) + 0.044),
        sign * (0.36 + 0.525 * Math.sin(phase)),
      );
      tip.rotation.set(
        0.095 * Math.sin(phase - 0.43),
        sign * 0.18 * Math.cos(phase - 0.61),
        sign * (0.15 + 0.31 * Math.sin(phase - 0.8)),
      );
      back.rotation.set(
        0.2 * Math.sin(phase - 1 + sign),
        sign * (0.19 * Math.cos(phase - 1.4) + bank),
        sign * 0.17 * Math.sin(phase - 0.54),
      );
    }
    neck.rotation.set(0.52 * nod, 0.46 * turn, -0.3 * bank);
    head.rotation.set(
      0.64 * nod + 0.041 * Math.cos(beat),
      0.62 * turn,
      0.23 * bank,
    );
  }
  function swim({
    dive,
    t,
    compact,
    width,
    height,
    dx,
    dy,
    tap,
    tapX,
    tapY,
    paused,
  }: Frame) {
    const path = advance(
      t,
      h ? 0 : tap,
      tapX,
      tapY,
      compact,
      paused,
      dx + 0.5,
      dy + 0.5,
      (h?.reef.age("turtle") ?? 1) < 0.1,
    );
    const { cycle, zoom, bank, impulse } = path;
    const turn =
      -path.away * 0.34 +
      0.19 * Math.sin(t * 0.85 + 0.5) +
      0.16 * dx +
      0.12 * impulse;
    const nod = 0.097 * Math.cos(t * 1.09) + 0.14 * dy - 0.08 * impulse;
    pose(cycle, turn, nod, bank);
    const recede = T.MathUtils.smoothstep(dive, 0, 1.6);
    const pass = Math.exp(-((dive - 4) ** 2) * 2.8);
    const distance = 5.43 / zoom + recede * 2.8,
      away = distance / 5;
    const x = (path.x - 0.5 + 0.054 * recede + 0.021 * dx) * width;
    const y = (0.5 - path.y - 0.015 * dy) * height;
    const exit = 1 - T.MathUtils.smoothstep(dive, 0.92, 1.98) + pass;
    shell.visible = exit > 0.005;
    shell.position.set(
      x * away + (1 - exit) * width * 1.06,
      y * away + recede * 0.18,
      5 - distance,
    );
    shell.scale.setScalar(
      Math.min(
        width * (compact ? 0.746 : 0.41),
        height * (compact ? 0.362 : 0.709),
      ) *
        (1 - 0.32 * recede),
    );
    shell.rotation.set(
      0,
      -0.91 -
        path.away * 1.02 -
        Math.atan2(x, 5) +
        0.126 * Math.sin(t * 0.64) +
        dx * 0.082 +
        0.095 * impulse,
      bank - 0.061,
      "YXZ",
    );
    if (h && shell.visible) {
      const c = h.project(shell.position),
        r = (shell.scale.x * 5) / (width * distance);
      h.reef.track(
        "turtle",
        c.x / innerWidth,
        c.y / innerHeight,
        r * 0.52,
        (r * 0.35 * width) / height,
        distance,
        shell,
      );
    }
    pitch.rotation.set(
      0.34 + 0.09 * Math.sin(0.73 * t - 1.05) + (compact ? 0.16 : 0),
      0,
      -0.115 + 0.069 * Math.cos(cycle - 0.45),
    );
  }
  return { shell, swim, pose };
}
