// Runway motion. One number, p (the current look as a float), drives the models, the pieces rail
// and the look counter. The line is mirrored: the front model stands on the left, the rest walk
// back into the haze on the right, and dragging left brings the next look forward.

// depth stops from d = -1 (leaving past the rail) to d = 5 (arriving out of the haze)
const KX = [1.2, 0.744, 0.496, 0.346, 0.235, 0.15, 0.085];
const KF = [1.14, 0.89, 0.777, 0.704, 0.651, 0.616, 0.59];
const KH = [1.18, 0.832, 0.574, 0.436, 0.334, 0.258, 0.19];
const KB = [0, 0, 1.5, 4, 8, 12, 17];
const KO = [1, 1, 1, 1, 0.86, 0.5, 0];

const wrap = (x: number, n: number) => ((x % n) + n) % n;
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));

export type RunwayParts = {
  stage: HTMLElement;
  rail: HTMLElement;
  ring: HTMLElement;
  roll: HTMLElement;
  wait: HTMLElement;
};

type Options = {
  /** width / height of model i */
  ratio: (i: number) => number;
  /** resolves when every image and font is ready */
  ready: Promise<unknown>;
  /** called whenever a different look reaches the front */
  onLook?: (i: number) => void;
};

export function startRunway({ stage, rail, ring, roll, wait }: RunwayParts, { ratio, ready, onLook }: Options) {
  const calm = matchMedia("(prefers-reduced-motion:reduce)").matches;
  const people = [...stage.querySelectorAll<HTMLElement>(".olv-m")].map((e) => ({ e, r: 0, f: "", o: "" }));
  const cards = [...rail.querySelectorAll<HTMLElement>(".olv-card")];
  const N = people.length;
  const first = () => roll.firstElementChild as HTMLElement;

  let W = 0, H = 0, base = 0, cardS = 0, side = false, dirty = true, p = 0, target = 0, last = 0, front = -1;
  function size() {
    W = stage.clientWidth; H = stage.clientHeight; base = H * 1.2; side = innerWidth <= 820;
    people.forEach((m, i) => { m.r = ratio(i); m.e.style.width = base * m.r + "px"; m.e.style.height = base + "px"; });
    cardS = side ? 160 : rail.clientHeight / 3;
    cards.forEach((c) => (c.style.height = side ? "100%" : cardS + "px"));
    dirty = true;
  }

  function paint() {
    people.forEach((m, i) => {
      let d = wrap(i - p, N); if (d > N - 1) d -= N;
      const k = clamp(d + 1, 0, 6), a = Math.floor(k), b = Math.min(6, a + 1), t = k - a, mix = (A: number[]) => A[a]! + (A[b]! - A[a]!) * t;
      const h = mix(KH) * H, s = h / base, w = h * m.r, x = (1 - mix(KX)) * W - w / 2, y = mix(KF) * H - h;
      m.e.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) scale(${s.toFixed(4)})`;
      const f = mix(KB) / s, fs = f < 0.2 ? "none" : `blur(${f.toFixed(1)}px)`, o = mix(KO).toFixed(3);
      if (fs !== m.f) { m.f = fs; m.e.style.filter = fs; }
      if (o !== m.o) { m.o = o; m.e.style.opacity = o; }
      m.e.style.zIndex = String(100 - Math.round(d * 10));
    });
    const all = cardS * cards.length;
    cards.forEach((c, i) => {
      let y = wrap(i * cardS - p * 2 * cardS, all); if (y > all - cardS) y -= all;
      c.style.transform = side ? `translate3d(${y.toFixed(1)}px,0,0)` : `translate3d(0,${y.toFixed(1)}px,0)`;
    });
    roll.style.transform = `translate3d(0,${(-wrap(p, N) * first().offsetHeight).toFixed(1)}px,0)`;
    const now = wrap(Math.round(p), N);
    if (now !== front) { front = now; onLook?.(now); }
  }

  let mx = 0, my = 0, cx = 0, cy = 0, down = false, sx = 0, st = 0, moved = 0, wheelT = 0;
  function frame(now: number) {
    const dt = Math.min(50, now - last) || 16; last = now;
    const was = p;
    if (calm) p = target; else p += (target - p) * (1 - Math.exp(-dt * 0.0072));
    if (Math.abs(target - p) < 0.0004) p = target;
    if (p !== was || dirty) { dirty = false; paint(); }
    cx += (mx - cx) * 0.32; cy += (my - cy) * 0.32;
    ring.style.transform = `translate3d(${cx.toFixed(1)}px,${cy.toFixed(1)}px,0)`;
  }

  const PULL = () => Math.max(150, W * 0.2);
  const onEnter = (e: PointerEvent) => { if (e.pointerType === "mouse") ring.classList.add("show"); };
  const onLeave = () => ring.classList.remove("show");
  const onMove = (e: PointerEvent) => {
    const r = stage.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top;
    if (!down) return;
    const dx = e.clientX - sx; moved = Math.max(moved, Math.abs(dx)); target = st - dx / PULL();
  };
  const onDown = (e: PointerEvent) => {
    if ((e.target as Element).closest("a, button")) return;
    down = true; sx = e.clientX; st = target; moved = 0; stage.setPointerCapture(e.pointerId); ring.classList.add("drag");
  };
  const release = (e: PointerEvent) => {
    if (!down) return; down = false; ring.classList.remove("drag");
    if (moved < 6) {
      const hit = document.elementsFromPoint(e.clientX, e.clientY).find((x) => x.classList && x.classList.contains("olv-m")) as HTMLElement | undefined;
      if (hit) { let d = wrap(+(hit.dataset.i ?? 0) - target, N); d = Math.round(d); if (d > 0 && d < N) target = Math.round(target) + d; }
    } else target = Math.round(target);
  };
  const onWheel = (e: WheelEvent) => {
    e.preventDefault(); target += clamp(e.deltaY + e.deltaX, -120, 120) / 420;
    clearTimeout(wheelT); wheelT = window.setTimeout(() => { target = Math.round(target); }, 150);
  };
  const onKey = (e: KeyboardEvent) => {
    const el = e.target as HTMLElement | null;
    if (el?.closest("input, textarea, select, [contenteditable]")) return;
    if (["ArrowRight", "ArrowDown"].includes(e.key)) { e.preventDefault(); target = Math.round(target) + 1; }
    if (["ArrowLeft", "ArrowUp"].includes(e.key)) { e.preventDefault(); target = Math.round(target) - 1; }
  };

  addEventListener("resize", size);
  addEventListener("keydown", onKey);
  stage.addEventListener("pointerenter", onEnter);
  stage.addEventListener("pointerleave", onLeave);
  stage.addEventListener("pointermove", onMove);
  stage.addEventListener("pointerdown", onDown);
  stage.addEventListener("pointerup", release);
  stage.addEventListener("pointercancel", release);
  stage.addEventListener("wheel", onWheel, { passive: false });

  let raf = 0, alive = true;
  const loop = (t: number) => { frame(t); raf = requestAnimationFrame(loop); };
  ready.then(() => document.fonts.ready).then(() => {
    if (!alive) return;
    size(); paint(); wait.classList.add("gone");
  });
  size(); raf = requestAnimationFrame(loop);

  return () => {
    alive = false;
    cancelAnimationFrame(raf);
    clearTimeout(wheelT);
    removeEventListener("resize", size);
    removeEventListener("keydown", onKey);
    stage.removeEventListener("pointerenter", onEnter);
    stage.removeEventListener("pointerleave", onLeave);
    stage.removeEventListener("pointermove", onMove);
    stage.removeEventListener("pointerdown", onDown);
    stage.removeEventListener("pointerup", release);
    stage.removeEventListener("pointercancel", release);
    stage.removeEventListener("wheel", onWheel);
    wait.classList.remove("gone");
  };
}
