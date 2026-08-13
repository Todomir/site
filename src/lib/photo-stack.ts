import { animate } from "motion";

/* How much of each photo behind stays in view along the trailing edge. */
const PEEK_PX = 20;
/* Matches the stage's `perspective-distant`. */
const PERSPECTIVE_PX = 1200;
const FAN_Z_PX = 36;
const FAN_SCALE = 0.025;
const FAN_ROTATE_DEG = 2.2;
const FAN_ROTATE_Y_DEG = 3;
const TILT_PER_PX = 0.08;
const COMMIT_RATIO = 0.35;
/* Traveller and stack reach must add up to about one card width, so the two
  are side by side rather than stacked when their layers swap at the apex. */
const ARC_X_RATIO = 0.58;
const ARC_Y_RATIO = 0.34;
const ARC_ROTATE_Y_DEG = 10;
const LIFT_Z_PX = 56;
/* Screen gravity. Tuned so a photo at the reference width comes around in
  roughly half a second; every other timing is derived from it. */
const GRAVITY_PX_S2 = 5600;
const MIN_TRAVEL_S = 0.28;
const MAX_TRAVEL_S = 0.8;
/* The stack reacts a beat after the hand starts, and travels less far. */
const CLEAR_DELAY_RATIO = 0.09;
const CLEAR_REACH = 0.6;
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
  z: number;
  rotate: number;
  rotateY: number;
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
 * How wide a photo reads at a given depth, once both the explicit scale and
 * the perspective foreshortening of `translateZ` are accounted for.
 */
function fanScale(depth: number): number {
  const z = depth * FAN_Z_PX;
  return (1 - depth * FAN_SCALE) * (PERSPECTIVE_PX / (PERSPECTIVE_PX + z));
}

/**
 * Photos behind sit further along the trailing edge than their own shrink
 * pulls them in, so a fixed sliver of each stays visible and the pile reads
 * as a stack rather than one photo.
 */
function restPose(
  depth: number,
  dir: number,
  skew: Skew,
  width: number,
): Pose {
  const inset = (width * (1 - fanScale(depth))) / 2;
  return {
    x: (inset + depth * PEEK_PX) * dir + skew.x,
    y: skew.y,
    z: -depth * FAN_Z_PX,
    rotate: depth * FAN_ROTATE_DEG * dir + skew.rotate,
    rotateY: depth * FAN_ROTATE_Y_DEG * dir,
    scale: 1 - depth * FAN_SCALE,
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
 * the curve actually reaches the waypoint we lift the photo to.
 */
function controlThrough(from: number, via: number, to: number): number {
  return 2 * via - (from + to) / 2;
}

/**
 * One continuous curve from `from` to `to` by way of `via`, pre-eased so it
 * can play back linearly. Sampling the whole trip in a single animation keeps
 * curvature and speed continuous; stitching two arced segments would kink at
 * the seam.
 */
function arcKeyframes(
  from: Pose,
  via: Pose,
  to: Pose,
  ease: (t: number) => number = easeInOut,
) {
  const keys = ["x", "y", "z", "rotate", "rotateY", "scale"] as const;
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

  const restOf = (card: HTMLElement, depth: number, dir: number): Pose =>
    restPose(
      depth,
      dir,
      skews.get(card) ?? { x: 0, y: 0, rotate: 0 },
      stage.getBoundingClientRect().width,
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
        instant
          ? { duration: 0 }
          : settle(stage.getBoundingClientRect().width),
      );
    }
    applyLayers();
  };

  /* `exit` is the side the travelling photo swings out to. It follows the
    fan for buttons and keys, but a drag passes the hand's direction so the
    photo keeps going the way it was thrown. */
  const commit = async (cycle: Cycle, exit = fanDir(root), release = 0) => {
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

    const { width, height } = stage.getBoundingClientRect();
    const lift: Pose = {
      x: travelerFrom.x + exit * width * ARC_X_RATIO,
      y: travelerFrom.y - height * ARC_Y_RATIO,
      z: LIFT_Z_PX,
      rotate: travelerFrom.rotate + exit * ARC_ROTATE_Y_DEG * 0.4,
      rotateY:
        cycle === "next" ? exit * ARC_ROTATE_Y_DEG : -exit * ARC_ROTATE_Y_DEG,
      scale: cycle === "next" ? 0.98 : 1.02,
    };

    /* The trip the photo actually makes, at the speed it actually left. A
      drag that flung it wide has further to go but arrives with momentum
      already spent on the distance. */
    const travel = travelTime(
      pathLength(travelerFrom, lift, travelerDest),
      release,
    );
    const clearDelay = travel * CLEAR_DELAY_RATIO;
    const arcEase = release > 0 ? easeOut : easeInOut;

    front = nextFront;
    announce();
    traveler.style.pointerEvents = cycle === "prev" ? "auto" : "none";
    traveler.style.cursor = cycle === "prev" ? "grab" : "";
    traveler.style.zIndex = cycle === "next" ? String(count + 1) : "1";

    const jobs: Promise<unknown>[] = [];
    for (const [index, card] of cards.entries()) {
      if (card === traveler) continue;
      const destDepth = depthOf(index, nextFront, count);
      const destPose = restOf(card, destDepth, dir);
      const fromPose = poseOf(card, destPose);
      const clear: Pose = {
        x: fromPose.x - exit * width * ARC_X_RATIO * CLEAR_REACH,
        /* Settles down as the traveller lifts, so the two are vertically
          apart at the apex instead of riding up together. */
        y: fromPose.y + height * ARC_Y_RATIO * CLEAR_REACH * 0.35,
        /* Lift the pile from its own depth rather than to a shared one.
          Sending every photo to the same z collapsed the fan into a single
          plane at mid-flight, and photos at equal depth slide through each
          other instead of reading as a stack. */
        z:
          (fromPose.z + destPose.z) / 2 +
          (cycle === "next" ? LIFT_Z_PX * 0.3 : -LIFT_Z_PX * 0.3),
        rotate: fromPose.rotate,
        rotateY: -lift.rotateY,
        scale: (fromPose.scale + destPose.scale) / 2,
      };
      card.style.pointerEvents = destDepth === 0 ? "auto" : "none";
      card.style.cursor = destDepth === 0 ? "grab" : "";
      poses.set(card, destPose);
      jobs.push(
        (async () => {
          /* The pile shares the traveller's window despite moving less far,
            so it drifts rather than darts — one photo is light, a stack of
            them is not. */
          await animate(card, arcKeyframes(fromPose, clear, destPose), {
            duration: travel,
            ease: "linear",
            delay: clearDelay,
          });
        })(),
      );
    }

    /* Handed over between the two apexes, where the gap is widest and the
      swap in paint order has almost no overlapping pixels to show. Driven off
      the same frame loop as the photos rather than a wall-clock timer: a timer
      keeps its own schedule, so a busy frame lands the swap somewhere other
      than the apex and the photos visibly jump past each other. */
    let handed = false;
    const apex = animate(0, 1, {
      duration: travel + clearDelay,
      ease: "linear",
      onUpdate: (progress) => {
        if (handed || progress < 0.5) return;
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
            arcKeyframes(travelerFrom, lift, travelerDest, arcEase),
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
    const card = dragCard;
    const dx = event.clientX - originX;
    const dy = event.clientY - originY;
    const dt = event.timeStamp - lastT;
    if (dt > 0) {
      vx = ((event.clientX - lastX) / dt) * 1000;
      vy = ((event.clientY - lastY) / dt) * 1000;
    }
    lastX = event.clientX;
    lastY = event.clientY;
    lastT = event.timeStamp;

    const width = stage.getBoundingClientRect().width;
    const progress = Math.min(1, Math.hypot(dx, dy) / (width * COMMIT_RATIO));
    const skew = skews.get(card) ?? { x: 0, y: 0, rotate: 0 };
    setPose(
      card,
      {
        x: skew.x + dx,
        y: skew.y + dy,
        z: 28,
        rotate: skew.rotate + dx * TILT_PER_PX,
        rotateY: dx * 0.05,
        scale: 1,
      },
      { duration: 0 },
    );
    layout(progress, true, card);
    card.style.zIndex = String(count + 1);
  };

  const onPointerUp = (event: PointerEvent) => {
    if (pointerId !== event.pointerId || !dragCard) return;
    const card = dragCard;
    if (card.hasPointerCapture(pointerId)) {
      card.releasePointerCapture(pointerId);
    }
    pointerId = null;
    dragCard = null;
    card.style.cursor = "grab";

    const dx = event.clientX - originX;
    const dy = event.clientY - originY;
    const width = stage.getBoundingClientRect().width;
    const thrown =
      Math.hypot(dx, dy) > width * COMMIT_RATIO || Math.hypot(vx, vy) > 800;

    if (!thrown) {
      layout();
      return;
    }

    /* A throw is always the top photo going to the back, whichever way it
      went. Pulling one off the bottom mid-throw would fight the hand. It
      leaves on the side it was thrown to, falling back to the fan for a
      purely vertical throw. */
    void commit("next", Math.sign(dx) || fanDir(root), Math.hypot(vx, vy));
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
