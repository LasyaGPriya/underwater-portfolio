import * as T from "three";
import { tau, dye, surface, sculpture, V, satin } from "./sculpt";
const { cos, sin, PI } = Math;

// Each arm follows a contracting muscular curve ending in a prehensile curl.
// The web links the eight roots below the siphon and the mantle.
export function buildOctopus(kind: number) {
  const root = new T.Group(),
    head = new T.Group();
  root.add(head);
  const base = kind ? 0xb83f28 : 0x853f89;
  const light = kind ? 0xff9b5f : 0xf99cbc;
  const shade = kind ? 0x661425 : 0x3d194c;
  const skin = satin();
  skin.roughness = 0.31;
  skin.metalness = 0.045;
  function pigment(u: number, v: number) {
    const m =
      0.41 + 0.28 * sin(31 * v + cos(17 * u) * 5) + 0.21 * cos(u * 67 - v * 23);
    const b = cos(u * 57 + sin(v * 66) * 1.9) * sin(83 * v + u * 14);
    return dye(base)
      .lerp(dye(shade), 0.58 * (1 - m))
      .lerp(dye(light), 0.41 * m + (b > 0.72 ? 0.51 : 0.04));
  }
  const mantle = surface(42, 56, skin, pigment);
  mantle.update((u, v) => {
    const a = PI * u,
      r =
        sin(a) *
        (0.377 - 0.115 * cos(a)) *
        (1 + 0.017 * sin(13 * v * tau + a * 14));
    return V(
      r * sin(v * tau),
      0.393 - 0.534 * cos(a),
      r * cos(v * tau) - 0.142 * u,
    );
  });
  head.add(mantle.mesh);
  const web = surface(10, 64, skin, (u, v) => pigment(u * 0.65, v));
  web.update((u, v) => {
    const r = 0.195 + 0.196 * u + 0.05 * cos(8 * v * tau) * u;
    return V(r * sin(v * tau), 0.164 - 0.298 * u, r * cos(v * tau));
  });
  head.add(web.mesh);
  sculpture(head, (oval, line) => {
    for (const side of [-1, 1]) {
      const x = side * 0.247;
      oval(V(x, 0.237, 0.164), V(0.136, 0.155, 0.118), base);
      oval(V(x, 0.243, 0.248), V(0.101, 0.095, 0.069), 0xe9be75);
      oval(
        V(x, 0.252, 0.309),
        V(0.081, 0.031, 0.022),
        0x1a101e,
        V(0, side * 0.13, side * 0.06),
      );
      oval(V(x - 0.027, 0.267, 0.33), V(0.014, 0.012, 0.009), 0xfff7d5);
      line(
        [
          V(x - side * 0.103, 0.261, 0.259),
          V(x, 0.335, 0.276),
          V(x + side * 0.102, 0.291, 0.235),
        ],
        0.032,
        base,
        0.43,
      );
      for (let j = 0; j < 8; j++) {
        const ang = j * 0.293 + 0.042;
        oval(
          V(
            side * 0.386 * sin(ang),
            0.478 + 0.022 * sin(j * 2),
            0.36 * cos(ang) - 0.081,
          ),
          V(0.014, 0.015, 0.014),
          light,
        );
      }
    }
    oval(V(0.034, 0.079, 0.266), V(0.051, 0.062, 0.095), base);
    oval(V(0.034, 0.069, 0.352), V(0.031, 0.027, 0.011), shade);
  });
  const limbs = Array.from({ length: 8 }, (_, i) => {
    const arm = surface(38, 12, skin, (u, v) => {
      const belly = sin(v * tau) < -0.25;
      return belly
        ? dye(light).lerp(dye(0xffdfaf), 0.27 + 0.44 * sin(92 * u))
        : pigment(u, v * 0.75);
    });
    root.add(arm.mesh);
    return { arm, i };
  });
  const sockets = new T.InstancedMesh(
    new T.SphereGeometry(1, 8, 5),
    new T.MeshStandardMaterial({
      color: kind ? 0xffd29a : 0xffbcba,
      roughness: 0.47,
    }),
    8 * 16,
  );
  sockets.frustumCulled = false;
  root.add(sockets);
  const tmp = new T.Object3D();
  function pose(a: number) {
    const cover = 0.5 + 0.5 * sin(0.35 * a);
    skin.color.setRGB(1 - 0.38 * cover, 1 - 0.14 * cover, 1 - 0.32 * cover);
    head.scale.set(1 + 0.036 * cos(a), 1 + 0.067 * sin(a), 1 + 0.036 * cos(a));
    head.rotation.z = 0.054 * sin(a);
    let k = 0;
    for (const { arm, i } of limbs) {
      const ang = (i * PI) / 4 + 0.24;
      const p = a + i * 1.8,
        bend = 0.7 + 0.4 * sin(i * 2.51);
      const count = 38;
      const points = Array.from({ length: count + 1 }, (_, j) => {
        const u = j / count,
          w =
            ang +
            0.27 * sin(u * 4 - p) * u +
            0.235 * sin(i * 2.8) * sin(u * 5.4);
        const curl = Math.max(0, u - 0.56) / 0.44;
        const q = curl * (3.5 + 1.26 * sin(p + 0.2));
        const r =
          0.183 +
          0.813 * Math.min(0.56, u) +
          0.213 * sin(q) +
          0.143 * u * sin(i * 4.7);
        const y =
          0.067 -
          0.452 * Math.sin(u * PI * 0.87) -
          0.36 * u * bend +
          0.111 * (1 - cos(q)) +
          0.112 * sin(7.3 * u - p) * u;
        return V(r * sin(w) + 0.14 * u * sin(p + 5 * u), y, r * cos(w));
      });
      const across = V(),
        down = V();
      arm.update((u, v) => {
        const j = Math.round(u * count);
        const pt = points[j];
        const r = 0.127 * (1 - u) ** 0.73 + 0.006;
        if (!v) {
          const axis = V()
            .subVectors(
              points[Math.min(j + 1, count)],
              points[Math.max(0, j - 1)],
            )
            .normalize();
          across.crossVectors(axis, V(0, 1, 0)).normalize();
          down.crossVectors(axis, across).normalize();
          if (j % 2 === 0 && j >= 6 && j <= 36) {
            tmp.position
              .copy(pt)
              .addScaledVector(down, r * 0.86)
              .addScaledVector(across, r * 0.19 * sin(j * 3.8));
            tmp.scale.setScalar(0.27 * r);
            tmp.updateMatrix();
            sockets.setMatrixAt(k++, tmp.matrix);
          }
        }
        return pt
          .clone()
          .addScaledVector(down, -r * sin(v * tau))
          .addScaledVector(across, r * cos(v * tau));
      });
    }
    sockets.count = k;
    sockets.instanceMatrix.needsUpdate = true;
    root.rotation.y = (kind ? -0.39 : 0.39) + 0.204 * sin(a);
    root.rotation.x = 0.17 + 0.097 * cos(a);
  }
  pose(0);
  return { root, pose };
}
