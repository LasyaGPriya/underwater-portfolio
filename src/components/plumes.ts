import { currentX } from "../scenes/interaction";
// Local eddies spread in a cone and lose opacity as they mix with the water.
// Each puff lives in its own small canvas so it never blocks the page controls.
export function plume(
  parent: HTMLElement,
  x: number,
  y: number,
  sand: boolean,
  still = false,
  clock = 0,
  grazing = false,
) {
  const width = grazing
    ? 78
    : Math.min(innerWidth * (sand ? 0.53 : 0.92), sand ? 276 : 438);
  const c = document.createElement("canvas");
  c.width = c.height = 344;
  const ctx = c.getContext("2d");
  if (!ctx) return;
  Object.assign(c.style, {
    position: "absolute",
    left: x - width * 0.5 + "px",
    top: y - width * (sand ? 0.57 : 0.55) + "px",
    width: width + "px",
    height: width + "px",
  });
  while (parent.querySelectorAll("canvas").length >= 4)
    parent.querySelector("canvas")?.remove();
  parent.appendChild(c);
  const brush = document.createElement("canvas");
  brush.width = brush.height = 128;
  const b = brush.getContext("2d")!;
  const grad = b.createRadialGradient(64, 64, 0, 64, 64, 64);
  const color = sand ? "209,177,121" : "3,3,12";
  for (const [r, v] of [
    [0, 1],
    [0.34, 0.74],
    [0.7, 0.28],
    [1, 0],
  ])
    grad.addColorStop(r, "rgba(" + color + "," + v + ")");
  b.fillStyle = grad;
  b.fillRect(0, 0, 128, 128);
  const side = x < innerWidth / 2 ? -1 : 1;
  const particles = Array.from(
    { length: grazing ? 12 : sand ? 74 : 138 },
    (_, i) => {
      const a = Math.random() * 6.283,
        off = Math.random() ** 0.62;
      return {
        dx: Math.cos(a) * off,
        dy: Math.sin(a) * off,
        spin: Math.random() * 4 + 1,
        seed: i * 2.63,
        lag: Math.random() * 0.19,
      };
    },
  );
  const start = performance.now(),
    duration = still ? 880 : sand ? 1940 : 3660;
  const render = (ms: number) => {
    const progress = Math.max(0, (ms - start) / duration);
    if (progress >= 1 || !c.isConnected) {
      c.remove();
      return;
    }
    ctx.clearRect(0, 0, 344, 344);
    const time = still ? 0.36 : progress;
    for (const p of particles) {
      const age = Math.max(0, time - p.lag);
      if (age <= 0) continue;
      const spread = 1 - Math.exp(-age * 7.9);
      const dx = p.dx * spread,
        dy = p.dy * spread;
      const curl = p.spin * age + p.seed;
      const u =
        172 +
        42 * age * currentX(clock + progress * duration * 0.001) +
        (sand ? dx * 112 : dx * 66 + side * 20 * spread) +
        14 * spread * Math.sin(curl + dy * 3);
      const v = sand
        ? 204 + dy * 31 - 69 * Math.sin(age * 3.64)
        : 183 + dy * 72 - 101 * age + 16 * spread * Math.cos(curl - dx * 4);
      const r = sand
        ? 13 + spread * 32
        : 11 + spread * 27 + age * 31 + 8 * Math.sin(curl);
      ctx.globalAlpha =
        (sand ? 0.18 : 0.53) *
        spread *
        Math.min(1, Math.pow(1 - progress, 2.7) * 3.4);
      ctx.drawImage(brush, u - r, v - r, r * 2, r * 2);
    }
    requestAnimationFrame(render);
  };
  requestAnimationFrame(render);
}
