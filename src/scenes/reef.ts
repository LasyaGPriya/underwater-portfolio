import { envelope } from "./interaction";
import * as T from "three";
import type { Frame, Habitat } from "./world";
import { illuminate } from "../shaders/water";

// Root points are set at the base of each model, on a descending reef ledge.
export const props: Record<string, number[][]> = {
  "reef-rock-large": [
    [0.01, 1.38, 0.398, 5],
    [0.98, 1.37, 0.42, 5.2],
  ],
  "reef-rock-medium": [
    [0.13, 1.295, 0.33, 6],
    [0.89, 1.282, 0.33, 6.1],
  ],
  "kelp-stalk": [
    [0.024, 1.07, 0.24, 4.9],
    [0.906, 1.05, 0.18, 4.8],
    [0.934, 1.04, 0.2, 4.95],
    [0.066, 1.07, 0.21, 5.1],
  ],
  "staghorn-coral": [
    [0.014, 1.032, 0.106, 4],
    [0.957, 1.025, 0.097, 4.1],
  ],
  "brain-coral": [
    [0.121, 1.052, 0.14, 4.15],
    [0.83, 1.055, 0.13, 4.4],
  ],
  "table-coral": [
    [0.128, 1.013, 0.057, 4.5],
    [0.968, 1.01, 0.074, 3.9],
  ],
  "sea-fan-coral": [
    [0.999, 1.065, 0.187, 4.65],
    [0.224, 1.095, 0.14, 6.25],
  ],
  "yellow-vase-sponge": [
    [0.074, 1.032, 0.17, 4.4],
    [0.89, 1.02, 0.118, 4.4],
  ],
  "sea-anemone": [
    [0.71, 1.022, 0.117, 4.4],
    [0.252, 1.033, 0.109, 5.3],
  ],
  "orange-starfish": [[0.114, 0.91, 0.021, 3.66]],
  "knobbed-conch-shell": [
    [0.776, 0.982, 0.077, 3.99],
    [0.156, 0.983, 0.055, 3.92],
    [0.365, 1.007, 0.063, 4.16],
  ],
  "yellow-seahorse": [[0.912, 0.793, 0.152, 4.1]],
  "sunken-broken-column": [
    [0.914, 1.09, 0.83, 8],
    [0.83, 1, 0.51, 8.6],
    [0.077, 1.02, 0.54, 7.9],
  ],
  "treasure-chest": [[0.522, 0.83, 0.173, 4.31]],
  submersible: [[0.799, 0.276, 0.114, 9.4]],
};
export function place(h: Habitat, name: string, model: T.Object3D) {
  const box = new T.Box3().setFromObject(model),
    center = box.getCenter(new T.Vector3()),
    size = box.getSize(new T.Vector3());
  const group = new T.Group();
  group.add(model);
  model.position.sub(new T.Vector3(center.x, box.min.y, center.z));
  const moving = ["kelp-stalk", "sea-anemone", "sea-fan-coral"].includes(name);
  const decor = [
    "sunken-broken-column",
    "treasure-chest",
    "submersible",
    "yellow-seahorse",
  ].indexOf(name);
  const react = { value: 0 },
    reef = h.reef;
  const lid = model.getObjectByName("lid"),
    opened = lid?.quaternion.clone();
  const trim = new T.PointLight(0xffcc76, 0, 1.22, 2);
  if (lid) {
    trim.position.set(0, 0.62, 0.18);
    group.add(trim);
  }
  model.traverse((obj) => {
    if (obj instanceof T.Mesh) {
      const geom = obj.geometry as T.BufferGeometry;
      geom.computeBoundingBox();
      const min = geom.boundingBox!.min.y,
        extent = geom.boundingBox!.max.y - min;
      let move = moving
        ? `float amt=clamp((position.y-(${min.toFixed(6)}))/${Math.max(0.0001, extent).toFixed(6)},0.,1.);
   transformed.x+=amt*amt*(.065*sin(time*.88+modelMatrix[3].x+amt*1.4)+.018*cos(amt*6.+time*1.7))*${extent.toFixed(6)};`
        : "";
      if (moving)
        move += `
        transformed.x+=amt*amt*(.056*sin(time*.62)+.045*cos(time*.41)+.141*reaction)*${extent.toFixed(5)};
      `;
      if (name === "orange-starfish")
        move += `
        transformed.y+=reaction*smoothstep(.012,.073,position.x)*.042;
        transformed.z+=.002*sin(time*.46+position.x*31.);
      `;
      if (name === "yellow-seahorse")
        move += `
        float curl=1.-smoothstep(-.76,-.22,position.y);
        transformed.z-=reaction*curl*.13;
        transformed.y+=reaction*curl*.12;
        transformed.x+=.045*sin(time*37.)*smoothstep(.08,.19,abs(position.x));
      `;
      illuminate(
        obj.material,
        h.time,
        h.light,
        move,
        move ? name + min : "static",
        react,
      );
      obj.material.color.multiplyScalar(
        lid
          ? 1.04
          : name === "yellow-seahorse" || name === "orange-starfish"
            ? 0.92
            : 0.48,
      );
    }
  });
  const elements = props[name].map(() => {
    const g = lid ? group : group.clone();
    h.container.add(g);
    return g;
  });
  return ({
    width,
    height,
    t,
    dive,
    quality,
    compact,
    mx: fx,
    my: fy,
  }: Frame) => {
    elements.forEach((el, i) => {
      let [x, y, heightRatio, dist] = props[name][i];
      const at = [5, dive < 4.5 ? 3 : 6, 3, 2][decor];
      if (compact && lid) {
        x = 0.68;
        y = 0.726;
        heightRatio = 0.159;
      }
      if (name === "orange-starfish") {
        if (compact) {
          x = 0.224;
          y = 0.862;
          heightRatio = 0.014;
        }
        x += 0.021 * Math.sin(t * 0.083);
        y -= 0.017 * envelope(reef.age(name), 1.47, 3.2, 9);
      }
      const distToMouse = Math.hypot(
        ((x - fx) * width) / height,
        y - heightRatio * 0.53 - fy,
      );
      const near = reef.pointerActive
        ? 1 - T.MathUtils.smoothstep(distToMouse, 0.025, 0.184)
        : 0;
      if (name === "sea-anemone" && near > 0.66 && reef.age("sea-anemone") > 9)
        reef.fire("sea-anemone", x, y, true);
      const pulse = envelope(reef.age(name), 0.52, 1.3, 3.7);
      if (i === 0) react.value = 0;
      react.value = Math.max(react.value, near, pulse);
      if (lid && opened) {
        const open = envelope(reef.age(name), 1.44, 6, 7.56);
        lid.quaternion.identity().slerp(opened, open);
        trim.intensity = open * 0.144 * (1 + 0.14 * Math.cos(3 * t));
      }
      const location =
        decor < 0
          ? 1
          : 1 - T.MathUtils.smoothstep(Math.abs(dive - at), 0.14, 0.91);
      el.visible =
        location > 0.001 &&
        (quality > 0 ||
          decor >= 0 ||
          [
            "kelp-stalk",
            "sea-anemone",
            "orange-starfish",
            "staghorn-coral",
            "reef-rock-large",
            "knobbed-conch-shell",
          ].includes(name)) &&
        (!compact || i < 2);
      if (!el.visible) return;
      const rise =
        decor === -1
          ? 0.064 * Math.sin(dive * 1.66) -
            0.024 -
            0.2 * T.MathUtils.smoothstep(dive, 5.75, 7)
          : 0;
      el.position.set(
        ((x - 0.5) * width * dist) / 5,
        ((0.5 - y + rise) * height * dist) / 5 +
          (decor > 1 ? 0.08 * Math.sin(t * 0.76) : 0),
        5 - dist,
      );
      el.scale.setScalar(
        ((heightRatio * height * dist) / 5 / Math.max(0.001, size.y)) *
          location *
          (compact ? 0.68 : 1),
      );
      el.rotation.y =
        decor === 1
          ? -0.53
          : decor === 2
            ? -0.9 + Math.sin(t * 0.37) * 0.16
            : decor === 3
              ? -1.25
              : 0.48 * Math.sin(i * 14 + name.length);
      if (name === "sea-anemone") el.scale.y *= 1 - 0.51 * pulse;
      if (name === "yellow-seahorse") {
        if (near > 0.2 && reef.age(name) > 6.75) reef.fire(name, x, y, true);
        el.position.x += reef.flow * 0.056 * (1 - react.value);
        el.rotation.z = reef.flow * 0.093;
      }
      if (name === "knobbed-conch-shell") el.rotation.y += 0.74 * pulse;
      if (
        moving ||
        lid ||
        name === "orange-starfish" ||
        name === "yellow-seahorse" ||
        name === "knobbed-conch-shell"
      ) {
        const ctr = el.position.clone();
        ctr.y += size.y * el.scale.y * 0.5;
        const pt = h.project(ctr),
          span = (Math.max(size.x, size.z) * el.scale.x * 5) / (width * dist);
        reef.track(
          name,
          pt.x / innerWidth,
          pt.y / innerHeight,
          0.55 * span,
          (0.52 * size.y * el.scale.y * 5) / (height * dist),
          dist,
          el,
        );
      }
      if (name !== "yellow-seahorse")
        el.rotation.z = moving
          ? 0.056 * Math.sin(t * (0.47 + i * 0.08) + i * 2.63)
          : decor === 0
            ? -0.15
            : 0;
    });
  };
}

// Scalloped sand bed with vertex relief, ripples and contact darkening.
export function sand(h: Habitat) {
  const geo = new T.PlaneGeometry(24, 11, 134, 92);
  geo.rotateX(-Math.PI / 2);
  const p = geo.getAttribute("position");
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i),
      z = p.getZ(i);
    p.setY(
      i,
      0.02 * Math.sin(z * 18 + Math.cos(x * 3)) +
        0.077 * Math.sin(0.86 * x + z) +
        0.05 * Math.cos(2.37 * z + x * 0.81),
    );
  }
  geo.computeVertexNormals();
  const mat = new T.MeshStandardMaterial({
    color: 0x76c5c7,
    transparent: true,
    roughness: 0.92,
  });
  illuminate(mat, h.time, h.light);
  const compile = mat.onBeforeCompile;
  mat.onBeforeCompile = (s, r) => {
    compile(s, r);
    s.fragmentShader = s.fragmentShader.replace(
      "#include <opaque_fragment>",
      `
   diffuseColor.a*=1.-smoothstep(4.7,6.4,vViewPosition.z);
   outgoingLight*=1.-.57*smoothstep(1.,3.,abs(vViewPosition.x));
   #include <opaque_fragment>
  `,
    );
  };
  const mesh = new T.Mesh(geo, mat);
  h.container.add(mesh);
  return ({ dive }: Frame) => {
    mesh.position.set(0, -2.52 + 0.16 * Math.sin(2.1 * dive), 0);
    mesh.visible = dive < 6.65;
  };
}
