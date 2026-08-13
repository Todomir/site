import { animate } from "motion";

/* The fan: each photo behind turns a little further toward the trailing
  edge and shrinks a touch, pivoting low so the top corners spread while the
  bottoms stay nearly pinned — the way a pile actually splays when you tap
  its side. */
const FAN_ROTATE_DEG = 2.8;
const FAN_SCALE = 0.022;
const PEEK_PX = 8;
const TILT_PER_PX = 0.04;
const COMMIT_RATIO = 0.35;
/* The travelling photo clears most of a card width before it changes
  layers; anything less and the swap happens under overlapping pixels. */
const OUT_RATIO = 0.85;
/* It sags rather than lifts on the way out — dealt onto the table, not
  tossed over the shoulder. */
const SAG_RATIO = 0.06;
const LEAN_DEG = 10;
/* Screen gravity. Tuned so a photo at the reference width comes around in
  roughly half a second; every other timing is derived from it. */
const GRAVITY_PX_S2 = 7500;
const MIN_TRAVEL_S = 0.3;
const MAX_TRAVEL_S = 0.8;
/* The pile reacts a beat after the top photo leaves. */
const PROMOTE_DELAY_RATIO = 0.08;
/* A photo this wide weighs 1; mass goes with area from there. */
const REFERENCE_WIDTH_PX = 480;
const STIFFNESS = 420;
const DAMPING_RATIO = 0.82;
/* Dense enough that linear playback between samples reads as one curve. */
const ARC_SAMPLES = 28;
/* Nobody stacks photos perfectly square. */
const SKEW_X_PX = 3;
const SKEW_Y_PX = 2.5;
const SKEW_ROTATE_DEG = 1.6;

type Cycle = "next" | "prev";
type Pose = {
  x: number;
  y: number;
  rotate: number;
  scale: number;
};

/** A photo's own lie in the pile, kept for as long as it is on screen. */
type Skew = { x: number; y: number; rotate: number };

function randomSkew(): Skew {
  return {
    x: (Math.random() * 2 - 1) * SKEW_X_PX,
    y: (Math.random() * 2 - 1) * SKEW_Y_PX,
    rotate: (Math.random() * 2 - 1) * SKEW_ROTATE_DEG,
  };
}

function prefersReducedMotion(): boolean {
  return matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function fanDir(root: HTMLElement): number {
  return getComputedStyle(root).direction === "rtl" ? -1 : 1;
}

/**
 * Rotation and shrink about a pivot at the bottom-center of the photo,
 * expressed as the center translation that pivot implies. The turn alone
 * carries each deeper photo toward the trailing edge, so the peek falls out
 * of the fan rather than being pasted on.
 */
function restPose(
  depth: number,
  dir: number,
  skew: Skew,
  width: number,
  height: number,
): Pose {
  const rotate = depth * FAN_ROTATE_DEG * dir;
  const rad = (rotate * Math.PI) / 180;
  const scale = 1 - depth * FAN_SCALE;
  const pivotY = height / 2;
  return {
    x: scale * pivotY * Math.sin(rad) + depth * PEEK_PX * dir + skew.x,
    y: pivotY * (1 - scale * Math.cos(rad)) + skew.y,
    rotate: rotate + skew.rotate,
    scale,
  };
}

function depthOf(index: number, front: number, count: number): number {
  return (index - front + count) % count;
}

/** Accelerates out of rest and decelerates into it, with no stop between. */
function easeInOut(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
}

/** A photo that left the hand already moving only has to shed that speed. */
function easeOut(t: number): number {
  return 1 - (1 - t) ** 3;
}

/** The playback fraction at which a monotonic ease reaches `target`. */
function easedFractionOf(ease: (t: number) => number, target: number): number {
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    if (ease(mid) < target) {
      lo = mid;
    } else {
      hi = mid;
    }
  }
  return (lo + hi) / 2;
}

/**
 * How long a photo needs to cover `distance` when it leaves at `speed` under
 * a constant gravity: distance = speed·t + ½·g·t². Duration therefore grows
 * with the square root of the trip, so a stack twice as wide takes about
 * forty percent longer rather than twice as long — the sublinear curve is
 * what reads as weight instead of sluggishness. A hard flick arrives sooner
 * because the speed term eats into the time.
 */
function travelTime(distance: number, speed: number): number {
  const t =
    (Math.sqrt(speed * speed + 2 * GRAVITY_PX_S2 * distance) - speed) /
    GRAVITY_PX_S2;
  return Math.min(MAX_TRAVEL_S, Math.max(MIN_TRAVEL_S, t));
}

/** Length of the arc, measured along the waypoints it is bent through. */
function pathLength(from: Pose, via: Pose, to: Pose): number {
  return (
    Math.hypot(via.x - from.x, via.y - from.y) +
    Math.hypot(to.x - via.x, to.y - via.y)
  );
}

/**
 * The spring a photo of a given width settles on. Mass follows area, so a
 * photo twice as wide is four times as heavy: it swings slower, since the
 * frequency goes with √(k/m). Damping tracks √(k·m) to hold the overshoot
 * roughly steady, then leans higher with mass so the heaviest photos put
 * themselves down with the least wobble.
 */
function settle(width: number) {
  const mass = (width / REFERENCE_WIDTH_PX) ** 2;
  const ratio = Math.min(
    0.95,
    Math.max(0.72, DAMPING_RATIO + 0.08 * (mass - 1)),
  );
  return {
    type: "spring" as const,
    stiffness: STIFFNESS,
    damping: ratio * 2 * Math.sqrt(STIFFNESS * mass),
    mass,
  };
}

function bezier(from: number, ctrl: number, to: number, t: number): number {
  const inv = 1 - t;
  return inv * inv * from + 2 * inv * t * ctrl + t * t * to;
}

/**
 * The control point that bends a quadratic through `via` at its midpoint, so
 * the curve actually reaches the waypoint we swing the photo out to.
 */
function controlThrough(from: number, via: number, to: number): number {
  return 2 * via - (from + to) / 2;
}

/**
 * One continuous curve from `from` to `to` by way of `via`, pre-eased so it
 * can play back linearly. Sampling the whole trip in a single animation keeps
 * curvature and speed continuous; stitching two arced segments would kink at
 * the seam. Because `via` sits out to one side, the sideways speed falls to
 * zero exactly there — the photo drifts to a stop at the widest point of the
 * arc and falls back in, instead of whipping past its own turnaround.
 */
function arcKeyframes(
  from: Pose,
  via: Pose,
  to: Pose,
  ease: (t: number) => number = easeInOut,
) {
  const keys = ["x", "y", "rotate", "scale"] as const;
  const ctrl = Object.fromEntries(
    keys.map((key) => [key, controlThrough(from[key], via[key], to[key])]),
  ) as Record<(typeof keys)[number], number>;

  const frames = Object.fromEntries(keys.map((key) => [key, [] as number[]])) as
    Record<(typeof keys)[number], number[]>;

  for (let i = 0; i <= ARC_SAMPLES; i++) {
    const t = ease(i / ARC_SAMPLES);
    for (const key of keys) {
      frames[key].push(bezier(from[key], ctrl[key], to[key], t));
    }
  }
  return frames;
}

function bindStack(root: HTMLElement): void {
  if (root.dataset.bound === "true") return;

  const stage = root.querySelector<HTMLElement>("[data-photo-stack-stage]");
  const live = root.querySelector<HTMLElement>("[data-photo-stack-live]");
  const cards = [
    ...root.querySelectorAll<HTMLElement>("[data-photo-stack-card]"),
  ];
  const prev = root.querySelector<HTMLButtonElement>("[data-photo-stack-prev]");
  const next = root.querySelector<HTMLButtonElement>("[data-photo-stack-next]");

  if (!stage || cards.length < 2) return;

  root.dataset.bound = "true";
  root.classList.add("is-ready");

  const count = cards.length;
  let front = 0;
  let busy = false;

  const announce = () => {
    if (!live) return;
    live.textContent = `${front + 1} of ${count}`;
  };

  /**
   * Where each card currently sits. Curves start from here rather than from a
   * computed slot, so a photo released mid-drag carries on from the hand
   * instead of snapping back to the fan first.
   */
  const poses = new Map<HTMLElement, Pose>();

  const setPose = (
    card: HTMLElement,
    pose: Pose,
    transition: Parameters<typeof animate>[2],
  ) => {
    poses.set(card, pose);
    return animate(card, pose, transition);
  };

  const poseOf = (card: HTMLElement, fallback: Pose): Pose =>
    poses.get(card) ?? fallback;

  const skews = new Map(cards.map((card) => [card, randomSkew()]));

  /* Measured here and on resize, never in a hot path: reading layout while
    styles are being written forces the browser to stop and reflow between
    frames, and a drag writes styles on every one of them. */
  let stageWidth = stage.offsetWidth;
  let stageHeight = stage.offsetHeight;

  const restOf = (card: HTMLElement, depth: number, dir: number): Pose =>
    restPose(
      depth,
      dir,
      skews.get(card) ?? { x: 0, y: 0, rotate: 0 },
      stageWidth,
      stageHeight,
    );

  const applyLayers = () => {
    for (const [index, card] of cards.entries()) {
      const depth = depthOf(index, front, count);
      card.style.zIndex = String(count - depth);
    }
  };

  const layout = (
    progress = 0,
    instant = false,
    skip: HTMLElement | null = null,
  ) => {
    const dir = fanDir(root);
    for (const [index, card] of cards.entries()) {
      const depth = depthOf(index, front, count);
      if (card === skip) continue;
      card.style.pointerEvents = depth === 0 ? "auto" : "none";
      card.style.cursor = depth === 0 ? "grab" : "";
      const visualDepth = Math.max(0, depth - progress);
      setPose(
        card,
        restOf(card, visualDepth, dir),
        instant ? { duration: 0 } : settle(stageWidth),
      );
    }
    applyLayers();
  };

  /* `exit` is the side the travelling photo swings out to. Buttons and keys
    send it away from the fan — out the open side, where there is nothing to
    cross — while a drag passes the hand's direction so the photo keeps going
    the way it was thrown. */
  const commit = async (cycle: Cycle, exit = -fanDir(root), release = 0) => {
    if (busy) return;
    busy = true;

    const dir = fanDir(root);
    const nextFront = (front + (cycle === "next" ? 1 : count - 1)) % count;

    let traveler: HTMLElement;
    let travelerDest: Pose;

    switch (cycle) {
      case "next": {
        traveler = cards[front];
        travelerDest = restOf(traveler, count - 1, dir);
        break;
      }
      case "prev": {
        traveler = cards[(front + count - 1) % count];
        travelerDest = restOf(traveler, 0, dir);
        break;
      }
      default: {
        const _exhaustive: never = cycle;
        busy = false;
        return _exhaustive;
      }
    }

    const travelerFrom = poseOf(
      traveler,
      restOf(traveler, depthOf(cards.indexOf(traveler), front, count), dir),
    );

    if (prefersReducedMotion()) {
      front = nextFront;
      layout(0, true);
      announce();
      busy = false;
      return;
    }

    /* The turnaround: out to the side, sagging a little, leaning into its
      own direction of travel the way a card leans when you slide it off a
      pile. The same waypoint serves both directions — next passes through
      it on the way under, prev on the way back out from under. */
    const via: Pose = {
      x: travelerFrom.x + exit * stageWidth * OUT_RATIO,
      y: travelerFrom.y + stageHeight * SAG_RATIO,
      rotate: exit * LEAN_DEG,
      scale: (travelerFrom.scale + travelerDest.scale) / 2,
    };

    /* The trip the photo actually makes, at the speed it actually left. A
      drag that flung it wide has further to go but arrives with momentum
      already spent on the distance. */
    const travel = travelTime(
      pathLength(travelerFrom, via, travelerDest),
      release,
    );
    const promoteDelay = travel * PROMOTE_DELAY_RATIO;
    const arcEase = release > 0 ? easeOut : easeInOut;

    front = nextFront;
    announce();
    traveler.style.pointerEvents = cycle === "prev" ? "auto" : "none";
    traveler.style.cursor = cycle === "prev" ? "grab" : "";
    /* Going under, it stays on top until it is clear; coming out from
      under, it stays at the bottom until it is clear. Either way it is the
      only card that changes layers. */
    traveler.style.zIndex = cycle === "next" ? String(count + 1) : "1";

    /* The pile does not dodge. Each photo turns to its new slot in place on
      a spring, a beat behind the traveller, and puts itself down with the
      slight overshoot of settling paper. */
    const jobs: Promise<unknown>[] = [];
    for (const [index, card] of cards.entries()) {
      if (card === traveler) continue;
      const destDepth = depthOf(index, nextFront, count);
      const destPose = restOf(card, destDepth, dir);
      card.style.pointerEvents = destDepth === 0 ? "auto" : "none";
      card.style.cursor = destDepth === 0 ? "grab" : "";
      poses.set(card, destPose);
      jobs.push(
        (async () => {
          await animate(card, destPose, {
            ...settle(stageWidth),
            delay: promoteDelay,
          });
        })(),
      );
    }

    /* Handed over at the turnaround, where the photo is furthest from the
      pile and the swap in paint order has almost no overlapping pixels to
      show. `handoffAt` inverts the ease because the keyframes are pre-eased:
      a thrown photo covers the front half of its curve early in wall time,
      and a timer pinned to the halfway clock would swap it long after the
      widest point. Driven off the same frame loop as the photos rather than
      a wall-clock timer: a timer keeps its own schedule, so a busy frame
      lands the swap somewhere other than the turnaround and the photos
      visibly jump past each other. */
    let handed = false;
    const handoffAt = easedFractionOf(arcEase, 0.5);
    const apex = animate(0, 1, {
      duration: travel,
      ease: "linear",
      onUpdate: (progress) => {
        if (handed || progress < handoffAt) return;
        handed = true;
        applyLayers();
      },
    });
    poses.set(traveler, travelerDest);

    try {
      await Promise.all([
        (async () => {
          await animate(
            traveler,
            arcKeyframes(travelerFrom, via, travelerDest, arcEase),
            { duration: travel, ease: "linear" },
          );
        })(),
        ...jobs,
      ]);
    } finally {
      apex.stop();
      layout(0, true);
      busy = false;
    }
  };

  layout(0, true);
  announce();

  let pointerId: number | null = null;
  let dragCard: HTMLElement | null = null;
  let originX = 0;
  let originY = 0;
  let lastX = 0;
  let lastY = 0;
  let lastT = 0;
  let vx = 0;
  let vy = 0;
  let dragFrame = 0;

  new ResizeObserver(() => {
    stageWidth = stage.offsetWidth;
    stageHeight = stage.offsetHeight;
    if (!busy && pointerId === null) layout(0, true);
  }).observe(stage);

  /* Pointers report faster than the screen draws — 120Hz and beyond — and
    every extra report would spawn styles the browser never paints. The
    handler only records where the hand is; one frame callback moves the
    photos, once, at whatever rate the screen actually refreshes. */
  const applyDrag = () => {
    dragFrame = 0;
    const card = dragCard;
    if (!card) return;
    const dx = lastX - originX;
    const dy = lastY - originY;
    const progress = Math.min(
      1,
      Math.hypot(dx, dy) / (stageWidth * COMMIT_RATIO),
    );
    const skew = skews.get(card) ?? { x: 0, y: 0, rotate: 0 };
    setPose(
      card,
      {
        x: skew.x + dx,
        y: skew.y + dy,
        rotate: skew.rotate + dx * TILT_PER_PX,
        scale: 1,
      },
      { duration: 0 },
    );
    layout(progress, true, card);
    card.style.zIndex = String(count + 1);
  };

  const onPointerDown = (event: PointerEvent) => {
    if (busy || pointerId !== null || !event.isPrimary) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    const card = cards[front];
    if (event.currentTarget !== card) return;

    pointerId = event.pointerId;
    dragCard = card;
    card.style.cursor = "grabbing";
    originX = event.clientX;
    originY = event.clientY;
    lastX = event.clientX;
    lastY = event.clientY;
    lastT = event.timeStamp;
    vx = 0;
    vy = 0;
    /* Last, because capture can be refused for a pointer that ended between
      dispatch and here. The drag is still tracked without it; leaving the
      origin unrecorded would strand it against stale coordinates. */
    card.setPointerCapture(pointerId);
    event.preventDefault();
  };

  const onPointerMove = (event: PointerEvent) => {
    if (pointerId !== event.pointerId || !dragCard) return;
    const dt = event.timeStamp - lastT;
    if (dt > 0) {
      vx = ((event.clientX - lastX) / dt) * 1000;
      vy = ((event.clientY - lastY) / dt) * 1000;
    }
    lastX = event.clientX;
    lastY = event.clientY;
    lastT = event.timeStamp;

    if (!dragFrame) dragFrame = requestAnimationFrame(applyDrag);
  };

  const onPointerUp = (event: PointerEvent) => {
    if (pointerId !== event.pointerId || !dragCard) return;
    const card = dragCard;
    if (card.hasPointerCapture(pointerId)) {
      card.releasePointerCapture(pointerId);
    }
    /* The hand's final position lands before the frame that would have
      drawn it; the commit curve starts from the recorded pose either way. */
    if (dragFrame) {
      cancelAnimationFrame(dragFrame);
      dragFrame = 0;
    }
    pointerId = null;
    dragCard = null;
    card.style.cursor = "grab";

    const dx = event.clientX - originX;
    const dy = event.clientY - originY;
    const thrown =
      Math.hypot(dx, dy) > stageWidth * COMMIT_RATIO ||
      Math.hypot(vx, vy) > 800;

    if (!thrown) {
      layout();
      return;
    }

    /* A throw is always the top photo going to the back, whichever way it
      went. Pulling one off the bottom mid-throw would fight the hand. It
      leaves on the side it was thrown to, falling back to the open side for
      a purely vertical throw. */
    void commit("next", Math.sign(dx) || -fanDir(root), Math.hypot(vx, vy));
  };

  for (const card of cards) {
    card.addEventListener("pointerdown", onPointerDown);
    card.addEventListener("pointermove", onPointerMove);
    card.addEventListener("pointerup", onPointerUp);
    card.addEventListener("pointercancel", onPointerUp);
    card.addEventListener("lostpointercapture", onPointerUp);
  }

  prev?.addEventListener("click", () => {
    void commit("prev");
  });
  next?.addEventListener("click", () => {
    void commit("next");
  });

  root.addEventListener("keydown", (event) => {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      void commit(fanDir(root) >= 0 ? "next" : "prev");
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      void commit(fanDir(root) >= 0 ? "prev" : "next");
    }
  });
}

export function bindPhotoStacks(): void {
  for (const root of document.querySelectorAll<HTMLElement>("[data-photo-stack]")) {
    bindStack(root);
  }
}
