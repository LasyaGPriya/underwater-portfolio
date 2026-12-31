import { plume } from "./components/plumes";
import { useEffect, useRef, useState } from "react";
import {
  BriefcaseBusiness,
  Compass,
  Fish,
  ChevronLeft,
  ChevronRight,
  Waves,
  ChevronUp,
  Mouse,
  Pause,
  Play,
  Volume2,
  VolumeX,
  SlidersHorizontal,
  Menu,
  X,
} from "lucide-react";
import { Portfolio, sections, slug } from "./components/Portfolio";
import { current } from "./components/ambience";
import type { DiveState } from "./scenes/world";
import { makeReef } from "./scenes/interaction";
import { ReefActions, scatter } from "./components/ReefActions";
import "./styles/main.css";

function Logo() {
  return (
    <a className="logo" href="#home" aria-label="Lasya G Priya home">
      <svg viewBox="0 0 52 42" aria-hidden="true" fill="none">
        <path
          d="M3 27C17 27 17 6 35 8C24 11 34 25 48 19M3 33C18 37 22 20 28 23C34 28 39 30 48 25M18 36C29 29 31 40 44 32"
          stroke="currentColor"
          strokeWidth="3.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      LGP
    </a>
  );
}
const reduce = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
export default function App() {
  const [plain, setPlain] = useState(location.search.includes("recruiter"));
  const [paused, pause] = useState(reduce);
  const [quality, choose] = useState(-1);
  const [active, setActive] = useState(0);
  const [panel, open] = useState("");
  const [sound, enable] = useState(false);
  const [volume, volumeChange] = useState(0.36);
  const [reef] = useState(makeReef);
  const [explore, showReef] = useState(false);
  const [night, setNight] = useState(false);
  const [ambient, setAmbient] = useState(true),
    [animals, setAnimals] = useState(true);
  const note = useRef<HTMLSpanElement>(null);
  reef.night = night;
  useEffect(() => {
    audio.current?.mix(ambient, animals);
  }, [ambient, animals, sound]);
  const effects = useRef<HTMLDivElement>(null);
  const state = useRef<DiveState>({
    reef,
    paused,
    quality,
    depth: 0,
    pointer: [0.5, 0.5],
    pulse: 0,
  });
  const stage = useRef<HTMLDivElement>(null),
    meter = useRef<HTMLSpanElement>(null);
  const audio = useRef<ReturnType<typeof current> | null>(null);
  state.current.paused = paused;
  state.current.quality = quality;
  function effect(
    x: number,
    y: number,
    kind: "water" | "pearl" | "crab" | "ink",
  ) {
    if (!state.current.paused && effects.current)
      scatter(effects.current, x, y, kind, reef.time);
    if (state.current.paused && effects.current && kind === "ink")
      plume(effects.current, x, y, false, true);
    audio.current?.splash(x / innerWidth, kind);
  }
  function toggleSound() {
    if (audio.current) {
      audio.current.close();
      audio.current = null;
      enable(false);
    } else {
      audio.current = current(
        volume,
        () => state.current.depth,
        () => reef.whaleX,
        reef,
      );
      enable(true);
    }
  }
  function switchView() {
    showReef(false);
    if (sound) toggleSound();
    open("");
    setPlain(!plain);
    requestAnimationFrame(() =>
      document
        .getElementById(slug(sections[active]))
        ?.scrollIntoView({ behavior: "instant" }),
    );
  }
  useEffect(() => {
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const change = () => pause(motion.matches);
    motion.addEventListener("change", change);
    const close = (e: Event) => {
      if (!(e.target as Element).closest(".settings,.nav-shell")) open("");
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        open("");
        showReef(false);
      }
    };
    const start =
      location.hash && document.getElementById(location.hash.slice(1));
    if (start)
      requestAnimationFrame(() =>
        start.scrollIntoView({ behavior: "instant" }),
      );
    document.addEventListener("pointerdown", close);
    window.addEventListener("keydown", escape);
    return () => {
      motion.removeEventListener("change", change);
      document.removeEventListener("pointerdown", close);
      window.removeEventListener("keydown", escape);
      audio.current?.close();
    };
  }, []);
  useEffect(() => {
    const pages = Array.from(
      document.querySelectorAll("main section"),
    ) as HTMLElement[];
    const scan = () => {
      let dive = 0;
      for (let i = 0; i < pages.length - 1; i++)
        dive += Math.min(
          1,
          Math.max(
            0,
            (scrollY - pages[i].offsetTop) /
              (pages[i + 1].offsetTop - pages[i].offsetTop),
          ),
        );
      state.current.depth = dive;
      if (meter.current)
        meter.current.textContent =
          String(Math.round(dive * 12)).padStart(2, "0") + " m";
      setActive(
        scrollY + innerHeight >= document.documentElement.scrollHeight - 2
          ? 7
          : Math.min(7, Math.floor(dive + 0.34)),
      );
      if (stage.current) {
        stage.current.style.setProperty(
          "--hide",
          String(Math.max(0, 1 - dive * 1.45)),
        );
        stage.current.style.setProperty(
          "--shade",
          String(Math.min(0.63, dive * 0.105)),
        );
      }
    };
    const ro = new ResizeObserver(scan);
    ro.observe(document.body);
    scan();
    window.addEventListener("scroll", scan, { passive: true });
    window.addEventListener("resize", scan);
    return () => {
      ro.disconnect();
      window.removeEventListener("scroll", scan);
      window.removeEventListener("resize", scan);
    };
  }, [plain]);
  useEffect(() => {
    const root = stage.current;
    if (plain || !root) return;
    let dead = false,
      cleanup: (() => void) | undefined;
    root.dataset.status = "loading";
    import("./scenes/world")
      .then(({ createOcean }) => {
        if (!dead) cleanup = createOcean(root, state.current);
      })
      .catch((err) => {
        console.warn("Still scene in use", err);
        root.dataset.status = "still";
      });
    const blocked = (el: Element) =>
      !!el.closest(
        "a,button,input,label,.settings,.nav-shell,.glass,dialog,.hero,.narrow,.hud,h1,h2",
      );
    let down: number[] | null = null;
    const hint = (id: string) => {
      if (!note.current) return;
      const name =
        id === "porcupinefish"
          ? "Spiny puffer"
          : id === "turtle"
            ? "Green sea turtle"
            : id.startsWith("bubble")
              ? "Bubble"
              : id.startsWith("jelly")
                ? "Jellyfish"
                : id.startsWith("shell-")
                  ? "Seashell"
                  : id.replaceAll("-", " ");
      note.current.textContent = name
        ? name[0].toUpperCase() + name.slice(1)
        : "";
    };
    reef.onCue = (id, u, v) => {
      const x = u * innerWidth,
        y = v * innerHeight;
      const snd = audio.current;
      if (id === "humboldt-squid" || id === "southern-stingray")
        effect(x, y, id === "humboldt-squid" ? "ink" : "crab");
      else if (id === "treasure-chest") {
        if (effects.current) scatter(effects.current, x, y, "pearl");
        snd?.splash(u, "chest");
      } else if (id === "graze") {
        if (effects.current)
          plume(effects.current, x, y, true, false, reef.time, true);
      } else if (id.startsWith("bubble")) {
        snd?.splash(u, "bubble");
        if (effects.current) scatter(effects.current, x, y, "water");
      } else if (
        [
          "humpback-whale",
          "bottlenose-dolphin",
          "turtle",
          "giant-manta-ray",
        ].includes(id)
      ) {
        if (id === "turtle" || id === "giant-manta-ray") snd?.splash(u, "wake");
        else snd?.call(id);
      } else if (id.startsWith("shell-") || id === "knobbed-conch-shell")
        snd?.splash(u, "pearl");
    };
    const release = (e: PointerEvent) => {
      const start = down;
      down = null;
      if (
        !start ||
        Math.hypot(e.clientX - start[0], e.clientY - start[1]) > 12 ||
        blocked(e.target as Element)
      )
        return;
      const u = e.clientX / innerWidth,
        v = e.clientY / innerHeight;
      const target = reef.hit(u, v, true);
      state.current.pointer = [u, v];
      state.current.pulse++;
      if (target) {
        reef.fire(target.id, u, v);
        hint(target.id);
        if (target.id === "cave-entrance")
          reef.fire("spotted-moray-eel", u, v, true);
      } else effect(e.clientX, e.clientY, "water");
    };
    const move = (e: PointerEvent) => {
      const { clientX: x, clientY: y } = e;
      state.current.pointer = [x / innerWidth, y / innerHeight];
      const clear = !blocked(e.target as Element);
      reef.pointerActive = clear;
      if (e.type === "pointerdown")
        down = clear && e.button === 0 ? [x, y] : null;
      if (e.type === "pointermove" && e.pointerType !== "touch") {
        const hit = clear && reef.hit(x / innerWidth, y / innerHeight);
        document.body.classList.toggle("over-life", !!hit);
        hint(hit ? hit.id : "");
      }
      const card = (e.target as Element).closest<HTMLElement>(".glass");
      if (card && e.pointerType !== "touch") {
        const box = card.getBoundingClientRect();
        card.style.setProperty("--x", (100 * (x - box.x)) / box.width + "%");
        card.style.setProperty("--y", (100 * (y - box.y)) / box.height + "%");
        card.style.setProperty(
          "--rx",
          ((y - box.y) / box.height - 0.5) * -4 + "deg",
        );
        card.style.setProperty(
          "--ry",
          ((x - box.x) / box.width - 0.5) * 4 + "deg",
        );
      }
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerdown", move);
    window.addEventListener("pointerup", release);
    return () => {
      dead = true;
      cleanup?.();
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", move);
      window.removeEventListener("pointerup", release);
      reef.onCue = undefined;
      document.body.classList.remove("over-life");
    };
  }, [plain]);
  const tap = (target: string) => open(panel === target ? "" : target);
  const mode = plain ? "Ocean View" : "Recruiter Mode";
  return (
    <div
      className={
        (plain ? "plain" : "ocean") +
        (paused ? " paused" : "") +
        (explore ? " exploring" : "")
      }
    >
      <a className="skip" href="#content">
        Skip to content
      </a>
      {!plain && (
        <div
          ref={stage}
          id="ocean"
          role="img"
          aria-label="A green sea turtle swimming through a sunlit coral reef with a humpback whale, dolphins, octopuses, crabs, tropical fish and gleaming pearls"
        >
          <div className="poster">
            <div className="still-turtle"></div>
          </div>
          <div className="veil"></div>
          <div className="progress"></div>
        </div>
      )}
      <header className="nav-shell">
        <Logo />
        <nav
          aria-label="Portfolio"
          id="nav"
          className={panel === "menu" ? "show" : ""}
        >
          {sections.map((s, i) => (
            <a
              key={s}
              href={"#" + slug(s)}
              onClick={() => open("")}
              aria-current={active === i ? "location" : undefined}
            >
              {s}
            </a>
          ))}
        </nav>
        <button onClick={switchView} className="mode">
          {plain ? <Waves /> : <BriefcaseBusiness />}
          {mode}
        </button>
        <button
          className="burger"
          aria-label="Navigation menu"
          aria-expanded={panel === "menu"}
          aria-controls="nav"
          onClick={() => tap("menu")}
        >
          {panel === "menu" ? <X /> : <Menu />}
        </button>
      </header>
      <Portfolio />
      {explore && !plain && (
        <div className="explore-bar">
          <a
            href={"#" + slug(sections[(active + 7) % 8])}
            aria-label="Previous habitat"
          >
            <ChevronLeft />
          </a>
          <div>
            {sections[active]}
            <span ref={note} />
          </div>
          <a
            href={"#" + slug(sections[(active + 1) % 8])}
            aria-label="Next habitat"
          >
            <ChevronRight />
          </a>
          <button onClick={() => showReef(false)}>
            Exit reef <X size={16} />
          </button>
        </div>
      )}
      {!plain && (
        <>
          <ReefActions reef={reef} onEffect={effect} />
          <div className="sea-burst" ref={effects} aria-hidden="true" />
        </>
      )}
      {!plain && (
        <div className={active === 0 ? "hud" : "hud deep"}>
          <div className="depth" aria-label="Ocean depth">
            <Waves />
            <span ref={meter}>00 m</span>
          </div>
          {active === 0 ? (
            <a className="dive" href="#about-me">
              <Mouse />
              Scroll to dive
            </a>
          ) : (
            <a
              className="circle surface"
              aria-label="Back to surface"
              href="#home"
              title="Back to surface"
            >
              <ChevronUp />
            </a>
          )}
          <div className="settings">
            {panel === "settings" && (
              <div className="popover">
                <strong>Graphics quality</strong>
                <div className="options">
                  {["Auto", "Low", "Medium", "High"].map((s, i) => (
                    <button
                      key={s}
                      aria-pressed={quality === i - 1}
                      onClick={() => choose(i - 1)}
                    >
                      {s}
                    </button>
                  ))}
                </div>
                <label htmlFor="volume">
                  Ocean volume <span>{Math.round(volume * 100)}%</span>
                </label>
                <input
                  type="range"
                  id="volume"
                  min="0"
                  max="1"
                  step=".01"
                  value={volume}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    volumeChange(v);
                    audio.current?.level(v);
                  }}
                />
                <div className="mix">
                  <label>
                    Water ambience
                    <input
                      type="checkbox"
                      checked={ambient}
                      onChange={(e) => setAmbient(e.target.checked)}
                    />
                  </label>
                  <label>
                    Animal sounds
                    <input
                      type="checkbox"
                      checked={animals}
                      onChange={(e) => setAnimals(e.target.checked)}
                    />
                  </label>
                  <label>
                    Night lighting
                    <input
                      type="checkbox"
                      checked={night}
                      onChange={(e) => {
                        reef.epoch++;
                        setNight(e.target.checked);
                      }}
                    />
                  </label>
                </div>
                <button className="audio-toggle" onClick={toggleSound}>
                  {sound ? "Turn sound off" : "Turn sound on"}
                </button>
                <button
                  className="explore-open"
                  onClick={() => {
                    showReef(!explore);
                    open("");
                  }}
                >
                  <Fish size={18} />
                  {explore ? "Return to portfolio" : "Explore reef"}
                </button>
                <a
                  className="next-dive"
                  href={"#" + slug(sections[(active + 1) % 8])}
                  onClick={() => open("")}
                >
                  <Compass size={16} />
                  Next · {sections[(active + 1) % 8]}
                </a>
              </div>
            )}
            <button
              className={"circle audio-button" + (sound ? " on" : "")}
              aria-pressed={sound}
              onClick={toggleSound}
              aria-label={sound ? "Mute ocean" : "Play ocean sounds"}
              title={sound ? "Mute ocean" : "Play ocean sounds"}
            >
              {sound ? <Volume2 /> : <VolumeX />}
            </button>
            <button
              className="circle"
              aria-label={paused ? "Resume animations" : "Pause animations"}
              title={paused ? "Resume animations" : "Pause animations"}
              onClick={() => pause(!paused)}
            >
              {paused ? <Play /> : <Pause />}
            </button>
            <button
              className="circle"
              title="Graphics and sound settings"
              aria-label="Graphics and sound settings"
              aria-expanded={panel === "settings"}
              onClick={() => tap("settings")}
            >
              <SlidersHorizontal />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
