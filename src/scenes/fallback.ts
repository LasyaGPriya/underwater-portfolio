import { arrivals, encounterPose, sites } from "./encounters";
import { envelope } from "./interaction";
import { sandCanvas } from "./burrow";
import { drawOctopuses, whalePass } from "./visitors";
import type { DiveState } from "./world";
import { strokeClock } from "./motion";
import { reefLayout, makeReef, crabPose } from "./interaction";
import { pass, paths } from "./lagoon";
const ease = (a: number, b: number, y: number) => {
  const t = Math.max(0, Math.min(1, (y - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const { sin, cos, PI } = Math;

// The non-WebGL renderer uses frame sheets exported from the skinned GLBs.
// All particles, paths, pointing, scroll and playback are still evaluated locally.
export function lightOcean(
  root: HTMLElement,
  state: DiveState,
  asset: (p: string) => string,
) {
  const canvas = document.createElement("canvas"),
    ctx = canvas.getContext("2d", { alpha: false })!;
  const advance = strokeClock(),
    bank = sandCanvas();
  const reef = state.reef ?? makeReef();
  let lastEpoch = -1;
  let gone = false,
    t = 0,
    then = 0,
    req = 0,
    depth = state.depth,
    x = 0.5,
    y = 0.5,
    pulse = -3,
    tap = 0,
    tx = 0,
    ty = 0,
    lastDepth = -1,
    lastQ = -1;
  const img = async (name: string) => {
    const image = new Image();
    image.src = asset("textures/" + name + ".webp");
    await image.decode();
    return image;
  };
  const motes = Array.from({ length: 360 }, () => [
    Math.random(),
    Math.random(),
    Math.random(),
  ]);
  const render = async () => {
    const [
      home,
      tiles,
      glide,
      fins,
      shells,
      lagoon,
      octopuses,
      humpback,
      shelf,
    ] = await Promise.all(
      [
        "sun",
        "atlas",
        "glide",
        "fins",
        "shells",
        "lagoon",
        "octopuses",
        "humpback",
        "shelf",
      ].map(img),
    );
    if (gone) return;
    root.prepend(canvas);
    root.dataset.renderer = "canvas";
    function tick(stamp: number) {
      if (gone || document.hidden) return;
      req = requestAnimationFrame(tick);
      const w = innerWidth,
        h = innerHeight;
      const small =
        matchMedia("(max-width:800px),(max-aspect-ratio:9/10)").matches &&
        !matchMedia("(max-height:600px) and (orientation:landscape)").matches;
      const q = state.quality < 0 ? (small ? 1 : 2) : state.quality;
      const ratio = Math.min([0.8, 1, 1.28][q], devicePixelRatio);
      const rw = Math.floor(w * ratio),
        rh = Math.floor(h * ratio);
      const resized = canvas.width !== rw || canvas.height !== rh;
      if (
        !resized &&
        lastQ === q &&
        lastDepth === state.depth &&
        state.paused &&
        lastEpoch === reef.epoch
      ) {
        then = stamp;
        return;
      }
      if (stamp - then < [60, 39, 31][q] && then !== 0) return;
      lastDepth = state.depth;
      lastQ = q;
      if (resized) {
        canvas.width = rw;
        canvas.height = rh;
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      }
      const dt = state.paused ? 0 : Math.min(0.1, (stamp - then) * 0.001);
      then = stamp;
      t += dt;
      lastEpoch = reef.epoch;
      reef.tick(dt, state.paused);
      x = mix(x, state.pointer[0], dt * 4);
      y = mix(y, state.pointer[1], dt * 4);
      depth = mix(depth, state.depth, state.paused ? 1 : Math.min(dt * 8, 1));
      reef.begin(depth, dt);
      if (tap !== state.pulse) {
        tap = state.pulse;
        [tx, ty] = state.pointer;
        pulse = t;
      }
      root.dataset.quality = String(q);
      const drawSea = (tile: number, alpha: number) => {
        if (alpha < 0.001) return;
        const image = tile < 0 ? home : tiles;
        const iw = tile < 0 ? image.width : image.width / 2,
          ih = tile < 0 ? image.height : image.height / 2;
        const scale =
          Math.max(w / iw, h / ih) * (1.026 + sin(PI * depth) ** 2 * 0.067);
        const a = iw * scale,
          b = ih * scale;
        ctx.globalAlpha = alpha;
        ctx.drawImage(
          image,
          tile < 0 ? 0 : iw * (tile % 2) + 4,
          tile < 0 ? 0 : ih * Math.floor(tile / 2) + 4,
          iw - 8,
          ih - 8,
          (w - a) * 0.5 + (x - 0.5) * 12,
          (h - b) * 0.5 + (y - 0.5) * 8,
          a,
          b,
        );
      };
      const areas = [-1, 0, -1, 1, 0, 2, 3, -1],
        area = Math.floor(depth);
      drawSea(areas[area] ?? -1, 1);
      drawSea(areas[area + 1] ?? -1, ease(0.04, 0.96, depth - area));
      ctx.globalAlpha = 1;
      ctx.fillStyle =
        "rgba(0,21,46," +
        (0.21 * ease(0, 1, depth) + 0.69 * ease(6, 7, depth)) +
        ")";
      ctx.fillRect(0, 0, w, h);
      if (q > 0) {
        ctx.save();
        ctx.globalCompositeOperation = "screen";
        ctx.translate(w * 0.675, 0);
        for (let i = 0; i < 7; i++) {
          const end = w * (0.26 * sin(0.5 * i + t * 0.124) - 0.3 + 0.08 * i);
          const gradient = ctx.createLinearGradient(0, 0, end, h * 0.82);
          gradient.addColorStop(
            0,
            "rgba(146,239,255," + 0.075 / (1 + depth) + ")",
          );
          gradient.addColorStop(1, "rgba(70,203,255,0)");
          ctx.fillStyle = gradient;
          ctx.beginPath();
          ctx.moveTo(i * 16 - 62, -5);
          ctx.lineTo(end + h * 0.05, h);
          ctx.lineTo(end - h * 0.1, h);
          ctx.lineTo(i * 16 - 77, -5);
          ctx.fill();
        }
        ctx.restore();
      }
      function reefFrame(
        idx: number,
        frame: number,
        px: number,
        py: number,
        width: number,
        z: number,
        angle = 0,
        dir = 1,
        alpha = 1,
        sy = 1,
      ) {
        const id =
          arrivals[idx] ??
          [
            "treasure-chest",
            "orange-starfish",
            "yellow-seahorse",
            "sea-anemone",
          ][idx - arrivals.length];
        if (alpha < 0.06 || width < 1) return;
        if (idx !== 20 && idx !== 21)
          reef.track(id, px, py, (width * 0.45) / w, (width * 0.42) / h, z);
        ctx.save();
        ctx.translate(px * w, py * h);
        ctx.rotate(angle);
        ctx.globalAlpha = alpha;
        ctx.scale(dir, sy);
        ctx.drawImage(
          shelf,
          frame * 160,
          idx * 160,
          160,
          160,
          -width / 2,
          -width / 2,
          width,
          width,
        );
        ctx.restore();
      }
      function newcomers(back: boolean) {
        for (let n = arrivals.length - 1; n >= 0; n--) {
          const name = arrivals[n];
          if (n >= 19 !== back) continue;
          for (let j = 0; j < sites[name][5]; j++) {
            const a = encounterPose(name, j, reef, small, depth, q);
            if (!a) continue;
            const len = a.size * Math.min(w, 1.8 * h) * 1.146;
            const f =
              n === 10
                ? Math.round(a.action * 11)
                : Math.floor(t * (n < 10 ? 6 + (n % 4) : 3.5) + j * 4) % 12;
            const alpha =
              a.opacity * (n >= 19 ? 0.85 : n === 14 || n === 13 ? 0.75 : 1);
            const dir = n <= 11 ? -Math.tanh(Math.sin(a.yaw) * 5) : 1;
            reefFrame(
              n,
              f,
              a.x,
              a.y,
              len,
              a.dist,
              -a.roll,
              dir,
              alpha,
              1 - (n === 13 || n === 14 ? 0.18 * a.action : 0),
            );
          }
        }
      }
      newcomers(true);
      function fish(
        row: number,
        a: number,
        b: number,
        size: number,
        dir: number,
        alpha: number,
        seed: number,
      ) {
        const id = [
          "clownfish",
          "longnose-butterflyfish",
          "moorish-idol",
          "parrotfish",
          "sardine-fish",
          "lionfish",
          "giant-manta-ray",
          "bluefin-tuna",
          "titan-triggerfish",
          "giant-grouper",
          "bottlenose-dolphin",
        ][row];
        const burst = envelope(reef.age(id), 0.71, 1.72, 4.8);
        if (row === 0 || row === 1) {
          const cover = envelope(reef.age(id), 0.95, 3.18, 5.58);
          a = mix(a, row === 0 ? 0.254 : 0.954, cover);
          b = mix(b, 0.889, cover);
          alpha *= 1 - ease(0.56, 0.91, cover);
        } else if (row === 4) {
          a += sin(seed * 2.01) * burst * 0.154;
          b += cos(seed) * burst * 0.136;
        } else if (row === 6) {
          b -= 0.173 * burst;
          size *= 1 + 0.34 * burst;
        } else if (row === 3) b += 0.22 * burst;
        else b -= burst * 0.118;
        if (alpha < 0.02) return;
        const dist = Math.hypot((a - x) * w, (b - y) * h);
        const shy = 0.045 * (1 - ease(0, h * 0.18, dist));
        const len = size * Math.min(w, h * 1.9) * (small ? 1.27 : 1);
        const px = (a + shy * Math.sign(a - x)) * w,
          py = (b + shy * Math.sign(b - y)) * h;
        reef.track(
          id,
          px / w,
          py / h,
          (len * 0.42) / w,
          (len * 0.35) / h,
          row === 4 ? 11 : 6,
        );
        const u = Math.floor(
          (seed + t * (row === 4 ? 13 : row >= 6 ? 4.6 : 8.3)) % 10,
        );
        ctx.save();
        ctx.translate(px, py);
        ctx.scale(dir, 1);
        ctx.rotate(0.09 * sin(seed + t));
        ctx.globalAlpha = alpha;
        ctx.drawImage(
          fins,
          u * 152,
          row * 152,
          152,
          152,
          -len / 2,
          -len / 2,
          len,
          len,
        );
        ctx.restore();
      }
      const whale = whalePass(reef.whaleTime, small, depth);
      reef.whaleX = whale.x;
      reef.shadow = 1 - ease(0.08, 0.73, Math.abs(whale.x - 0.5));
      if (whale.visible) {
        reef.track(
          "humpback-whale",
          whale.x,
          whale.y,
          whale.width * 0.46,
          (whale.width * 0.2 * w) / h,
          12,
        );
        ctx.save();
        const gx = whale.x * w;
        const shade = ctx.createRadialGradient(
          gx,
          h * 0.4,
          0,
          gx,
          h * 0.4,
          w * 0.58,
        );
        shade.addColorStop(0, "rgba(0,15,36," + reef.shadow * 0.32 + ")");
        shade.addColorStop(1, "rgba(0,16,42,0)");
        ctx.fillStyle = shade;
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
        const frame = Math.floor((whale.cycle * 24) / (2 * PI)) % 24;
        const length = whale.width * Math.min(w, h * 1.82) * 1.12;
        ctx.save();
        ctx.translate(whale.x * w, whale.y * h);
        ctx.scale(-whale.direction, 1);
        ctx.rotate(-whale.angle);
        ctx.globalAlpha = 0.49 + 0.14 * ease(1, 5, depth);
        ctx.drawImage(
          humpback,
          (frame % 6) * 448,
          Math.floor(frame / 6) * 304,
          448,
          304,
          -length * 0.5,
          (-length * 152) / 448,
          length,
          (length * 304) / 448,
        );
        ctx.restore();
      }
      // Use alternating depths to keep the faster silver school behind the reef fish.
      const cap = [10, 20, 36][q] / (small ? 2 : 1);
      for (let i = 0; i < cap; i++) {
        const band = i % 2,
          theta = t * 0.16 + band * PI;
        fish(
          4,
          0.55 + cos(theta) * 0.24 + 0.114 * sin(3.75 * i + t * 0.21),
          0.204 +
            0.529 * band +
            0.042 * cos(i * 4.29 + t * 0.265) +
            0.03 * sin(theta),
          0.024 + 0.009 * sin(i * 1.23),
          Math.tanh(6 * sin(theta)),
          0.54 * (1 - ease(6, 7, depth)),
          i,
        );
      }
      const fade = 1 - ease(5.9, 7, depth);
      if (depth > 3.25)
        fish(
          6,
          0.75 + 0.4 * sin(t * 0.16),
          0.32 + 0.125 * cos(t * 0.22),
          0.28,
          -Math.tanh(8 * cos(t * 0.16)),
          ease(0.35, 1, depth) * 0.68,
          3,
        );
      if (q > 0 && depth > 3.3 && depth < 4.8)
        fish(
          10,
          0.45 + 0.72 * cos(t * 0.099),
          0.265,
          0.25,
          Math.tanh(8 * sin(0.099 * t)),
          0.48 * ease(1, 2, depth),
          4,
        );
      for (const [i, a, b, len, speed, phase] of [
        [0, 0.51, 0.798, 0.085, 0.22, 0],
        [1, 0.744, 0.81, 0.072, 0.23, 1.4],
        [2, 0.82, 0.226, 0.072, 0.16, 2.1],
        [3, 0.365, 0.207, 0.062, 0.24, 2.8],
        [5, 0.899, 0.747, 0.082, 0.115, 0.2],
        [8, 0.6, 0.204, 0.046, 0.22, 0],
        [9, 0.461, 0.76, 0.084, 0.11, 3.14],
        [7, 0.214, 0.226, 0.071, 0.145, 1.8],
      ]) {
        if ((q === 0 && i > 2) || (q === 1 && i > 5) || (small && i > 3))
          continue;
        if (i === 5 && Math.abs(depth - 2) > 1.12) continue;
        const v = speed * t + phase;
        fish(
          i,
          a + 0.102 * sin(v),
          b + 0.03 * sin(v * 1.8 + phase),
          len * (0.93 + 0.14 * sin(v * 1.1)),
          -Math.tanh(7 * cos(v)),
          (i < 3 ? 0.99 : i === 5 ? 0.72 : 0.55) * fade,
          i * 3,
        );
      }
      for (let i = 0; i < paths.length; i++) {
        const p = pass(i, t, small, depth, q, reef);
        if (!p.visible) continue;
        const row = paths[i].row,
          frame = Math.floor((p.cycle * 16) / (2 * PI)) % 16;
        const size = p.len * Math.min(w, h * 1.79) * 1.07;
        reef.track(
          [
            "bottlenose-dolphin",
            "blue-tang-fish",
            "yellow-boxfish",
            "mahi-mahi-fish",
          ][row],
          p.x,
          p.y,
          (size * 0.45) / w,
          (size * 0.32) / h,
          row === 0 ? 9 : 6,
        );
        if (i === 0) {
          reef.podX = p.x;
          reef.podRange = 1 - 0.26 * p.turn;
        }
        ctx.save();
        ctx.translate(p.x * w - (x - 0.5) * 9, p.y * h - (y - 0.5) * 5);
        ctx.scale(-Math.tanh(6 * p.dx), 1);
        ctx.rotate(-p.pitch);
        ctx.globalAlpha = (row === 0 ? 0.78 - i * 0.12 : 0.99) * fade;
        ctx.drawImage(
          lagoon,
          frame * 288,
          row * 288,
          288,
          288,
          -size / 2,
          -size / 2,
          size,
          size,
        );
        ctx.restore();
      }
      newcomers(false);
      if (depth < 6.7) {
        const ct = envelope(reef.age("treasure-chest"), 1.44, 6, 7.56);
        const show = Math.min(Math.abs(depth - 3), Math.abs(depth - 6));
        if (show < 0.9)
          reefFrame(
            23,
            Math.round(11 * ct),
            small ? 0.68 : 0.522,
            small ? 0.706 : 0.763,
            0.193 * w,
            4.31,
            0,
            1,
            1 - ease(0.17, 0.9, show),
          );
        const sneak = envelope(reef.age("orange-starfish"), 1.41, 3, 8);
        reefFrame(
          24,
          1,
          0.14 + 0.03 * sneak,
          0.925,
          w * 0.078,
          4,
          -0.29 * sneak,
        );
        if (Math.abs(depth - 2) < 0.84)
          reefFrame(
            25,
            Math.floor(t * 3.21) % 12,
            0.89,
            0.709,
            0.153 * Math.min(h, w),
            4.2,
            0.125 * reef.flow,
            1,
            1 - ease(0.36, 0.84, Math.abs(depth - 2)),
          );
        if (depth < 2.85)
          reefFrame(
            26,
            Math.floor(t * 1.9) % 12,
            0.25,
            0.884,
            w * 0.126,
            4.4,
            0.092 * reef.flow,
            1,
            1 - ease(1.6, 2.85, depth),
            1 - 0.51 * envelope(reef.age("sea-anemone"), 0.52, 1.3, 3.7),
          );
      }
      const seen =
        1 -
        ease(0.72, 1.94, depth) +
        ease(3.23, 4, depth) * (1 - ease(4, 4.97, depth));
      const path = advance(
        t,
        0,
        state.pointer[0],
        state.pointer[1],
        small,
        state.paused,
        x,
        y,
        reef.age("turtle") < 0.12,
      );
      if (seen > 0.01) {
        const frame = Math.floor((path.cycle * 64) / (2 * PI)) % 64;
        const width =
          (small
            ? Math.min(w * 1.081, h * 0.513)
            : Math.min(w * 0.537, h * 0.926)) *
          path.zoom *
          (1 - 0.28 * ease(0, 1.66, depth));
        const cx = w * path.x + w * (1 - seen) * 0.82;
        const cy = h * path.y;
        const height = (width * 496) / 704;
        reef.track(
          "turtle",
          cx / w,
          cy / h,
          (0.46 * width) / w,
          (0.36 * height) / h,
          4.8,
        );
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(-0.06 - path.bank);
        ctx.drawImage(
          glide,
          (frame % 8) * 704,
          Math.floor(frame / 8) * 496,
          704,
          496,
          -width / 2,
          -height / 2,
          width,
          height,
        );
        ctx.restore();
      }
      drawOctopuses(ctx, octopuses, t, small, depth, w, h, reef);
      if (depth < 6.84) {
        ctx.save();
        ctx.globalAlpha = 1 - ease(6, 6.84, depth);
        const drift = 0.04 * sin(depth * 1.66);
        for (let i = 0; i < 2; i++) {
          const p = crabPose(i, small, t, reef, w / h);
          const span = p.size * w * 1.11;
          const cx = p.x * w - (x - 0.5) * 10,
            cy = (p.y - drift) * h - (y - 0.5) * 6;
          reef.anchor(
            i + 2,
            cx,
            cy,
            span * 0.91,
            span * 0.53,
            p.visible && !reef.away[i] && depth < 6.5,
          );
          ctx.save();
          const length = p.size * w,
            sw = length * (1.48 + 0.14 * p.dig);
          ctx.globalAlpha *= 0.82 + 0.18 * p.cover;
          ctx.drawImage(
            bank,
            cx - sw / 2,
            cy + length * 0.145 - sw * 0.15,
            sw,
            sw * 0.3,
          );
          ctx.restore();
          if (!p.visible) continue;
          const frame = Math.floor((p.beat * 16) / (2 * PI)) % 16;
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(cx - span, cy - span);
          for (let j = -60; j <= 60; j++) {
            ctx.lineTo(
              cx + (span * j) / 60,
              cy +
                length * (0.163 - 0.075 * p.cover) +
                0.82 * sin(j * 2.7) +
                0.94 * cos(j * 0.5),
            );
          }
          ctx.lineTo(cx + span, cy - span);
          ctx.closePath();
          ctx.clip();
          ctx.translate(cx, cy + length * p.sink);
          ctx.rotate((0.032 + 0.109 * p.dig) * cos(p.beat));
          ctx.drawImage(
            shells,
            frame * 256,
            (6 + i) * 256,
            256,
            256,
            -span * 0.5,
            -span * (p.alert ? 0.565 : 0.509),
            span,
            span,
          );
          ctx.restore();
        }
        for (const [i, [style, px, py, s]] of reefLayout(
          small,
        ).shells.entries()) {
          const open = i < 2 ? reef.openingAt(i) : 1;
          const moving = i < 2 && open < 0.9999;
          const frame = moving
            ? Math.round(open * 15)
            : Math.floor(((t * 0.86 + i * 1.86) * 16) / (2 * PI)) % 16;
          const unit = Math.min(w, h * 1.78) * s;
          const span = unit * 1.72;
          if (i < 2)
            reef.anchor(
              i,
              px * w - (x - 0.5) * 13,
              (py - drift) * h - (y - 0.5) * 8 + unit * (0.14 - 0.34 * open),
              unit * 1.22,
              unit * (0.64 + 0.78 * open),
              depth < 6.5,
            );
          ctx.save();
          if (i >= 2) {
            const id = "shell-" + i;
            reef.track(id, px, py - drift, s * 0.51, (s * w * 0.29) / h, 3.9);
            ctx.translate(px * w, (py - drift) * h);
            ctx.rotate(0.58 * envelope(reef.age(id), 0.94, 1.5, 3.1));
            ctx.translate(-px * w, -(py - drift) * h);
          }
          ctx.drawImage(
            shells,
            frame * 256,
            (moving ? 4 + style : style) * 256,
            256,
            256,
            px * w - span * 0.5 - (x - 0.5) * 13,
            (py - 0.04 * sin(depth * 1.66)) * h -
              (span * 1.024) / 1.72 -
              (y - 0.5) * 8,
            span,
            span,
          );
          ctx.restore();
        }
        ctx.restore();
      }
      if (depth >= 6.84)
        for (let i = 0; i < 4; i++) reef.anchor(i, 0, 0, 0, 0, false);
      if (depth > 6) {
        ctx.save();
        ctx.globalAlpha = ease(6.02, 6.98, depth);
        ctx.globalCompositeOperation = "screen";
        for (let i = 0; i < 4; i++) {
          const id = "jelly-" + i;
          const flash = envelope(reef.age(id), 0.35, 1, 3);
          const cx =
              (0.74 + 0.06 * flash + 0.17 * sin(i * 4.05 + 0.18 * t)) * w,
            cy =
              h * (0.24 - 0.08 * flash + i * 0.16 + 0.058 * cos(i + 0.35 * t)),
            r =
              (h * (0.068 - 0.015 * flash + 0.009 * sin(t * 1.9 + i))) /
              (i * 0.38 + 1);
          reef.track(id, cx / w, cy / h, r / w, r / h, 5);
          const jelly = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
          jelly.addColorStop(0, "#bbdeff88");
          jelly.addColorStop(0.78, "#8678ff55");
          jelly.addColorStop(1, "#78dcffb8");
          ctx.fillStyle = jelly;
          ctx.beginPath();
          ctx.ellipse(cx, cy, r, r * 0.8, 0, 0, PI, true);
          ctx.fill();
          ctx.strokeStyle = "#a9caff66";
          ctx.lineWidth = 0.85;
          for (let j = -7; j < 8; j++) {
            ctx.beginPath();
            ctx.moveTo(cx + (j * r) / 8, cy);
            for (let k = 0; k < 23; k++)
              ctx.lineTo(
                cx +
                  (j * r) / 8 +
                  r * (k / 20) * 0.46 * sin(j * 0.1 + k * 0.35 + t),
                cy + r * k * (0.11 + 0.04 * cos(j)),
              );
            ctx.stroke();
          }
        }
        ctx.restore();
      }
      for (let i = 0; i < [80, 172, 355][q]; i++) {
        const [u, v, s] = motes[i],
          bubble = i < 20;
        const ax =
            w *
            ((u + 1 + 0.009 * sin(t * 0.7 + i) + 0.009 * x + 0.01 * reef.flow) %
              1),
          ay =
            h *
            (1 -
              ((v + t * (bubble ? 0.035 : 0.006) * (0.6 + s) + depth * 0.142) %
                1));
        if (bubble) {
          if (reef.age("bubble-" + i) < 3) continue;
          reef.track("bubble-" + i, ax / w, ay / h, 9 / w, 9 / h, 20);
        }
        const r = bubble ? 1 + s * s * 6 : 0.38 + s;
        ctx.beginPath();
        ctx.arc(ax, ay, r, 0, 2 * PI);
        if (bubble) {
          ctx.strokeStyle = "rgba(189,242,255,.38)";
          ctx.lineWidth = 0.85;
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(ax - 0.4 * r, ay - 0.46 * r, r * 0.17, 0, PI * 2);
        }
        ctx.fillStyle =
          "rgba(193,241,255," + (bubble ? 0.77 : 0.25 * s + 0.1) + ")";
        ctx.fill();
      }
      if (t - pulse < 1) {
        ctx.beginPath();
        ctx.arc(w * tx, h * ty, (t - pulse) * 108, 0, 2 * PI);
        ctx.strokeStyle = "rgba(176,243,255," + 0.43 * (1 - t + pulse) + ")";
        ctx.stroke();
      }
      if (reef.night) {
        ctx.fillStyle = "rgba(1,14,43,.55)";
        ctx.fillRect(0, 0, w, h);
      }
      root.dataset.status = "live";
    }
    const wake = () => {
      if (!document.hidden) {
        cancelAnimationFrame(req);
        then = 0;
        req = requestAnimationFrame(tick);
      }
    };
    document.addEventListener("visibilitychange", wake);
    off = () => document.removeEventListener("visibilitychange", wake);
    wake();
  };
  let off = () => {};
  void render().catch(() => {
    if (!gone) root.dataset.status = "still";
  });
  return () => {
    gone = true;
    off();
    cancelAnimationFrame(req);
    canvas.remove();
  };
}
