// All positions use viewport fractions. The same anchors drive rendering,
// pointer targets and keyboard access on both graphics paths.
export const reefLayout = (phone: boolean) => {
  const shells = phone
    ? [
        [0, 0.349, 0.945, 0.148],
        [1, 0.516, 0.963, 0.097],
        [2, 0.189, 0.97, 0.066],
      ]
    : [
        [0, 0.699, 0.902, 0.103],
        [1, 0.223, 0.92, 0.074],
        [2, 0.296, 0.953, 0.055],
        [3, 0.607, 0.961, 0.05],
        [2, 0.8, 0.945, 0.053],
      ];
  const crabs = phone
    ? [
        [0.115, 0.902, 0.205],
        [0.867, 0.907, 0.19],
      ]
    : [
        [0.389, 0.911, 0.119],
        [0.87, 0.811, 0.108],
      ];
  return { shells, crabs };
};
const smooth = (v: number) => {
  v = Math.min(1, Math.max(0, v));
  return v * v * (3 - 2 * v);
};
export type Target = {
  id: string;
  x: number;
  y: number;
  rx: number;
  ry: number;
  distance: number;
  mesh?: unknown;
};
export const currentX = (t: number) =>
  0.58 * Math.sin(t * 0.62) + 0.42 * Math.cos(t * 0.41);
export const envelope = (
  age: number,
  attack: number,
  hold: number,
  end: number,
) => smooth(age / attack) * (1 - smooth((age - hold) / (end - hold)));
export function makeReef() {
  const targets: Target[] = [];
  const marks = new Map<string, number>();
  let nextEvent = 11 + Math.random() * 4,
    lastEvent = "",
    nextGlide = 19 + Math.random() * 12;

  const reef = {
    epoch: 0,
    hover: -1,
    whaleX: 1.6,
    whaleY: 0.28,
    podX: 0.5,
    podRange: 1,
    night: false,
    time: 0,
    whaleTime: Math.random() * 0.65,
    podTime: 0,
    flow: 0,
    wake: 0,
    shadow: 0,
    pointerActive: false,
    paused: false,
    depth: 0,
    targets,
    targetCount: 0,
    cast: undefined as
      | undefined
      | ((x: number, y: number, hits: Target[]) => Target | undefined),
    onCue: undefined as
      | undefined
      | ((kind: string, x: number, y: number) => void),
    track(
      id: string,
      x: number,
      y: number,
      rx: number,
      ry: number,
      distance = 6,
      mesh?: unknown,
    ) {
      if (x + rx < 0 || x - rx > 1 || y + ry < 0 || y - ry > 1) return;
      const i = reef.targetCount++;
      const a = targets[i] ?? (targets[i] = { id, x, y, rx, ry, distance });
      a.id = id;
      a.x = x;
      a.y = y;
      a.rx = rx;
      a.ry = ry;
      a.distance = distance;
      a.mesh = mesh;
    },
    hit(x: number, y: number, exact = false) {
      const hits = targets
        .slice(0, reef.targetCount)
        .filter(
          (a) =>
            ((x - a.x) / Math.max(a.rx, 15 / innerWidth)) ** 2 +
              ((y - a.y) / Math.max(a.ry, 15 / innerHeight)) ** 2 <=
            1,
        )
        .sort((a, b) => a.distance - b.distance);
      return exact && reef.cast ? (reef.cast(x, y, hits) ?? hits[0]) : hits[0];
    },
    age(id: string) {
      return reef.time - (marks.get(id) ?? -1000);
    },
    fire(id: string, x = 0.5, y = 0.5, automatic = false) {
      if (
        reef.paused ||
        reef.age(id) <
          (id.startsWith("bubble")
            ? 0.22
            : id === "treasure-chest"
              ? 1.5
              : id === "turtle"
                ? 10
                : 3)
      )
        return false;
      if (id === "treasure-chest" && reef.age(id) < 6)
        marks.set(id, reef.time - 6);
      else marks.set(id, reef.time);
      if (id === "sea-anemone") marks.set("clownfish", reef.time);
      if (!automatic) reef.onCue?.(id, x, y);
      reef.epoch++;
      return true;
    },
    begin(depth: number, dt: number) {
      reef.depth = depth;
      reef.targetCount = 0;
      reef.time += dt;
      const t = reef.time;
      reef.flow = currentX(t);
      reef.whaleTime +=
        dt * (1 + 1.12 * envelope(reef.age("humpback-whale"), 1.05, 3.6, 6.5));
      reef.podTime +=
        dt *
        (1 + 1.3 * envelope(reef.age("bottlenose-dolphin"), 0.48, 2.8, 4.8));
      if (!dt || reef.shadow > 0.22) return;
      if (
        t > nextGlide &&
        (depth < 1.2 || Math.abs(depth - 4) < 0.52) &&
        reef.age("turtle") > 29 &&
        t >= nextEvent - 3
      ) {
        reef.fire("turtle", 0.5, 0.5, true);
        nextGlide = t + 36 + Math.random() * 19;
        nextEvent = t + 12;
        return;
      }
      if (t < nextEvent) return;
      const options =
        depth > 6.25
          ? ["jellies", "humboldt-squid"]
          : [
              "sardine-fish",
              "bottlenose-dolphin",
              "octo",
              "burrow",
              "cave-entrance",
              ...(depth < 1.4 || Math.abs(depth - 4) < 0.55
                ? ["turtle"]
                : ["giant-manta-ray"]),
            ];
      const pool = options.filter(
        (id) => id !== lastEvent && reef.age(id) > 12,
      );
      const id = pool[Math.floor(Math.random() * pool.length)];
      if (id) {
        const i = Number(Math.random() < 0.5);
        if (id === "octo") marks.set("crawl" + i, t);
        else if (id === "burrow") marks.set("dig" + i, t);
        reef.fire(id, 0.5, 0.5, true);
        lastEvent = id;
      }
      nextEvent = t + 11 + Math.random() * 11;
    },
    buttons: [] as (HTMLButtonElement | null)[],
    inkAge: [10, 10],
    closed: [true, true],
    away: [false, false],
    opening: [0, 0],
    retreat: [0, 0],
    toggle(i: number) {
      if (!Number.isInteger(i) || i < 0 || i >= 6) return false;
      if (i >= 4) {
        if (reef.inkAge[i - 4] < 5.8) return false;
        reef.inkAge[i - 4] = 0;
      } else if (i < 2) reef.closed[i] = !reef.closed[i];
      else if (reef.away[i - 2]) return false;
      else reef.away[i - 2] = true;
      reef.epoch++;
      return true;
    },
    returnCrab(i: number) {
      reef.away[i] = false;
      reef.epoch++;
    },
    tick(dt: number, paused: boolean) {
      reef.paused = paused;
      for (let i = 0; i < 2; i++) {
        reef.inkAge[i] = paused ? 10 : reef.inkAge[i] + dt;
        const shift = (v: number, off: boolean, speed: number) =>
          paused
            ? Number(off)
            : Math.max(0, Math.min(1, v + (off ? 1 : -1) * dt * speed));
        reef.opening[i] = shift(reef.opening[i], !reef.closed[i], 1.45);
        reef.retreat[i] = shift(
          reef.retreat[i],
          reef.away[i],
          reef.away[i] ? 1.19 : 0.81,
        );
      }
    },
    openingAt(i: number) {
      return smooth(reef.opening[i]);
    },
    anchor(
      i: number,
      x: number,
      y: number,
      w: number,
      h: number,
      visible = true,
    ) {
      const el = reef.buttons[i];
      if (!el) return;
      el.style.visibility = visible ? "visible" : "hidden";
      el.style.width = Math.max(40, w) + "px";
      el.style.height = Math.max(38, h) + "px";
      el.style.transform =
        "translate3d(" + x + "px," + y + "px,0) translate(-50%,-50%)";
    },
  };
  return reef;
}
export type Reef = ReturnType<typeof makeReef>;
export function crabPose(
  i: number,
  small: boolean,
  t: number,
  reef: Reef,
  aspect: number,
) {
  const [px, py, s] = reefLayout(small).crabs[i];
  const retreat = Math.max(
      reef.retreat[i],
      envelope(reef.age("dig" + i), 0.93, 3, 4.7),
    ),
    u = smooth(retreat),
    scale = Math.min(1, 1.78 / aspect);
  // Keep the original width throughout. A moving sand line clips the animal
  // as its legs sweep sediment out from underneath its carapace.
  const dig = Math.sin(retreat * Math.PI);
  const beat = t * 2 + i * 2.3 + retreat * 33;
  const x =
    px +
    (small ? 0.019 : 0.047) *
      Math.sin(t * 0.39 + i * 3 + 0.38 * Math.sin(t * 0.98)) *
      (1 - 0.16 * u) +
    0.0028 * dig * Math.sin(beat * 0.62);
  const size = s * scale;
  const sink = 0.435 * u + 0.017 * dig * Math.sin(beat * 1.8);
  return {
    x,
    y: py,
    size,
    beat,
    dig,
    sink,
    cover: u,
    visible: retreat < 0.992,
    alert: reef.hover === i + 2,
  };
}
