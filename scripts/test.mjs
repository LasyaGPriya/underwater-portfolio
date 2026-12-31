import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync as read, readdirSync as list } from "node:fs";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
const cv = JSON.parse(read("src/data/portfolio.json"));
const glbs = list("public/models").filter((name) => name.endsWith(".glb"));
test("portfolio identity, projects, education, credentials and contact", () => {
  assert.equal(cv.role, "Python Full Stack Developer");
  assert.equal(cv.projects.length, 3);
  assert.equal(cv.education.length, 3);
  assert.equal(cv.certifications.length, 6);
  assert(
    !/achievements|data analy/i.test(
      JSON.stringify(cv) + read("index.html", "utf8"),
    ),
  );
  assert.equal(new URL(cv.contact.github).hostname, "github.com");
  assert.equal(new URL(cv.contact.linkedin).hostname, "linkedin.com");
  assert.match(cv.contact.email, /^\S+@\S+\.\S+$/);
  assert.equal(
    read("public/resume/Lasya-G-Priya.pdf").subarray(0, 5).toString(),
    "%PDF-",
  );
});
test("all section links resolve", () => {
  const markup = read("src/components/Portfolio.tsx", "utf8");
  const ids = [...markup.matchAll(/<section\s+id="(.*?)"/g)].map((m) => m[1]);
  assert.deepEqual(ids, [
    "home",
    "about-me",
    "skills",
    "projects",
    "experience",
    "education",
    "certifications",
    "contact",
  ]);
  for (const link of markup.matchAll(/href="#([^"]+)"/g))
    assert(ids.includes(link[1]));
});
test("all GLBs embed their textures and have decodable geometry, with skin weights on turtle", async () => {
  await MeshoptDecoder.ready;
  assert.equal(glbs.length, 56);
  for (const name of glbs) {
    const data = read("public/models/" + name);
    assert.equal(data.readUInt32LE(8), data.byteLength);
    const end = 20 + data.readUInt32LE(12);
    const json = JSON.parse(data.subarray(20, end).toString());
    assert(json.meshes.length > 0);
    for (const img of json.images) assert(img.bufferView != null);
    for (const b of json.bufferViews) {
      const x = b.extensions?.EXT_meshopt_compression;
      if (!x) continue;
      const compressed = data.subarray(
        end + 8 + (x.byteOffset || 0),
        end + 8 + (x.byteOffset || 0) + x.byteLength,
      );
      MeshoptDecoder.decodeGltfBuffer(
        new Uint8Array(x.count * x.byteStride),
        x.count,
        x.byteStride,
        compressed,
        x.mode,
        x.filter,
      );
    }
    if (name === "turtle.glb") {
      assert.equal(json.skins[0].joints.length, 9);
      for (const a of ["WEIGHTS_0", "JOINTS_0", "TEXCOORD_0", "NORMAL"])
        assert(a in json.meshes[0].primitives[0].attributes);
    }
  }
  for (const key of [
    "sun",
    "atlas",
    "glide",
    "fins",
    "turtle",
    "shells",
    "pearl",
    "lagoon",
    "humpback",
    "shelf",
    "octopuses",
  ])
    assert.equal(
      read("public/textures/" + key + ".webp")
        .subarray(8, 12)
        .toString(),
      "WEBP",
    );
});

test("turtle swims continuously and responds only to nearby taps while playing", async () => {
  const { transformWithEsbuild } = await import("vite");
  const source = read("src/scenes/motion.ts", "utf8");
  const { code } = await transformWithEsbuild(source, "motion.ts", {
    format: "esm",
  });
  const { strokeClock } = await import(
    "data:text/javascript;base64," + Buffer.from(code).toString("base64")
  );
  for (const small of [true, false]) {
    const swim = strokeClock(),
      cruise = strokeClock();
    const x = small ? 0.5 : 0.75,
      y = small ? 0.29 : 0.48;
    const a = swim(0, 1, x, y, small, false);
    const b = swim(1.25, 1, x, y, small, false);
    const c = cruise(1.25, 0, x, y, small, false);
    assert.ok(b.zoom > c.zoom && b.cycle > c.cycle && a.y !== b.y);
    const before = swim(2.4999, 1, x, y, small, false);
    const after = swim(2.5001, 2, x, y, small, false);
    assert.ok(after.cycle > before.cycle && after.cycle - before.cycle < 0.002);
    for (const [px, py, paused] of [
      [x, y, true],
      [0.01, 0.95, false],
    ]) {
      const still = strokeClock();
      still(0, 1, px, py, small, paused);
      assert.ok(still(1.25, 1, px, py, small, false).impulse < 0.00001);
    }
  }
});

test("each shell opens and closes independently, including in reduced motion", async () => {
  const { transformWithEsbuild } = await import("vite");
  const { code } = await transformWithEsbuild(
    read("src/scenes/interaction.ts", "utf8"),
    "interaction.ts",
    { format: "esm" },
  );
  const { makeReef, crabPose } = await import(
    "data:text/javascript;base64," + Buffer.from(code).toString("base64")
  );
  const r = makeReef();
  for (const paused of [false, true]) {
    for (let i = 0; i < 2; i++) {
      assert.equal(r.openingAt(i), 0);
      r.toggle(i);
      r.tick(0.25, paused);
      assert(r.openingAt(i) > 0);
      assert.equal(r.openingAt(1 - i), 0);
      r.tick(0.75, paused);
      assert.equal(r.openingAt(i), 1);
      r.toggle(i);
      r.tick(1, paused);
      assert.equal(r.openingAt(i), 0);
      for (const phone of [true, false]) {
        const crab = (j) => crabPose(j, phone, 0, r, phone ? 0.48 : 1.62);
        assert.ok(crab(i).visible);
        assert.ok(r.toggle(i + 2));
        assert.equal(r.toggle(i + 2), false);
        r.tick(0.86, paused);
        assert.ok(!crab(i).visible && crab(1 - i).visible);
        r.returnCrab(i);
        r.tick(1.2, paused);
        assert.ok(crab(i).visible);
      }
    }
  }
});
test("the stereo sound and fish animations are local assets", () => {
  const mp3 = read("public/audio/reef.mp3");
  assert.ok(mp3.length > 250000);
  assert.ok(mp3.toString("ascii", 0, 3) === "ID3" || mp3[0] === 255);
  for (const name of [
    "bottlenose-dolphin",
    "blue-tang-fish",
    "yellow-boxfish",
    "mahi-mahi-fish",
  ])
    assert(glbs.includes(name + ".glb"));
});

test("ink jets reset independently and crabs dig in place at full size", async () => {
  const { transformWithEsbuild } = await import("vite");
  const { code } = await transformWithEsbuild(
    read("src/scenes/interaction.ts", "utf8"),
    "interaction.ts",
    { format: "esm" },
  );
  const { makeReef, crabPose } = await import(
    "data:text/javascript;base64," + Buffer.from(code).toString("base64")
  );
  const reef = makeReef();
  reef.toggle(4);
  reef.tick(0.25, false);
  assert.equal(reef.inkAge[0], 0.25);
  assert.ok(reef.inkAge[1] > 5);
  reef.toggle(5);
  assert.equal(reef.inkAge[1], 0);
  assert.deepEqual(reef.closed, [true, true]);
  assert.deepEqual(reef.away, [false, false]);
  for (const small of [true, false]) {
    const getCrab = () => crabPose(0, small, 1, reef, small ? 0.46 : 1.55);
    const start = getCrab();
    reef.toggle(2);
    reef.tick(0.41, false);
    const middle = getCrab();
    assert.ok(middle.visible && middle.sink > 0 && middle.dig > 0.9);
    reef.tick(0.48, false);
    const hidden = getCrab();
    assert.ok(!hidden.visible && hidden.sink > middle.sink);
    assert.equal(start.y, hidden.y);
    assert.equal(start.size, hidden.size);
    reef.returnCrab(0);
    reef.tick(1.4, false);
    assert.equal(getCrab().sink, 0);
  }
});
test("the water, dolphin and whale sounds are bundled for offline playback", () => {
  for (const file of ["pod", "reef", "whale"]) {
    const audio = read("public/audio/" + file + ".mp3");
    assert.ok(audio.length > 55000);
    assert.ok(audio.toString("ascii", 0, 3) === "ID3" || audio[0] === 255);
  }
  assert.ok(
    read("scripts/offline.mjs", "utf8").includes('readdirSync(base + "audio")'),
  );
});

test("the whale follows the view, takes quiet passes and shares mute", async () => {
  const { transformWithEsbuild } = await import("vite");
  const { runInNewContext } = await import("node:vm");
  const { code } = await transformWithEsbuild(
    read("src/components/ambience.ts", "utf8"),
    "ambience.ts",
    { format: "cjs" },
  );
  let now = 0,
    x = 1.3,
    tick;
  const started = [];
  const param = () => ({
    value: 0,
    setTargetAtTime(v) {
      this.value = v;
    },
  });
  const node = () => ({
    Q: param(),
    threshold: param(),
    ratio: param(),
    pan: param(),
    gain: param(),
    frequency: param(),
    playbackRate: param(),
    connect(dest) {
      this.out = dest;
      return dest;
    },
    start() {
      if (typeof this.buffer === "string") started.push(this);
    },
  });
  class Context {
    get currentTime() {
      return now;
    }
    sampleRate = 120;
    destination = {};
    async resume() {}
    async close() {}
    createGain = node;
    createStereoPanner = node;
    createDynamicsCompressor = node;
    createBiquadFilter = node;
    createBufferSource = node;
    createBuffer() {
      return { getChannelData: () => new Float32Array(480) };
    }
    async decodeAudioData(b) {
      return b;
    }
  }
  const scope = {
    module: { exports: {} },
    AudioContext: Context,
    AbortController,
    document: {
      hidden: false,
      addEventListener() {},
      removeEventListener() {},
    },
    window: {
      setInterval(fn) {
        tick = fn;
        return 1;
      },
      setTimeout(fn) {
        fn();
      },
    },
    clearInterval() {},
    fetch: async (file) => ({ arrayBuffer: async () => file }),
  };
  runInNewContext(code, scope);
  const sound = scope.module.exports.current(
    0.36,
    () => 0,
    () => x,
  );
  await new Promise((r) => setImmediate(r));
  const whales = () => started.filter((n) => n.buffer.endsWith("/whale.mp3"));
  now = 1;
  tick();
  assert.equal(whales().length, 0);
  now = 1.3;
  x = 0.9;
  tick();
  assert.equal(whales().length, 1);
  const pan = whales()[0].out.pan;
  assert.ok(pan.value > 0);
  now = 4.3;
  x = 0.15;
  tick();
  assert.ok(pan.value < 0);
  now = 11;
  tick();
  assert.equal(whales().length, 1);
  now = 20;
  tick();
  assert.equal(whales().length, 2);
  sound.close();
  now = 55;
  tick();
  assert.equal(whales().length, 2);
});

test("six reef targets work independently and unused slots cannot fire", async () => {
  const { transformWithEsbuild } = await import("vite");
  const { code } = await transformWithEsbuild(
    read("src/scenes/interaction.ts", "utf8"),
    "interaction.ts",
    { format: "esm" },
  );
  const { makeReef } = await import(
    "data:text/javascript;base64," + Buffer.from(code).toString("base64")
  );
  const reef = makeReef();
  for (let i = 0; i < 6; i++) assert.equal(reef.toggle(i), true);
  assert.deepEqual(reef.closed, [false, false]);
  assert.deepEqual(reef.away, [true, true]);
  assert.deepEqual(reef.inkAge, [0, 0]);
  const state = JSON.stringify(reef);
  for (const i of [-1, 1.5, 6, 7]) assert.equal(reef.toggle(i), false);
  assert.equal(JSON.stringify(reef), state);
});

// Compile the production scene modules in memory for deterministic motion tests.
async function unit() {
  const { build } = await import("vite");
  const [res] = await build({
    configFile: false,
    logLevel: "silent",
    publicDir: false,
    build: {
      write: false,
      lib: { entry: "src/scenes/encounters.ts", formats: ["es"] },
      rollupOptions: {
        plugins: [
          {
            name: "test entry",
            transform(code, id) {
              if (id.endsWith("/scenes/encounters.ts"))
                return (
                  code +
                  '\nexport {makeReef,envelope} from "./interaction";export {whalePass,octoTrack} from "./visitors";export {strokeClock} from "./motion";export {pass} from "./lagoon";'
                );
            },
          },
        ],
      },
    },
  });
  return import(
    "data:text/javascript;base64," +
      Buffer.from(res.output[0].code).toString("base64")
  );
}
let production;
const scene = () => (production ??= unit());
test("turtle departure and return stay clear of the visible frame during reset", async () => {
  const { strokeClock } = await scene();
  for (const small of [true, false]) {
    const glide = strokeClock();
    const start = glide(
      0,
      1,
      small ? 0.5 : 0.74,
      small ? 0.3 : 0.46,
      small,
      false,
    );
    const gone = glide(5.7, 1, 0, 0, small, false),
      back = glide(6.4, 1, 0, 0, small, false);
    assert(gone.x < -0.45 && gone.zoom < 0.71 && back.x > 1.45);
    assert(Math.abs(glide(12, 1, 0, 0, small, false).x - start.x) < 0.09);
  }
});
test("the new species and structures occur at their intended depths and use local meshes", async () => {
  const { sites, encounterPose, makeReef } = await scene(),
    r = makeReef();
  for (const [name, [sections]] of Object.entries(sites)) {
    assert(glbs.includes(name + ".glb"));
    for (const d of sections)
      for (const phone of [false, true]) {
        const p = encounterPose(name, 0, r, phone, d, 2);
        assert(p && p.size > 0 && p.dist > 0 && p.opacity > 0, name);
      }
  }
  assert.equal(encounterPose("porcupinefish", 0, r, false, 0, 2), undefined);
});
test("spiny puffer inflation uses graded vertex displacement, followed by recovery", async () => {
  const { makeReef, encounterPose, deform } = await scene(),
    r = makeReef();
  const action = () => encounterPose("porcupinefish", 0, r, false, 2, 2).action;
  assert.equal(action(), 0);
  assert(r.fire("porcupinefish"));
  assert(!r.fire("porcupinefish"));
  r.begin(2, 0.45);
  assert(action() > 0.3 && action() < 0.65);
  r.begin(2, 0.85);
  assert.equal(action(), 1);
  r.begin(2, 3.4);
  assert.equal(action(), 0);
  assert.match(deform("porcupinefish"), /belly/);
});
test("bottom ray lifts, shrimp retreat, squid jets, jellies contract and the moray withdraws", async () => {
  const { makeReef, encounterPose } = await scene();
  for (const [name, d] of [
    ["southern-stingray", 4],
    ["shrimp", 5],
    ["american-lobster", 5],
    ["humboldt-squid", 7],
    ["spotted-moray-eel", 3],
    ["moon-jellyfish", 7],
  ]) {
    const r = makeReef(),
      pose = () => encounterPose(name, 0, r, false, d, 2);
    const a = pose();
    r.fire(name);
    r.begin(d, 1);
    const b = pose();
    if (d === 4) assert(b.lift > 0.3 && b.y < a.y);
    else if (d === 7) assert(b.y < a.y && b.action > 0);
    else assert(b.opacity < 0.3);
    r.begin(d, 7.5);
    assert.equal(pose().action, 0);
    assert(pose().opacity > 0.4);
  }
});
test("whale passes never reverse in view and taps accelerate the clocks", async () => {
  const { whalePass, makeReef, pass } = await scene(),
    r = makeReef();
  let prev = whalePass(0, false, 0);
  for (let i = 1; i < 2400; i++) {
    const p = whalePass(i * 0.05, false, 0);
    if (p.visible && prev.visible)
      assert(
        (p.x - prev.x) * p.direction > 0 && Math.abs(p.x - prev.x) < 0.012,
      );
    prev = p;
  }
  r.fire("humpback-whale");
  r.fire("bottlenose-dolphin");
  for (let i = 0; i < 30; i++) r.begin(0, 0.05);
  assert(r.whaleTime > 1.95 && r.podTime > 2);
  assert(pass(0, 1.5, false, 0, 2, r).turn > 0.95);
});
test("reef actions respect cooldowns, depth, and pause", async () => {
  const { makeReef, octoTrack } = await scene(),
    r = makeReef();
  r.toggle(4);
  r.tick(0.8, false);
  assert(octoTrack(0, false, 0.8, 3, r).jet > 0.95);
  assert(!r.toggle(4));
  r.tick(5.1, false);
  assert.equal(octoTrack(0, false, 5.9, 3, r).jet, 0);
  r.tick(0, true);
  assert(!r.fire("turtle"));
  r.tick(0, false);
  r.fire("sea-anemone");
  assert.equal(r.age("clownfish"), 0);
  r.begin(3, 0.1);
  r.track("bubble-12", 0.6, 0.5, 0.03, 0.04);
  assert.equal(r.targetCount, 1);
  r.begin(4, 0.07);
  assert.equal(r.targetCount, 0);
});
