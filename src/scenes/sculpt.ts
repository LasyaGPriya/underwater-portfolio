import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
export const tau = Math.PI * 2;
export const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
export type Vector = T.Vector3;
export const dye = (n: number) => new T.Color(n);
export const satin = () =>
  new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.49,
    metalness: 0.08,
    side: T.DoubleSide,
  });
export function surface(
  rows: number,
  cols: number,
  mat: T.Material,
  paint: (u: number, v: number) => T.Color,
) {
  const geometry = new T.BufferGeometry(),
    p = new T.BufferAttribute(new Float32Array((rows + 1) * (cols + 1) * 3), 3);
  const color = p.clone(),
    indices: number[] = [];
  for (let i = 0; i <= rows; i++)
    for (let j = 0; j <= cols; j++) {
      const k = i * (cols + 1) + j;
      const c = paint(i / rows, j / cols);
      color.setXYZ(k, c.r, c.g, c.b);
      if (i && j)
        indices.push(k - cols - 2, k - 1, k - cols - 1, k - 1, k, k - cols - 1);
    }
  geometry.setIndex(indices);
  geometry.setAttribute("position", p);
  geometry.setAttribute("color", color);
  const mesh = new T.Mesh(geometry, mat);
  mesh.frustumCulled = false;
  function update(at: (u: number, v: number) => Vector) {
    for (let i = 0; i <= rows; i++)
      for (let j = 0; j <= cols; j++) {
        const a = at(i / rows, j / cols);
        p.setXYZ(i * (cols + 1) + j, a.x, a.y, a.z);
      }
    p.needsUpdate = true;
    geometry.computeVertexNormals();
  }
  return { mesh, update };
}
// Parallel cross sections along a curved centre line, with elliptical radii.
export function tube(
  parent: T.Group,
  mat: T.Material,
  rows: number,
  cols: number,
  paint: (u: number, v: number) => T.Color,
) {
  const s = surface(rows, cols, mat, paint);
  parent.add(s.mesh);
  return (
    path: (u: number) => Vector,
    radius: (u: number) => number,
    flat = 1,
  ) => {
    const pts = Array.from({ length: rows + 1 }, (_, j) => path(j / rows));
    const a = V(),
      b = V(),
      axis = V(0, 0, 1);
    let rad = 0;
    s.update((u, v) => {
      const j = Math.round(u * rows);
      if (!v) {
        const d = V()
          .subVectors(pts[Math.min(rows, j + 1)], pts[Math.max(0, j - 1)])
          .normalize();
        if (Math.abs(d.dot(axis)) > 0.999) axis.set(0, 1, 0);
        a.crossVectors(d, axis).normalize();
        b.crossVectors(d, a).normalize();
        axis.copy(b).negate();
        rad = radius(u);
      }
      return pts[j]
        .clone()
        .addScaledVector(a, rad * Math.sin(v * tau))
        .addScaledVector(b, flat * rad * Math.cos(v * tau));
    });
  };
}
// Merge rigid details once so animated limbs and heads each use one draw call.
export function sculpture(
  parent: T.Group,
  build: (
    oval: (c: Vector, sz: Vector, tint: number, rot?: Vector) => void,
    line: (controls: Vector[], r: number, tint: number, tip?: number) => void,
  ) => void,
) {
  const pieces: T.BufferGeometry[] = [];
  function add(g: T.BufferGeometry, tint: number) {
    const col = dye(tint),
      p = g.getAttribute("position"),
      c = new T.BufferAttribute(new Float32Array(p.count * 3), 3);
    for (let i = 0; i < p.count; i++) c.setXYZ(i, col.r, col.g, col.b);
    g.setAttribute("color", c);
    g.deleteAttribute("uv");
    pieces.push(g);
  }
  build(
    (c, sz, tint, rot = V()) => {
      const g = new T.SphereGeometry(1, 16, 12);
      g.scale(sz.x, sz.y, sz.z);
      g.rotateX(rot.x);
      g.rotateY(rot.y);
      g.rotateZ(rot.z);
      g.translate(c.x, c.y, c.z);
      add(g, tint);
    },
    (pts, r, tint, tip = 1) => {
      const curve = new T.CatmullRomCurve3(pts);
      const g = new T.TubeGeometry(curve, 12, r, 7, false);
      if (tip !== 1) {
        const pos = g.getAttribute("position");
        for (let i = 0; i < pos.count; i++) {
          const u = Math.floor(i / 8) / 12;
          const p = V()
            .fromBufferAttribute(pos, i)
            .lerp(curve.getPointAt(u), u * (1 - tip));
          pos.setXYZ(i, p.x, p.y, p.z);
        }
      }
      add(g, tint);
    },
  );
  const g = mergeGeometries(pieces);
  pieces.forEach((p) => p.dispose());
  parent.add(new T.Mesh(g, satin()));
}
export function lathe(
  parent: T.Group,
  rings: number[][],
  tint: (u: number, v: number) => T.Color,
  cols = 36,
) {
  const s = surface(rings.length - 1, cols, satin(), tint);
  s.update((u, v) => {
    const [y, rx, rz, offset = 0] = rings[Math.round(u * (rings.length - 1))];
    return V(rx * Math.sin(v * tau), y, rz * Math.cos(v * tau) + offset);
  });
  parent.add(s.mesh);
}
