import { encounter, arrivals } from "./encounters";
import { oceanVisitors, whalePass } from "./visitors";
import { makeReef, type Reef } from "./interaction";
import { crabColony } from "./crab";
import { lagoonGroup, lagoonModels } from "./lagoon";
import { shellBed } from "./shells";
import { lightOcean } from "./fallback";
import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { waveVertex, waveFragment } from "../shaders/water";
import { turtle } from "./turtle";
import { reefFish, reefSpecies, shoal } from "./fish";
import { place, props, sand } from "./reef";
import { plankton, jellyfish } from "./waterLife";
export type DiveState = {
  depth: number;
  paused: boolean;
  quality: number;
  pointer: [number, number];
  pulse: number;
  reef?: Reef;
};
export type Frame = {
  width: number;
  height: number;
  dive: number;
  t: number;
  dt: number;
  dx: number;
  dy: number;
  mx: number;
  my: number;
  quality: number;
  compact: boolean;
  tap: number;
  tapX: number;
  tapY: number;
  paused: boolean;
};
export type Habitat = {
  container: T.Group;
  reef: Reef;
  project: (v: T.Vector3) => { x: number; y: number };
  renderer: T.WebGLRenderer;
  time: T.IUniform<number>;
  light: T.IUniform<number>;
};
type Update = (frame: Frame) => void;

// For the optional offline export this table is filled from the production build.
declare global {
  interface Window {
    reefAssets?: Record<string, string>;
  }
}
const asset = (path: string) => window.reefAssets?.[path] ?? "./" + path;
const compactScreen = () =>
  matchMedia("(max-width:800px),(max-aspect-ratio:9/10)").matches &&
  !matchMedia("(max-height:600px) and (orientation:landscape)").matches;
function dispose(root: T.Object3D) {
  const release = new Set<{ dispose: () => void }>();
  root.traverse((obj) => {
    if ("geometry" in obj && obj.geometry instanceof T.BufferGeometry)
      release.add(obj.geometry);
    if ("material" in obj && obj.material instanceof T.Material) {
      release.add(obj.material);
      Object.values(obj.material).forEach((x) => {
        if (x instanceof T.Texture) release.add(x);
      });
    }
    if (obj instanceof T.SkinnedMesh) release.add(obj.skeleton);
    if (obj instanceof T.InstancedMesh) release.add(obj);
  });
  release.forEach((item) => item.dispose());
}
export function createOcean(root: HTMLElement, state: DiveState) {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("webgl2", {
    alpha: false,
    antialias: true,
    powerPreference: "high-performance",
  });
  if (!context) return lightOcean(root, state, asset);
  const renderer = new T.WebGLRenderer({ canvas, context, antialias: true });
  root.prepend(canvas);
  root.dataset.renderer = "webgl2";
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(49, 1, 0.1, 48);
  const container = new T.Group();
  scene.add(container);
  const fog = new T.FogExp2(0x087da7, 0.061);
  scene.fog = fog;
  const hemi = new T.HemisphereLight(0xd9f7ff, 0x4cb7d7, 1.59);
  const sun = new T.DirectionalLight(0xfff4db, 2.32);
  sun.position.set(3, 6, 2);
  const rim = new T.DirectionalLight(0x57efff, 2.25);
  rim.position.set(-2, 4, -4);
  scene.add(hemi, sun, rim);
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const textures = new T.TextureLoader();
  const time = { value: 0 },
    light = { value: 1 };
  const uniforms = {
    time,
    dive: { value: state.depth },
    aspect: { value: 1 },
    pulse: { value: 5 },
    quality: light,
    shadow: { value: 0 },
    whaleX: { value: 2 },
    tide: { value: 0 },
    night: { value: 0 },
    mouse: { value: new T.Vector2(0.5, 0.5) },
    tap: { value: new T.Vector2() },
    sun: { value: null as T.Texture | null },
    atlas: { value: null as T.Texture | null },
  };
  const screen = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      depthWrite: false,
      depthTest: false,
      uniforms,
      vertexShader: waveVertex,
      fragmentShader: waveFragment,
    }),
  );
  screen.frustumCulled = false;
  screen.renderOrder = -1000;
  scene.add(screen);
  const cursor = new T.Vector3();
  const project = (v: T.Vector3) => {
    cursor.copy(v).add(container.position).project(camera);
    return {
      x: (0.5 + cursor.x * 0.5) * innerWidth,
      y: (0.5 - cursor.y * 0.5) * innerHeight,
    };
  };
  const reef = state.reef ?? makeReef();
  const h = { container, renderer, time, light, project, reef };
  const ray = new T.Raycaster(),
    uv = new T.Vector2();
  reef.cast = (x, y, targets) => {
    ray.setFromCamera(uv.set(x * 2 - 1, 1 - 2 * y), camera);
    let first: (typeof targets)[number] | undefined,
      min = Infinity;
    for (const target of targets) {
      if (!(target.mesh instanceof T.Object3D)) continue;
      const hit = ray.intersectObject(target.mesh, true)[0];
      if (hit && hit.distance < min) {
        min = hit.distance;
        first = target;
      }
    }
    return first;
  };
  let lastEpoch = -1;
  const updates: Update[] = [sand(h), plankton(h), jellyfish(h)];
  let stopped = false,
    ready = false,
    dirty = true,
    scheduled = 0,
    last = 0,
    lastPulse = 0,
    auto = compactScreen() ? 1 : 2,
    applied = -2;
  let frameCount = 0,
    elapsed = 0,
    completed = 0;
  const compact = compactScreen();
  const f: Frame = {
    width: 1,
    height: 1,
    t: 0,
    dive: state.depth,
    quality: 1,
    compact,
    tap: 0,
    tapX: 0.5,
    tapY: 0.5,
    paused: false,
    dt: 0,
    dx: 0,
    dy: 0,
    mx: 0.5,
    my: 0.5,
  };
  const load = async (name: string) => {
    const gltf = await loader.loadAsync(asset("models/" + name + ".glb"));
    if (stopped) {
      dispose(gltf.scene);
      return;
    }
    dirty = true;
    return gltf.scene;
  };
  function resize() {
    f.compact = compactScreen();
    const aspect = innerWidth / innerHeight;
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    uniforms.aspect.value = aspect;
    f.height = 10 * Math.tan(T.MathUtils.degToRad(camera.fov * 0.5));
    f.width = aspect * f.height;
    renderer.setPixelRatio(
      Math.min(devicePixelRatio, [0.83, 1.22, 1.7][f.quality]),
    );
    renderer.setSize(innerWidth, innerHeight, false);
    dirty = true;
  }
  const day = new T.Color(0x007cae),
    night = new T.Color(0x061936);
  function draw(stamp: number) {
    scheduled = 0;
    if (stopped || document.hidden) return;
    scheduled = requestAnimationFrame(draw);
    const q = state.quality < 0 ? auto : state.quality;
    if (q !== applied) {
      applied = q;
      f.quality = q;
      resize();
      root.dataset.quality = String(q);
    }
    if (!ready) return;
    const pause = state.paused;
    if (pause && !dirty && f.dive === state.depth && lastEpoch === reef.epoch) {
      last = stamp;
      return;
    }
    const ms = last ? stamp - last : 16;
    if (!pause && !dirty && ms < [32, 20, 14][q]) return;
    last = stamp;
    const dt = pause ? 0 : Math.min(0.07, ms / 1000);
    lastEpoch = reef.epoch;
    reef.tick(dt, pause);
    f.dt = dt;
    f.paused = pause;
    f.tap = state.pulse;
    f.tapX = state.pointer[0];
    f.tapY = state.pointer[1];
    f.t += dt;
    time.value = f.t;
    f.dive = pause
      ? state.depth
      : T.MathUtils.damp(f.dive, state.depth, 7.8, dt);
    uniforms.dive.value = f.dive;
    reef.begin(f.dive, dt);
    const whale = whalePass(reef.whaleTime, f.compact, f.dive);
    reef.whaleX = uniforms.whaleX.value = whale.x;
    reef.whaleY = whale.y;
    reef.shadow = uniforms.shadow.value =
      1 - T.MathUtils.smoothstep(Math.abs(whale.x - 0.5), 0.12, 0.77);
    reef.wake = reef.shadow * Math.sin(reef.whaleTime * 2.5);
    uniforms.tide.value = reef.flow;
    uniforms.night.value = Number(reef.night);
    f.mx = T.MathUtils.damp(f.mx, state.pointer[0], 4, dt);
    f.my = T.MathUtils.damp(f.my, state.pointer[1], 4, dt);
    f.dx = f.mx - 0.5;
    f.dy = f.my - 0.5;
    uniforms.mouse.value.set(f.mx, 1 - f.my);
    if (state.pulse !== lastPulse) {
      lastPulse = state.pulse;
      uniforms.pulse.value = 0;
      uniforms.tap.value.set(state.pointer[0], 1 - state.pointer[1]);
    }
    uniforms.pulse.value += dt;
    light.value = [0.27, 0.68, 1][q] * (1 - f.dive * 0.092);
    const depth = f.dive,
      phase = Math.sin(depth * Math.PI);
    // Follow the diver at different offsets for the camera and the nearby reef.
    camera.position.set(
      0.19 * f.dx + 0.035 * Math.sin(f.t * 0.43),
      -depth * 0.91 - 0.145 * f.dy + 0.035 * Math.sin(f.t * 0.71),
      5 - depth * 1.17,
    );
    container.position.set(
      0,
      -depth * 0.91 + 0.21 * phase,
      -depth * 1.17 + 0.24 * phase,
    );
    fog.color.copy(day).lerp(night, Math.min(1, depth * 0.14));
    fog.density = 0.057 + depth * 0.007;
    sun.intensity = (2.15 + 0.21 * Math.sin(f.t * 0.78)) * (1 - depth * 0.1);
    hemi.intensity = 1.6 - depth * 0.091;
    rim.intensity = 1.7 + 0.33 * Math.cos(f.t * 0.59);
    sun.intensity *= (1 - 0.43 * reef.shadow) * (reef.night ? 0.21 : 1);
    hemi.intensity *= (1 - 0.14 * reef.shadow) * (reef.night ? 0.45 : 1);
    if (reef.night) fog.color.lerp(night, 0.78);
    camera.position.y += 0.012 * reef.wake;
    camera.updateMatrixWorld();
    for (const update of updates) update(f);
    renderer.render(scene, camera);
    dirty = false;
    if (root.dataset.status !== "live") root.dataset.status = "live";
    if (state.quality < 0 && !pause && f.t > 2 && auto > 0) {
      elapsed += ms;
      frameCount++;
      if (frameCount === 65) {
        if (elapsed / frameCount > (auto === 2 ? 36 : 55)) auto--;
        elapsed = 0;
        frameCount = 0;
      }
    }
  }
  const visibility = () => {
    if (!document.hidden && !scheduled) {
      last = 0;
      scheduled = requestAnimationFrame(draw);
    }
  };
  const lost = (e: Event) => {
    e.preventDefault();
    ready = false;
    root.dataset.status = "still";
  };
  const restored = () => {
    ready = !!uniforms.sun.value;
    dirty = true;
  };
  canvas.addEventListener("webglcontextlost", lost);
  canvas.addEventListener("webglcontextrestored", restored);
  document.addEventListener("visibilitychange", visibility);
  window.addEventListener("resize", resize);
  visibility();
  const image = async (name: string) => {
    const map = await textures.loadAsync(asset("textures/" + name + ".webp"));
    map.colorSpace = T.SRGBColorSpace;
    if (stopped) map.dispose();
    return map;
  };
  const step = <A>(p: Promise<A>) =>
    p.then((v) => {
      root.style.setProperty("--loaded", String(12 + ++completed * 28) + "%");
      return v;
    });
  async function start() {
    const [main, bg, atlas] = await Promise.all([
      step(load("turtle")),
      step(image("sun")),
      step(image("atlas")),
    ]);
    if (stopped || !main) return;
    const hero = turtle(main, time, light, h);
    const shells = shellBed(h, reef);
    const crabs = crabColony(h, reef);
    const guests = oceanVisitors(h, reef);
    container.add(hero.shell);
    updates.push((frame) => {
      hero.swim(frame);
      guests(frame);
      crabs(frame);
      shells(frame);
    });
    uniforms.sun.value = bg;
    uniforms.atlas.value = atlas;
    ready = true;
    dirty = true;
    // Stream in nonessential models in small batches, starting with the visible school.
    const queue = [
      "sardine-fish",
      "humpback-whale",
      ...lagoonModels,
      ...reefSpecies.slice(0, 4),
      ...Object.keys(props).slice(0, 6),
      ...arrivals,
      ...reefSpecies.slice(4),
      ...Object.keys(props).slice(6),
    ].filter((n, i, all) => i === all.indexOf(n));
    async function stream() {
      while (!stopped && queue.length) {
        const name = queue.shift()!;
        try {
          const model = await load(name);
          if (!model || stopped) break;
          const i = reefSpecies.indexOf(name);
          updates.push(
            arrivals.includes(name)
              ? encounter(h, name, model)
              : lagoonModels.includes(name)
                ? lagoonGroup(h, lagoonModels.indexOf(name), model)
                : name === "sardine-fish"
                  ? shoal(h, model)
                  : i >= 0
                    ? reefFish(h, i, model)
                    : place(h, name, model),
          );
          dirty = true;
        } catch (err) {
          console.warn("Unavailable marine asset", name, err);
        }
      }
    }
    await Promise.all([stream(), stream(), stream()]);
    if (!stopped) root.dataset.assets = String(updates.length - 3);
  }
  void start().catch((error) => {
    if (!stopped) {
      root.dataset.status = "still";
      console.warn("Still scene in use", error);
    }
  });
  return () => {
    stopped = true;
    cancelAnimationFrame(scheduled);
    window.removeEventListener("resize", resize);
    document.removeEventListener("visibilitychange", visibility);
    canvas.removeEventListener("webglcontextlost", lost);
    canvas.removeEventListener("webglcontextrestored", restored);
    reef.cast = undefined;
    reef.targetCount = 0;
    dispose(scene);
    uniforms.sun.value?.dispose();
    uniforms.atlas.value?.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
  };
}
