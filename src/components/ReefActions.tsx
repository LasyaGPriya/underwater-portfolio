import { plume } from "./plumes";
import { useEffect, useRef, useState } from "react";
import type { Reef } from "../scenes/interaction";

const drops: HTMLElement[] = [];
// A few local bubbles catch the light. They are removed at the end of their
// flight, including if the visitor changes view in the middle of the animation.
export function scatter(
  layer: HTMLElement,
  x: number,
  y: number,
  kind: "pearl" | "crab" | "ink" | "water",
  clock = 0,
) {
  if (kind === "ink" || kind === "crab")
    plume(layer, x, y, kind === "crab", false, clock);
  if (!layer.animate || kind === "ink") return;
  const shell = kind === "pearl",
    crab = kind === "crab";
  const n = crab ? 24 : shell ? 8 : 5;
  for (let i = 0; i < n; i++) {
    const dust = crab && i % 3 !== 0,
      shine = shell && i === 0;
    const el = drops.pop() ?? document.createElement("i");
    el.className = dust ? "grain" : shine ? "glint" : "air";
    const size =
      (dust ? 1.9 : shine ? 7 : 3) +
      Math.random() * (dust ? 4 : shine ? 10 : 9);
    const dx = (Math.random() - 0.5) * (dust ? 144 : 114);
    const dy = -(dust ? 12 + Math.random() * 57 : 49 + Math.random() * 139);
    Object.assign(el.style, {
      left: x + "px",
      top: y + "px",
      width: size + "px",
      height: size + "px",
    });
    layer.appendChild(el);
    const anim = el.animate(
      [
        { opacity: 0, transform: "translate(0,0) scale(.13)" },
        {
          opacity: 0.96,
          offset: 0.22,
          transform:
            "translate(" + dx * 0.52 + "px," + dy * 0.35 + "px) scale(.87)",
        },
        {
          opacity: 0.6,
          offset: 0.6,
          transform:
            "translate(" + dx * 0.85 + "px," + dy * 0.68 + "px) scale(1.07)",
        },
        {
          opacity: 0,
          transform:
            "translate(" + dx + "px," + (dust ? 6 : dy) + "px) scale(.6)",
        },
      ],
      {
        duration: 540 + Math.random() * 1120,
        delay: Math.random() * 350,
        fill: "both",
        easing: "ease-out",
      },
    );
    anim.onfinish = () => {
      el.remove();
      anim.cancel();
      if (drops.length < 84) drops.push(el);
    };
  }
}
type Props = {
  reef: Reef;
  onEffect: (x: number, y: number, kind: "pearl" | "crab" | "ink") => void;
};
export function ReefActions({ reef, onEffect }: Props) {
  const timers = useRef<number[]>([]);
  const hoverTimer = useRef<number>(0);
  const [, update] = useState(0);
  useEffect(
    () => () => {
      timers.current.forEach(clearTimeout);
      clearTimeout(hoverTimer.current);
      reef.returnCrab(0);
      reef.returnCrab(1);
      reef.hover = -1;
    },
    [reef],
  );
  const activate = (i: number, el: HTMLButtonElement) => {
    if (!reef.toggle(i)) return;
    const { left, top, width, height } = el.getBoundingClientRect();
    onEffect(
      left + width * 0.5,
      top + height * (i < 2 ? 0.66 : 0.56),
      i < 2 ? "pearl" : i < 4 ? "crab" : "ink",
    );
    update(reef.epoch);
    if (i < 2) {
      clearTimeout(timers.current[i + 2]);
      if (!reef.closed[i])
        timers.current[i + 2] = window.setTimeout(() => {
          if (!reef.closed[i]) {
            reef.toggle(i);
            update(reef.epoch);
          }
        }, 7200);
    }
    if (i > 1 && i < 4) {
      reef.hover = -1;
      timers.current[i - 2] = window.setTimeout(() => {
        reef.returnCrab(i - 2);
        update(reef.epoch);
      }, 4950);
    }
  };
  return (
    <div className="reef-actions" role="group" aria-label="Interactive reef">
      {[
        "pink pearl shell",
        "cream pearl shell",
        "left crab",
        "right crab",
        "purple octopus",
        "coral octopus",
      ].map((name, i) => {
        const action =
          i < 2
            ? reef.closed[i]
              ? "Open "
              : "Close "
            : i < 4
              ? "Hide "
              : "Release ink from ";
        return (
          <button
            key={name}
            ref={(el) => {
              reef.buttons[i] = el;
            }}
            className={
              "reef-action " +
              (i >= 4
                ? "octopus"
                : i > 1
                  ? "crustacean"
                  : reef.closed[i]
                    ? "shut"
                    : "nacre")
            }
            aria-label={action + name}
            title={action + name}
            aria-expanded={i < 2 ? !reef.closed[i] : undefined}
            disabled={i > 1 && i < 4 && reef.away[i - 2]}
            onPointerEnter={(e) => {
              reef.hover = i;
              if (
                i >= 2 &&
                i < 4 &&
                e.pointerType === "mouse" &&
                !reef.paused
              ) {
                const el = e.currentTarget;
                clearTimeout(hoverTimer.current);
                hoverTimer.current = window.setTimeout(() => {
                  if (reef.hover === i && !reef.paused && !el.disabled)
                    activate(i, el);
                }, 620);
              }
            }}
            onPointerLeave={() => {
              reef.hover = -1;
              clearTimeout(hoverTimer.current);
            }}
            onClick={(e) => activate(i, e.currentTarget)}
          />
        );
      })}
    </div>
  );
}
