// Centre is expressed in fractions of the viewport so both renderers follow
// the same path. A tap near the animal produces one extra forward stroke.
export function glide(
  t: number,
  small: boolean,
  dx: number,
  dy: number,
  sinceTap: number,
) {
  const age = Math.min(sinceTap, 2.5);
  const impulse = Math.sin((Math.PI * age) / 2.5) ** 2;
  const approach = 0.5 + 0.5 * Math.sin(t * 0.635 - 0.7);
  const cycle =
    t * 1.82 + 0.25 * Math.sin(0.82 * t) + 0.065 * Math.sin(2.94 * t);
  const sweep = Math.sin(t * 0.535);
  const x =
    (small ? 0.5 : 0.748) -
    (small ? 0.048 : 0.033) * sweep +
    dx * 0.02 -
    0.018 * impulse;
  const y =
    (small ? 0.263 : 0.445) -
    (small ? 0.039 : 0.066) * Math.sin(t * 0.73 - 0.67) +
    0.009 * Math.sin(cycle - 0.48) +
    dy * 0.027 -
    0.036 * impulse;
  const zoom =
    0.91 + 0.132 * approach + 0.012 * Math.sin(cycle - 0.9) + 0.035 * impulse;
  const bank =
    0.092 * Math.sin(0.73 * t + 0.8) +
    0.042 * Math.cos(cycle + 0.5) +
    0.066 * impulse;
  return { x, y, zoom, bank, cycle, impulse };
}

export function strokeClock() {
  let tapped = -10,
    last = 0,
    extra = 0,
    leave = -100;
  return (
    t: number,
    tap: number,
    x: number,
    y: number,
    small: boolean,
    paused: boolean,
    sx = x,
    sy = y,
    request = false,
  ) => {
    const pos = glide(t, small, sx - 0.5, sy - 0.5, 10);
    if (t - tapped >= 2.5 && tapped >= 0) {
      extra += 1.5;
      tapped = -10;
    }
    if (last !== tap || request) {
      last = tap;
      const near =
        ((x - pos.x) / (small ? 0.45 : 0.22)) ** 2 +
        ((y - pos.y) / (small ? 0.15 : 0.23)) ** 2;
      if (!paused && (near < 1 || request) && t - leave > 11) {
        tapped = leave = t;
      }
    }
    const age = t - tapped;
    // Keep the accumulated phase continuous when the stronger kick ends.
    const path = glide(t, small, sx - 0.5, sy - 0.5, age);
    const s = Math.min(age / 2.5, 1);
    path.cycle += extra + (tapped >= 0 ? 1.5 * s * s * (3 - 2 * s) : 0);
    // The two ends of this path meet well outside the frustum.
    const lapse = t - leave;
    const ease = (a: number, b: number) => {
      const k = Math.min(1, Math.max(0, (lapse - a) / (b - a)));
      return k * k * (3 - 2 * k);
    };
    const out = ease(0.06, 5.85),
      back = ease(6.15, 11.6);
    const away = ease(1.32, 4.8) * (1 - ease(7.8, 11.6));
    path.x += lapse < 6 ? -1.39 * out : 1.31 * (1 - back);
    path.y -= 0.124 * away;
    path.zoom *= 1 - 0.41 * away;
    path.bank += 0.13 * away;
    return { ...path, away };
  };
}
