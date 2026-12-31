// A shallow sand bank has a darker depression, fine grain and light ripples.
// Shared pixel data keeps the floor identical in WebGL and Canvas.
const w = 320,
  h = 96;
let pixels: Uint8Array | undefined;
export function sandbank() {
  if (!pixels) {
    pixels = new Uint8Array(w * h * 4);
    let seed = 107;
    const grain = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    const clamp = (x: number) => Math.min(1, Math.max(0, x));
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        const k = (j * w + i) * 4,
          u = (2 * i) / w - 1,
          v = (2 * j) / h - 1;
        const band =
          13 * v +
          1.6 * Math.sin(5 * u + 2 * v) +
          0.56 * Math.cos(13 * u + 3 * v);
        const n = (grain() - 0.5) * 0.36 + (grain() - 0.5) * 0.21;
        const r =
          Math.hypot(u, v * 0.92 + 0.053 * Math.cos(9 * u)) +
          0.033 * Math.sin(band * 0.4) +
          n * 0.13;
        const light =
          0.85 +
          0.055 * Math.sin(band) +
          0.034 * Math.sin(band * 2) +
          n +
          0.081 * Math.sin(8 * u + 3 * v) -
          0.39 * Math.exp(-u * u * 3.8 - (v + 0.32) ** 2 * 7) +
          0.26 * Math.exp(-((v - 0.043) ** 2) * 27 - u * u * 1.7) +
          0.2 * Math.exp(-((r - 0.67) ** 2) * 34);
        pixels[k] = Math.min(255, 143 * light + 19);
        pixels[k + 1] = Math.min(255, 139 * light + 20);
        pixels[k + 2] = Math.min(255, 103 * light + 32);
        pixels[k + 3] = 255 * clamp((1 - r) * 3.4);
      }
  }
  return { w, h, pixels };
}
export function sandCanvas() {
  const { w, h, pixels } = sandbank();
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!,
    data = ctx.createImageData(w, h);
  data.data.set(pixels);
  ctx.putImageData(data, 0, 0);
  return c;
}
