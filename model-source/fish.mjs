// Optional fish modeling tool. The website already includes the compressed models.
// The fine scale texture uses random grain, so an export can vary a little.
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
const outDir = fileURLToPath(new URL("./exports/", import.meta.url));
mkdirSync(outDir, { recursive: true });
import { Document, NodeIO } from "@gltf-transform/core";
import { EXTMeshoptCompression } from "@gltf-transform/extensions";
import { MeshoptEncoder } from "meshoptimizer";
import sharp from "sharp";
await MeshoptEncoder.ready;
const io = new NodeIO()
  .registerExtensions([EXTMeshoptCompression])
  .registerDependencies({ "meshopt.encoder": MeshoptEncoder });
// Depth above and below the lateral line, body thickness and caudal section profiles.
// u follows the vertebral column, from the snout to the peduncle.
const records = [
  [
    "yellow-tang",
    [0.026, 0.078, 0.247, 0.368, 0.405, 0.417, 0.368, 0.254, 0.087, 0.06],
    [0.04, 0.098, 0.261, 0.373, 0.414, 0.41, 0.34, 0.22, 0.1, 0.065],
    0.133,
    0.53,
    0.26,
    0.19,
    0.05,
    0.185,
    0.15,
    0.11,
  ],
  [
    "regal-angelfish",
    [0.032, 0.154, 0.284, 0.34, 0.365, 0.35, 0.316, 0.265, 0.16, 0.08],
    [0.036, 0.115, 0.247, 0.337, 0.376, 0.349, 0.289, 0.22, 0.14, 0.08],
    0.148,
    0.46,
    0.19,
    0.15,
    0.041,
    0.14,
    0.113,
    0.055,
  ],
  [
    "copperband-butterflyfish",
    [0.02, 0.03, 0.128, 0.357, 0.447, 0.455, 0.407, 0.321, 0.18, 0.064],
    [0.018, 0.04, 0.115, 0.323, 0.422, 0.443, 0.407, 0.26, 0.138, 0.066],
    0.109,
    0.44,
    0.203,
    0.178,
    0.042,
    0.134,
    0.12,
    0.035,
  ],
  [
    "royal-gramma",
    [0.056, 0.14, 0.187, 0.224, 0.231, 0.22, 0.18, 0.12, 0.071, 0.068],
    [0.038, 0.094, 0.159, 0.201, 0.206, 0.19, 0.15, 0.111, 0.076, 0.068],
    0.128,
    0.47,
    0.176,
    0.086,
    0.052,
    0.121,
    0.099,
    0.12,
  ],
  [
    "mandarinfish",
    [0.061, 0.165, 0.245, 0.227, 0.207, 0.16, 0.131, 0.102, 0.079, 0.065],
    [0.036, 0.096, 0.157, 0.155, 0.153, 0.135, 0.109, 0.083, 0.073, 0.065],
    0.197,
    0.51,
    0.206,
    0.148,
    0.066,
    0.194,
    0.1,
    -0.12,
  ],
  [
    "green-chromis",
    [0.032, 0.093, 0.167, 0.208, 0.226, 0.21, 0.17, 0.103, 0.058, 0.048],
    [0.025, 0.087, 0.177, 0.226, 0.228, 0.204, 0.146, 0.097, 0.057, 0.05],
    0.103,
    0.5,
    0.245,
    0.083,
    0.043,
    0.1,
    0.08,
    0.45,
  ],
  [
    "lyretail-anthias",
    [0.043, 0.134, 0.185, 0.211, 0.218, 0.205, 0.174, 0.131, 0.068, 0.054],
    [0.035, 0.088, 0.16, 0.202, 0.219, 0.181, 0.144, 0.1, 0.07, 0.057],
    0.113,
    0.56,
    0.29,
    0.081,
    0.049,
    0.136,
    0.084,
    0.73,
  ],
  [
    "humphead-wrasse",
    [0.1, 0.208, 0.378, 0.409, 0.369, 0.336, 0.3, 0.22, 0.141, 0.1],
    [0.078, 0.159, 0.233, 0.259, 0.28, 0.28, 0.234, 0.171, 0.116, 0.103],
    0.228,
    0.43,
    0.22,
    0.148,
    0.038,
    0.102,
    0.094,
    0.01,
  ],
  [
    "giant-trevally",
    [0.042, 0.193, 0.282, 0.309, 0.292, 0.246, 0.181, 0.114, 0.054, 0.038],
    [0.043, 0.114, 0.203, 0.259, 0.265, 0.23, 0.163, 0.11, 0.057, 0.036],
    0.135,
    0.55,
    0.309,
    0.134,
    0.038,
    0.102,
    0.081,
    0.63,
  ],
  [
    "anchovy",
    [0.023, 0.064, 0.089, 0.108, 0.114, 0.108, 0.081, 0.06, 0.04, 0.021],
    [0.035, 0.056, 0.098, 0.116, 0.131, 0.11, 0.082, 0.056, 0.034, 0.024],
    0.069,
    0.36,
    0.146,
    0.026,
    0.034,
    0.068,
    0.05,
    0.59,
  ],
];
const { sin, cos, PI, abs, min, max, exp, sqrt } = Math;
const clip = (x) => min(1, max(0, x)),
  mix = (a, b, f) => a + (b - a) * clip(f);
function at(a, u) {
  const t = clip(u) * 9,
    i = Math.floor(t),
    s = t - i;
  const p = (j) => a[min(9, max(0, i + j))];
  return (
    p(0) +
    0.5 *
      s *
      (p(1) -
        p(-1) +
        s *
          (2 * p(-1) -
            5 * p(0) +
            4 * p(1) -
            p(2) +
            s * (-p(-1) + 3 * p(0) - 3 * p(1) + p(2))))
  );
}
for (const [
  k,
  [name, high, low, r, tail, fan, ey, er, fin, vent, fork],
] of records.entries()) {
  const doc = new Document(),
    buf = doc.createBuffer(),
    xyz = [],
    uv = [],
    idx = [],
    norm = [],
    width = 512,
    height = 512,
    b = Buffer.alloc(width * height * 3);
  const eye = [
    0.186, 0.142, 0.31, 0.137, 0.157, 0.147, 0.144, 0.201, 0.127, 0.129,
  ][k];
  const tailcolors = [
    0xffdf19, 0xffbf2f, 0xf1e5c1, 0xffcc11, 0x249ea2, 0x96cdb5, 0xef3556,
    0x4faca3, 0x94a5a4, 0x79a6b3,
  ];
  const lum = (hex, j) => (hex >> (16 - j * 8)) & 255;
  for (let i = 0; i < width * height; i++) {
    const u = (i % width) / width,
      v = Math.floor(i / width) / height,
      part = v < 0.59 ? 0 : v < 0.73 ? 1 : v < 0.87 ? 2 : 3;
    const angle = ((v - 0.01) / 0.565) * 2 * PI,
      y = sin(angle),
      z = y * (y > 0 ? at(high, u) : at(low, u));
    const g = part === 0 ? 0 : (v - [0, 0.593, 0.735, 0.875][part]) / 0.118;
    let tint = tailcolors[k],
      br = 1;
    const q = u + 0.07 * z + 0.13 * z * z,
      ray = sin((u * 31 + g * 0.36) * 2 * PI);
    if (!part) {
      const band = abs((((q + 0.12) * 7) % 1) - 0.5),
        edge = abs(((q * 4.28 + 0.23) % 1) - 0.5),
        dh =
          sin(22 * u + z * 8 + 2.1 * sin(17 * z + u * 5)) +
          cos(z * 29 + sin(u * 19) * 1.97);
      tint = [
        u > 0.83 && abs(z) < 0.013 ? 0xfaf6dd : y < -0.2 ? 0xffdd16 : 0xffce0c,
        u < 0.22
          ? z < -0.035
            ? 0x8f9ba3
            : 0xffbc31
          : band < 0.108
            ? 0xe1f7fa
            : band < 0.17
              ? 0x54a1df
              : band < 0.237
                ? 0x172953
                : 0xffb526,
        edge < 0.105 ? 0xe9981b : edge < 0.141 ? 0x663926 : 0xf4f4eb,
        u + 0.077 * sin(79 * z + u * 21) > 0.54
          ? 0xffcb23
          : y < -0.3
            ? 0xa055c1
            : 0x672197,
        abs(dh) < 0.32
          ? 0x0dcee0
          : abs(dh) < 0.54
            ? 0x0d3860
            : dh > 0
              ? 0xf27915
              : 0x426a48,
        y < -0.19 ? 0x98ccdf : y > 0.51 ? 0x419f84 : 0x4dcdb4,
        y < -0.25 ? 0xffbb4e : y > 0.47 ? 0xf7672b : 0xed4435,
        sin(99 * z + sin(45 * u) * 1.28 + 7 * u) > 0.18 ? 0x1d7371 : 0x64ab82,
        y < -0.18 ? 0xe3e1c7 : y > 0.52 ? 0x667272 : 0xafb7ac,
        y < -0.3 ? 0xe2e8e0 : y > 0.25 ? 0x265f71 : 0xbcdae0,
      ][k];
      if (k === 2 && abs(q - 0.305) < 0.031) tint = 0x382f2b;
      if (k === 3 && abs(z - 0.09 + 0.46 * (u - eye)) < 0.014 && u < 0.29)
        tint = 0x321c3c;
      const sx = sin(2 * PI * (u * 54 + sin(128 * z) * 0.24)),
        sy = cos(z * 128);
      br =
        (0.88 + 0.16 * cos(y * 2.42) - 0.109 * y) *
        (1 + (sx * 0.054 + sy * 0.048) * clip((u - 0.19) * 11)) *
        (1 - 0.27 * exp(-(((u - 0.261 - 0.25 * z * z) / 0.009) ** 2)));
      if (u < 0.086 && abs(z + 0.009 + u * 0.12) < 0.006) br *= 0.24;
      if (k === 8) br *= 1 - 0.23 * max(0, sin(60 * u)) * max(0, sin(z * 67));
    } else {
      if (k === 1 && part !== 1)
        tint =
          g > 0.9
            ? 0x649ae1
            : part === 2
              ? sin(u * 49 + g * 1.8) > 0.39
                ? 0x5f95e2
                : 0x133e7f
              : sin(g * 24 + u * 9) > 0.3
                ? 0xf6a024
                : 0x2453b4;
      if (k === 2 && part === 2)
        tint =
          Math.hypot((u - 0.7) * 3, g - 0.55) < 0.298 ? 0x141920 : 0xf1ba52;
      if (k === 4) tint = sin(g * 19 + u * 16) > 0.15 ? 0xff771a : 0x20879a;
      if (k === 3 && part === 2 && u < 0.44) tint = 0x8c3996;
      if (k === 6 && part !== 1) tint = 0xff8e3f;
      br = 0.89 + 0.105 * ray + 0.04 * cos(68 * g) + 0.09 * g;
    }
    for (let j = 0; j < 3; j++)
      b[i * 3 + j] = max(
        0,
        min(255, (lum(tint, j) + (Math.random() - 0.5) * 12) * br),
      );
  }
  const tex = doc
    .createTexture()
    .setMimeType("image/jpeg")
    .setImage(
      await sharp(b, { raw: { width, height, channels: 3 } })
        .jpeg({ quality: 90, chromaSubsampling: "4:4:4" })
        .toBuffer(),
    );
  const mat = doc
    .createMaterial()
    .setBaseColorTexture(tex)
    .setMetallicFactor(k >= 8 ? 0.28 : 0.06)
    .setRoughnessFactor(0.46)
    .setDoubleSided(true);
  const prims = [],
    mesh = doc.createMesh(name);
  function surface(n, m, fn, co, material = mat) {
    const vs = [],
      uvs = [],
      indices = [],
      nn = [];
    for (let i = 0; i <= n; i++)
      for (let j = 0; j <= m; j++) {
        const u = i / n,
          v = j / m,
          p = fn(u, v),
          ix = i * (m + 1) + j;
        vs.push(...p);
        uvs.push(...co(u, v));
        if (i && j)
          indices.push(ix - m - 2, ix - 1, ix, ix - m - 2, ix, ix - m - 1);
      }
    nn.length = vs.length;
    nn.fill(0);
    for (let j = 0; j < indices.length; j += 3) {
      let [a, d, e] = indices.slice(j, j + 3).map((x) => x * 3);
      for (let c = 0; c < 3; c++) {
        const v = (c + 1) % 3,
          w = (c + 2) % 3,
          area =
            (vs[d + v] - vs[a + v]) * (vs[e + w] - vs[a + w]) -
            (vs[d + w] - vs[a + w]) * (vs[e + v] - vs[a + v]);
        for (let ix of [a, d, e]) nn[ix + c] += area;
      }
    }
    for (let i = 0; i < nn.length; i += 3) {
      let l = Math.hypot(...nn.slice(i, i + 3)) || 1;
      for (let j = i; j < i + 3; j++) nn[j] /= l;
    }
    const attr = (type, a) =>
      doc.createAccessor().setBuffer(buf).setType(type).setArray(a);
    mesh.addPrimitive(
      doc
        .createPrimitive()
        .setMaterial(material)
        .setAttribute("POSITION", attr("VEC3", new Float32Array(vs)))
        .setAttribute("NORMAL", attr("VEC3", new Float32Array(nn)))
        .setAttribute("TEXCOORD_0", attr("VEC2", new Float32Array(uvs)))
        .setIndices(attr("SCALAR", new Uint16Array(indices))),
    );
  }
  const spine = (u) => 1 - u * (2 - tail);
  const thick = (u) =>
    r *
    (0.12 + 0.88 * max(0, sin(PI * u ** 0.76)) ** 0.84) *
    (k === 2 ? 0.16 + 0.84 * clip((u - 0.14) * 5) : 1);
  surface(
    60,
    30,
    (u, v) => {
      const t = v * PI * 2,
        s = sin(t);
      return [cos(t) * thick(u), s * at(s >= 0 ? high : low, u), spine(u)];
    },
    (u, v) => [0.002 + u * 0.996, 0.01 + v * 0.565],
  );
  const uvF = (p) => (u, v) => [0.001 + 0.998 * u, p + v * 0.113];
  surface(
    32,
    8,
    (u, v) => {
      const w = 2 * u - 1;
      return [
        0.011 * sin(u * 6 + v * 3),
        w * mix(low[9], fan, v),
        spine(0.965) -
          v *
            (tail + 0.049) *
            (1 - fork * (1 - abs(w)) ** 1.35 - max(0, -fork)),
      ];
    },
    uvF(0.594),
  );
  for (const side of [-1, 1]) {
    surface(
      50,
      7,
      (u, v) => {
        let a = k === 2 ? 0.334 : k === 9 ? 0.42 : side === 1 ? 0.23 : 0.39,
          q = mix(a, k === 9 ? 0.61 : 0.904, u);
        const e = sin(PI * u) ** 0.53;
        let shape =
          k === 4 && side > 0
            ? 0.7 + 0.43 * sin(u * 10) + 1.04 * exp(-(((u - 0.16) * 13) ** 2))
            : k >= 8
              ? 1.9 * exp(-(((u - 0.2) * 6) ** 2)) + 0.3
              : k === 6
                ? 0.65 + 1.3 * exp(-(((u - 0.16) * 27) ** 2))
                : 0.94;
        const s = side > 0 ? fin : vent;
        return [
          0.003 * sin(u * 47),
          side * (at(side > 0 ? high : low, q) * 0.94 + v * e * s * shape),
          spine(q) - e * v * (k === 1 ? 0.34 : 0.165),
        ];
      },
      uvF(side > 0 ? 0.735 : 0.876),
    );
    surface(
      13,
      6,
      (u, v) => [
        side * (thick(0.32) * 0.76 + (0.11 + 0.071 * sin(u * PI)) * v),
        -0.017 + v * (u - 0.82) * (k === 4 ? 0.31 : 0.174),
        spine(0.29) - v * (0.28 + 0.13 * sin(u * PI)),
      ],
      uvF(0.875),
    );
  }
  const iris = doc
    .createMaterial()
    .setBaseColorFactor([0.42, 0.294, 0.092, 1])
    .setDoubleSided(true)
    .setRoughnessFactor(0.28);
  const pupil = doc
    .createMaterial()
    .setBaseColorFactor([0.005, 0.009, 0.017, 1])
    .setDoubleSided(true)
    .setRoughnessFactor(0.16);
  for (const side of [-1, 1])
    for (const m of [iris, pupil]) {
      const radius = er * (m === iris ? 1 : 0.669);
      surface(
        13,
        4,
        (u, v) => [
          side *
            (thick(eye) * sqrt(max(0.14, 1 - (ey / at(high, eye)) ** 2)) +
              er * ((m === iris ? 0.32 : 0.49) - v * v * 0.33)),
          ey + radius * v * cos(2 * PI * u),
          spine(eye) + radius * v * sin(2 * PI * u),
        ],
        () => [0.5, 0.5],
        m,
      );
    }
  doc.createScene().addChild(doc.createNode(name).setMesh(mesh));
  doc
    .createExtension(EXTMeshoptCompression)
    .setRequired(true)
    .setEncoderOptions({
      method: EXTMeshoptCompression.EncoderMethod.QUANTIZE,
    });
  await io.write(outDir + name + ".glb", doc);
  console.log(name);
}
