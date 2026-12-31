import { sandbank } from "./burrow";
import * as T from "three";
import { crabPose, type Reef } from "./interaction";
import type { Frame, Habitat } from "./world";

// One instanced draw per crab. Ellipsoids form the shell, articulated walking
// legs, eyestalks and two-part pincers, in local coordinates facing +Z.
export function buildCrab(variant = 0) {
  const tmp = new T.Object3D(),
    axis = new T.Vector3(0, 1, 0),
    dir = new T.Vector3(),
    color = new T.Color();
  const group = new T.Group();
  const material = new T.MeshStandardMaterial({
    roughness: 0.42,
    metalness: 0.045,
    vertexColors: true,
  });
  const lip = { value: -9999 };
  material.onBeforeCompile = (shader) => {
    shader.uniforms.sandLine = lip;
    shader.fragmentShader =
      "uniform float sandLine;\n" +
      shader.fragmentShader.replace(
        "#include <clipping_planes_fragment>",
        `
    #include <clipping_planes_fragment>
    float grain=sin(gl_FragCoord.x*.37)*1.27+cos(gl_FragCoord.x*.089)*1.53;
    if(gl_FragCoord.y<sandLine+grain)discard;`,
      );
  };
  const geo = new T.SphereGeometry(1, 18, 12);
  const pos = geo.getAttribute("position"),
    colors = [];
  for (let j = 0; j < pos.count; j++) {
    const y = pos.getY(j),
      z = pos.getZ(j);
    colors.push(
      0.75 + 0.22 * y + 0.08 * z,
      0.54 + 0.32 * y + 0.11 * z,
      0.46 + 0.29 * y + 0.08 * z,
    );
  }
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  const parts = new T.InstancedMesh(geo, material, 130);
  parts.frustumCulled = false;
  parts.instanceMatrix.setUsage(T.DynamicDrawUsage);
  group.add(parts);
  const red = variant ? 0xf84928 : 0xff4014,
    carmine = variant ? 0xc42b21 : 0xbe300d,
    gold = 0xff8e42,
    cream = 0xffe3b3,
    black = 0x091d26;
  let n = 0,
    first = true;
  function put(tint: number) {
    tmp.updateMatrix();
    parts.setMatrixAt(n, tmp.matrix);
    if (first) parts.setColorAt(n, color.setHex(tint));
    n++;
  }
  function oval(
    x: number,
    y: number,
    z: number,
    a: number,
    b: number,
    c: number,
    tint: number,
    roll = 0,
  ) {
    tmp.position.set(x, y, z);
    tmp.scale.set(a, b, c);
    tmp.rotation.set(0, 0, roll);
    put(tint);
  }
  function link(
    x: number,
    y: number,
    z: number,
    X: number,
    Y: number,
    Z: number,
    r: number,
    tint: number,
  ) {
    dir.set(X - x, Y - y, Z - z);
    tmp.position.set((x + X) * 0.5, (y + Y) * 0.5, (z + Z) * 0.5);
    tmp.scale.set(r, dir.length() * 0.57, r * 0.93);
    tmp.quaternion.setFromUnitVectors(axis, dir.normalize());
    put(tint);
  }
  const g = new T.PlaneGeometry(2, 0.94);
  g.rotateX(-Math.PI / 2);
  const shadow = new T.Mesh(
    g,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      vertexShader:
        "varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader:
        "varying vec2 v;void main(){gl_FragColor=vec4(.012,.009,.034,.77*(1.-smoothstep(.03,.50,length(v-.5))));}",
    }),
  );
  shadow.position.y = -0.274;
  group.add(shadow);
  function pose(a: number, alert = false) {
    n = 0;
    const lift = 0.02 * Math.sin(a) + 0.012;
    oval(0, lift - 0.025, 0.015, 0.462, 0.203, 0.344, carmine);
    oval(0, lift + 0.039, -0.012, 0.457, 0.207, 0.338, red);
    oval(0, lift - 0.061, 0.19, 0.33, 0.109, 0.182, gold);
    for (const s of [-1, 1]) {
      for (let j = 0; j < 4; j++) {
        const p = a + j * Math.PI * 0.91 + s * 0.65;
        const z = 0.12 - j * 0.17;
        const x = s * (0.68 + 0.054 * Math.sin(j * 1.15) + 0.024 * Math.sin(p));
        const y = 0.098 - 0.023 * j + 0.06 * Math.cos(p);
        const foot = x + s * (0.13 + 0.04 * Math.sin(p + 0.4)),
          h = -0.135 + Math.max(0, Math.sin(p)) * 0.08;
        link(s * 0.29, lift - 0.06, z * 0.55, x, y, z, 0.062, red);
        oval(x, y, z, 0.053, 0.06, 0.055, gold);
        link(x, y, z, foot, h, z - 0.031, 0.045, red);
        link(
          foot,
          h,
          z - 0.031,
          foot - s * 0.028,
          h - 0.148,
          z + 0.017,
          0.025,
          gold,
        );
      }
      for (let j = 0; j < 6; j++) {
        oval(
          s * (0.294 + 0.131 * Math.sin(j * 0.54)),
          lift + 0.102,
          -0.22 + j * 0.081,
          0.059,
          0.058,
          0.046,
          j % 2 ? gold : red,
        );
        oval(
          s * (0.056 + 0.204 * Math.sin(j * 5.61)),
          lift + 0.224 - j * 0.009,
          -0.125 + j * 0.056,
          0.019,
          0.012,
          0.018,
          j % 3 ? gold : cream,
        );
      }
      const ex = s * 0.199,
        ey = lift + 0.215 + 0.006 * Math.sin(a + s);
      link(ex * 0.77, lift + 0.07, 0.251, ex, ey, 0.285, 0.054, gold);
      oval(ex, ey, 0.284, 0.065, 0.061, 0.064, black);
      oval(ex - 0.022, ey + 0.022, 0.333, 0.018, 0.018, 0.015, 0xffffff);
      link(
        0.042 * s,
        lift + 0.03,
        0.322,
        0.079 * s,
        lift + 0.13,
        0.423,
        0.011,
        cream,
      );
      const k = a * 0.91 + s;
      const X = s * (0.625 + 0.032 * Math.cos(k)),
        Y = 0.081 + lift + 0.076 * Math.sin(k) + (alert ? 0.092 : 0);
      const gap = 0.062 + 0.037 * Math.sin(k * 2) + (alert ? 0.042 : 0);
      link(
        s * 0.34,
        lift - 0.043,
        0.136,
        s * 0.56,
        -0.109,
        0.287,
        0.082,
        carmine,
      );
      link(s * 0.56, -0.109, 0.287, X, Y, 0.41, 0.073, red);
      oval(X, Y, 0.41, 0.147, 0.127, 0.119, red, -s * 0.45);
      oval(X - s * 0.068, Y + 0.018, 0.447, 0.112, 0.081, 0.086, gold);
      link(
        X - s * 0.052,
        Y + 0.06,
        0.42,
        X - s * 0.16,
        Y + 0.118 + gap,
        0.446,
        0.056,
        red,
      );
      link(
        X - s * 0.16,
        Y + 0.118 + gap,
        0.446,
        X - s * 0.229,
        Y + 0.11 + gap * 0.77,
        0.466,
        0.029,
        cream,
      );
      link(
        X - s * 0.079,
        Y - 0.01,
        0.433,
        X - s * 0.207,
        Y + 0.05 - gap * 0.3,
        0.458,
        0.045,
        red,
      );
      link(
        X - s * 0.207,
        Y + 0.05 - gap * 0.3,
        0.458,
        X - s * 0.229,
        Y + 0.095 - gap * 0.48,
        0.466,
        0.023,
        cream,
      );
    }
    parts.count = n;
    parts.instanceMatrix.needsUpdate = true;
    if (first && parts.instanceColor) parts.instanceColor.needsUpdate = true;
    first = false;
  }
  pose(0);
  return { group, pose, lip, shadow };
}

export function crabColony(h: Habitat, reef: Reef) {
  const { w, h: rows, pixels } = sandbank();
  const tex = new T.DataTexture(pixels, w, rows, T.RGBAFormat);
  tex.flipY = true;
  tex.colorSpace = T.SRGBColorSpace;
  tex.magFilter = T.LinearFilter;
  tex.minFilter = T.LinearFilter;
  tex.needsUpdate = true;
  const colony = [0, 1].map((i) => {
    const c = buildCrab(i);
    const bank = new T.Mesh(
      new T.PlaneGeometry(1, 0.3),
      new T.MeshBasicMaterial({
        map: tex,
        transparent: true,
        depthWrite: false,
        fog: false,
      }),
    );
    h.container.add(c.group, bank);
    return { ...c, bank };
  });
  return ({ width, height, compact, t, dive, dx, dy }: Frame) => {
    colony.forEach(({ group, pose, lip, bank, shadow }, i) => {
      const p = crabPose(i, compact, t, reef, width / height);
      const d = 4.36,
        drift = 0.04 * Math.sin(dive * 1.66);
      group.visible = p.visible && dive < 6.5;
      bank.visible = dive < 6.5;
      if (!bank.visible) {
        reef.anchor(i + 2, 0, 0, 0, 0, false);
        return;
      }
      pose(p.beat, p.alert);
      const px = (p.x - 0.5) * width,
        py = (0.5 - p.y + drift) * height;
      const w = innerWidth * p.size;
      group.position.set(
        (px * d) / 5 + 0.15 * dx,
        (py * d) / 5 - 0.113 * dy,
        5 - d,
      );
      const point = h.project(group.position);
      const world = (p.size * width * d) / 5;
      bank.position.copy(group.position);
      bank.position.y -= world * 0.145;
      bank.position.z -= 0.025;
      bank.scale.setScalar(world * (1.48 + 0.14 * p.dig));
      bank.material.opacity = 0.82 + 0.18 * p.cover;
      shadow.visible = p.cover < 0.18;
      lip.value =
        (innerHeight - point.y - w * (0.163 - 0.075 * p.cover)) *
        h.renderer.getPixelRatio();
      group.position.y -= world * p.sink;
      reef.anchor(i + 2, point.x, point.y, w, w * 0.54, !reef.away[i]);
      group.scale.setScalar((p.size * width * d) / 10);
      group.rotation.set(
        0.139,
        -Math.atan2(px, 5) +
          (i ? -0.28 : 0.25) +
          0.053 * Math.sin(0.65 * t + i),
        (0.019 + 0.118 * p.dig) * Math.cos(p.beat),
        "YXZ",
      );
    });
  };
}
