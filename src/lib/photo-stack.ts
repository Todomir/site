import { playButtonSound } from "@/lib/button-sounds";

/* The fan: each photo behind turns a little further toward the trailing
  edge and shrinks a touch, pivoting low so the top corners spread while the
  bottoms stay nearly pinned — the way a pile actually splays when you tap
  its side. */
const FAN_ROTATE_DEG = 2.8;
const FAN_SCALE = 0.022;
const PEEK_PX = 8;
const TILT_PER_PX = 0.04;
const COMMIT_RATIO = 0.35;
/* The turnaround sits past a full card width — wide enough that even with
  the travelling photo leaned over and the pile fanned toward it, no pixels
  overlap at the instant the paint order flips. Any overlap at that instant
  reads as one photo passing through another. */
const OUT_RATIO = 1.25;
const LAYER_CLEARANCE_PX = 8;
const MAX_CLEARANCE_STEPS = 4;
/* It sags rather than lifts on the way out — dealt onto the table, not
  tossed over the shoulder. */
const SAG_RATIO = 0.06;
const LEAN_DEG = 10;
/* Screen gravity. Tuned so a photo at the reference width comes around in
  roughly half a second; every other timing is derived from it. */
const GRAVITY_PX_S2 = 7500;
/* A thrown photo is already moving, so the same gravity reads as a rush.
  It falls under a weaker pull and is not allowed to finish as quickly. */
const DRAG_GRAVITY_PX_S2 = 5200;
const MIN_TRAVEL_S = 0.3;
const DRAG_MIN_TRAVEL_S = 0.42;
const MAX_TRAVEL_S = 0.8;
/* The outbound leg of a throw, relative to the same trip from a button. */
const DRAG_EXIT_DURATION_SCALE = 1.5;
/* Throw timing is interpolated across this window: the mobile width is
  the slow end, the desktop width the fast end. */
const MOBILE_VIEWPORT_PX = 390;
const DESKTOP_VIEWPORT_PX = 1280;
/* The pile reacts a beat after the top photo leaves. */
const PROMOTE_DELAY_RATIO = 0.08;
/* A photo this wide weighs 1; mass goes with area from there. */
const REFERENCE_WIDTH_PX = 480;
const STIFFNESS = 420;
const DAMPING_RATIO = 0.82;
/* Dense enough that linear playback between samples reads as one curve. */
const ARC_SAMPLES = 28;
const SPRING_SAMPLES_PER_S = 120;
/* A spring is done when what is left of it could not move a pixel. */
const SPRING_REST = 0.005;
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

function generateRandomSkew(): Skew {
  return {
    x: (Math.random() * 2 - 1) * SKEW_X_PX,
    y: (Math.random() * 2 - 1) * SKEW_Y_PX,
    rotate: (Math.random() * 2 - 1) * SKEW_ROTATE_DEG,
  };
}

function hasReducedMotionPreference(): boolean {
  return matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function interpolate(from: number, to: number, progress: number): number {
  return from + (to - from) * progress;
}

/** 0 at the mobile width, 1 at the desktop width, clamped in between. */
function calculateDesktopProgress(viewportWidth: number): number {
  return Math.min(
    1,
    Math.max(
      0,
      (viewportWidth - MOBILE_VIEWPORT_PX) /
        (DESKTOP_VIEWPORT_PX - MOBILE_VIEWPORT_PX),
    ),
  );
}

/* While photos are in flight the page holds still: no touch panning, no
  wheel. Without this, the pan a thumb smuggles into a tap keeps scrolling
  the page under the animation. Counted, because two stacks can animate at
  once and the page must stay locked until the last one lands. */
let scrollLockCount = 0;
let previousRootTouchAction = "";

const SCROLL_KEYS = new Set([
  " ",
  "ArrowDown",
  "ArrowUp",
  "End",
  "Home",
  "PageDown",
  "PageUp",
]);

function preventScrollEvent(event: Event): void {
  event.preventDefault();
}

function preventScrollKey(event: KeyboardEvent): void {
  if (SCROLL_KEYS.has(event.key)) event.preventDefault();
}

function lockPageScroll(): void {
  scrollLockCount++;
  if (scrollLockCount > 1) return;
  const rootStyle = document.documentElement.style;
  previousRootTouchAction = rootStyle.touchAction;
  rootStyle.touchAction = "none";
  addEventListener("touchmove", preventScrollEvent, { passive: false });
  addEventListener("wheel", preventScrollEvent, { passive: false });
  addEventListener("keydown", preventScrollKey);
}

function unlockPageScroll(): void {
  scrollLockCount--;
  if (scrollLockCount > 0) return;
  document.documentElement.style.touchAction = previousRootTouchAction;
  removeEventListener("touchmove", preventScrollEvent);
  removeEventListener("wheel", preventScrollEvent);
  removeEventListener("keydown", preventScrollKey);
}

function getFanDirection(root: HTMLElement): number {
  return getComputedStyle(root).direction === "rtl" ? -1 : 1;
}

/**
 * One string per pose, because a whole `transform` is the one thing the
 * browser will animate on the compositor thread. Split the pose into
 * separate x/y/rotate values driven from script and every frame has to
 * cross the main thread instead; keep it a single property and the photos
 * glide at the screen's own refresh rate no matter what the page is doing.
 */
function formatTransform(pose: Pose): string {
  return `translate3d(${pose.x}px, ${pose.y}px, 0) scale(${pose.scale}) rotate(${pose.rotate}deg)`;
}

function interpolatePose(from: Pose, to: Pose, p: number): Pose {
  return {
    x: from.x + (to.x - from.x) * p,
    y: from.y + (to.y - from.y) * p,
    rotate: from.rotate + (to.rotate - from.rotate) * p,
    scale: from.scale + (to.scale - from.scale) * p,
  };
}

/**
 * Rotation and shrink about a pivot at the bottom-center of the photo,
 * expressed as the center translation that pivot implies. The turn alone
 * carries each deeper photo toward the trailing edge, so the peek falls out
 * of the fan rather than being pasted on.
 */
function calculateRestPose(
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

function getCardDepth(index: number, front: number, count: number): number {
  return (index - front + count) % count;
}

/** Accelerates out of rest and decelerates into it, with no stop between. */
function calculateEaseInOut(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
}

/** A photo that left the hand already moving only has to shed that speed. */
function calculateEaseOut(t: number): number {
  return 1 - (1 - t) ** 3;
}

/** The wall-clock fraction at which a monotonic ease reaches `progress`. */
function calculatePlaybackFraction(
  ease: (t: number) => number,
  progress: number,
): number {
  let low = 0;
  let high = 1;
  for (let i = 0; i < 24; i++) {
    const middle = (low + high) / 2;
    if (ease(middle) < progress) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

/**
 * How long a photo needs to cover `distance` when it leaves at `speed` under
 * a constant gravity: distance = speed·t + ½·g·t². Duration therefore grows
 * with the square root of the trip, so a stack twice as wide takes about
 * forty percent longer rather than twice as long — the sublinear curve is
 * what reads as weight instead of sluggishness. A hard flick arrives sooner
 * because the speed term eats into the time.
 */
function calculateTravelTime(
  distance: number,
  speed: number,
  gravity = GRAVITY_PX_S2,
  floor = MIN_TRAVEL_S,
): number {
  const t =
    (Math.sqrt(speed * speed + 2 * gravity * distance) - speed) / gravity;
  return Math.min(MAX_TRAVEL_S, Math.max(floor, t));
}

/** Length of the arc, measured along the waypoints it is bent through. */
function calculatePathLength(from: Pose, via: Pose, to: Pose): number {
  return (
    Math.hypot(via.x - from.x, via.y - from.y) +
    Math.hypot(to.x - via.x, to.y - via.y)
  );
}

/**
 * The spring a photo of a given width settles on, played out in advance.
 * Mass follows area, so a photo twice as wide is four times as heavy: it
 * swings slower, since the frequency goes with √(k/m). Damping tracks
 * √(k·m) to hold the overshoot roughly steady, then leans higher with mass
 * so the heaviest photos put themselves down with the least wobble. The
 * closed-form curve is sampled into keyframes rather than solved per frame,
 * for the same compositor-thread reason as the arcs.
 */
function generateSpringFrames(
  from: Pose,
  to: Pose,
  width: number,
): { frames: Keyframe[]; seconds: number } {
  const mass = (width / REFERENCE_WIDTH_PX) ** 2;
  const zeta = Math.min(
    0.95,
    Math.max(0.72, DAMPING_RATIO + 0.08 * (mass - 1)),
  );
  const omega = Math.sqrt(STIFFNESS / mass);
  const omegaD = omega * Math.sqrt(1 - zeta * zeta);
  const seconds = -Math.log(SPRING_REST) / (zeta * omega);

  const samples = Math.max(24, Math.round(seconds * SPRING_SAMPLES_PER_S));
  const frames: Keyframe[] = [];
  for (let i = 0; i < samples; i++) {
    const t = (seconds * i) / samples;
    const p =
      1 -
      Math.exp(-zeta * omega * t) *
        (Math.cos(omegaD * t) +
          ((zeta * omega) / omegaD) * Math.sin(omegaD * t));
    frames.push({ transform: formatTransform(interpolatePose(from, to, p)) });
  }
  frames.push({ transform: formatTransform(to) });
  return { frames, seconds };
}

function calculateQuadraticBezier(
  from: number,
  ctrl: number,
  to: number,
  t: number,
): number {
  const inv = 1 - t;
  return inv * inv * from + 2 * inv * t * ctrl + t * t * to;
}

/**
 * The control point that bends a quadratic through `via` at its midpoint, so
 * the curve actually reaches the waypoint we swing the photo out to.
 */
function calculateControlPoint(from: number, via: number, to: number): number {
  return 2 * via - (from + to) / 2;
}

/**
 * One continuous curve from `from` to `to` by way of `via`, pre-eased so it
 * can play back linearly. Sampling the whole trip in a single animation keeps
 * curvature and speed continuous; stitching two arced segments would kink at
 * the seam. Because `via` sits out to one side, the sideways speed falls to
 * zero exactly there — the photo drifts to a stop at the widest point of the
 * arc and falls back in, instead of whipping past its own turnaround.
 *
 * The two halves are returned separately. The traveller stops at `via` after
 * the outbound half; the caller can inspect the rendered rectangles and
 * change layers only after they are truly disjoint, then start the inbound
 * half. Keeping that decision out of precomputed keyframes is what makes the
 * solid-object guarantee independent of screen size and renderer rounding.
 */
function generateArcSegments(
  from: Pose,
  via: Pose,
  to: Pose,
  ease: (t: number) => number,
): {
  outbound: Keyframe[];
  inbound: Keyframe[];
  handoffOffset: number;
} {
  const ctrl = {
    x: calculateControlPoint(from.x, via.x, to.x),
    y: calculateControlPoint(from.y, via.y, to.y),
    rotate: calculateControlPoint(from.rotate, via.rotate, to.rotate),
    scale: calculateControlPoint(from.scale, via.scale, to.scale),
  };

  const poseAt = (progress: number): Pose => ({
    x: calculateQuadraticBezier(from.x, ctrl.x, to.x, progress),
    y: calculateQuadraticBezier(from.y, ctrl.y, to.y, progress),
    rotate: calculateQuadraticBezier(
      from.rotate,
      ctrl.rotate,
      to.rotate,
      progress,
    ),
    scale: calculateQuadraticBezier(from.scale, ctrl.scale, to.scale, progress),
  });

  const handoffOffset = calculatePlaybackFraction(ease, 0.5);
  const sample = (wallStart: number, wallEnd: number): Keyframe[] => {
    const samples = Math.max(
      2,
      Math.round(ARC_SAMPLES * (wallEnd - wallStart)),
    );
    return Array.from({ length: samples + 1 }, (_, index) => {
      const offset = index / samples;
      const wallTime = wallStart + (wallEnd - wallStart) * offset;
      return {
        offset,
        transform: formatTransform(poseAt(ease(wallTime))),
      };
    });
  };

  return {
    outbound: sample(0, handoffOffset),
    inbound: sample(handoffOffset, 1),
    handoffOffset,
  };
}

/** A short ease-out used only when rendered geometry needs more clearance. */
function generateClearanceFrames(from: Pose, to: Pose): Keyframe[] {
  return Array.from({ length: 9 }, (_, index) => {
    const offset = index / 8;
    return {
      offset,
      transform: formatTransform(
        interpolatePose(from, to, calculateEaseOut(offset)),
      ),
    };
  });
}

/** Resolves when the animation finishes or is cancelled, never rejects. */
function waitUntilSettled(animation: Animation): Promise<void> {
  return animation.finished.then(
    () => undefined,
    () => undefined,
  );
}

function bindPhotoStack(root: HTMLElement): void {
  if (root.dataset.bound === "true") return;

  const stage = root.querySelector<HTMLElement>("[data-photo-stack-stage]");
  const live = root.querySelector<HTMLElement>("[data-photo-stack-live]");
  const position = root.querySelector<HTMLElement>(
    "[data-photo-stack-position]",
  );
  const cards = [
    ...root.querySelectorAll<HTMLElement>("[data-photo-stack-card]"),
  ];
  const remote = root.querySelector<HTMLElement>("[data-photo-stack-remote]");
  const prev = root.querySelector<HTMLButtonElement>("[data-photo-stack-prev]");
  const next = root.querySelector<HTMLButtonElement>("[data-photo-stack-next]");

  if (!stage || cards.length < 2) return;

  root.dataset.bound = "true";
  root.classList.add("is-ready");

  const count = cards.length;
  let front = 0;
  let busy = false;

  const getCardAlt = (card: HTMLElement): string =>
    card.querySelector("img")?.alt ?? "";

  const positionTemplate =
    root.dataset.positionTemplate ?? "{current} of {total}";

  const formatPosition = (current: number, total: number): string =>
    positionTemplate
      .replaceAll("{current}", String(current))
      .replaceAll("{total}", String(total));

  const announceCurrentPhoto = () => {
    const label = formatPosition(front + 1, count);
    const alt = getCardAlt(cards[front]);
    const message = alt ? `${label}. ${alt}` : label;
    if (position) position.textContent = label;
    if (live && live.textContent !== message) live.textContent = message;

    for (const [index, card] of cards.entries()) {
      if (index === front) card.removeAttribute("aria-hidden");
      else card.setAttribute("aria-hidden", "true");
    }
  };

  /**
   * Where each card currently sits or is headed. Curves start from here
   * rather than from a computed slot, so a photo released mid-drag carries
   * on from the hand instead of snapping back to the fan first.
   */
  const poses = new Map<HTMLElement, Pose>();

  const getCardPose = (card: HTMLElement, fallback: Pose): Pose =>
    poses.get(card) ?? fallback;

  /**
   * The one in-flight animation a card is allowed. The base style always
   * holds the destination, so a cancelled flight lands where it was going
   * and the very next write in the same frame carries on from there —
   * nothing is ever painted between the two.
   */
  const flights = new Map<HTMLElement, Animation>();

  const setCardPose = (card: HTMLElement, pose: Pose) => {
    flights.get(card)?.cancel();
    flights.delete(card);
    poses.set(card, pose);
    card.style.transform = formatTransform(pose);
  };

  const animateCardToPose = (
    card: HTMLElement,
    dest: Pose,
    frames: Keyframe[],
    seconds: number,
    delay = 0,
    paused = false,
    fill: FillMode = "backwards",
  ): Animation => {
    flights.get(card)?.cancel();
    poses.set(card, dest);
    card.style.transform = formatTransform(dest);
    const animation = card.animate(frames, {
      duration: seconds * 1000,
      delay: delay * 1000,
      easing: "linear",
      fill,
    });
    if (paused) animation.pause();
    flights.set(card, animation);
    void waitUntilSettled(animation).then(() => {
      /* A forwards-filled flight must remain tracked until the final layout
        cancels it. Deleting it here leaves an invisible animation effect
        alive and able to override every later inline transform and z-index
        written during a drag. Backwards-only effects stop applying when
        finished and can be forgotten immediately. */
      if (fill !== "both" && flights.get(card) === animation) {
        flights.delete(card);
      }
    });
    return animation;
  };

  const skews = new Map(cards.map((card) => [card, generateRandomSkew()]));

  /* Measured here and on resize, never in a hot path: reading layout while
    styles are being written forces the browser to stop and reflow between
    frames, and a drag writes styles on every one of them. */
  let stageWidth = stage.offsetWidth;
  let stageHeight = stage.offsetHeight;
  let viewportWidth = document.documentElement.clientWidth;

  const getCardRestPose = (
    card: HTMLElement,
    depth: number,
    dir: number,
  ): Pose =>
    calculateRestPose(
      depth,
      dir,
      skews.get(card) ?? { x: 0, y: 0, rotate: 0 },
      stageWidth,
      stageHeight,
    );

  /* Complete stack order is the sole authority for paint order: every card
    gets a unique layer in 1..count derived from `activeFront`, so two cards
    can never tie on z-index and fall back to DOM order. */
  const applyCardLayers = (activeFront = front) => {
    for (const [index, card] of cards.entries()) {
      const depth = getCardDepth(index, activeFront, count);
      card.style.zIndex = String(count - depth);
    }
  };

  const applyFanLayout = (
    progress = 0,
    instant = false,
    skip: HTMLElement | null = null,
  ): Animation[] => {
    const dir = getFanDirection(root);
    const animations: Animation[] = [];
    for (const [index, card] of cards.entries()) {
      const depth = getCardDepth(index, front, count);
      if (card === skip) continue;
      card.style.pointerEvents = depth === 0 ? "auto" : "none";
      card.style.cursor = depth === 0 ? "grab" : "";
      const visualDepth = Math.max(0, depth - progress);
      const dest = getCardRestPose(card, visualDepth, dir);
      if (instant) {
        setCardPose(card, dest);
      } else {
        const from = getCardPose(card, dest);
        const spring = generateSpringFrames(from, dest, stageWidth);
        animations.push(
          animateCardToPose(card, dest, spring.frames, spring.seconds),
        );
      }
    }
    applyCardLayers();
    return animations;
  };

  const playAfterNextPaint = (animations: Animation[]) => {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        for (const animation of animations) {
          if (animation.playState === "paused") animation.play();
        }
      });
    });
  };

  const calculateRequiredClearance = (
    traveler: HTMLElement,
    exit: number,
  ): number => {
    const travelerRect = traveler.getBoundingClientRect();
    if (travelerRect.width === 0) return 0;
    const pileRects = cards
      .filter((card) => card !== traveler)
      .map((card) => card.getBoundingClientRect())
      .filter((rect) => rect.width > 0);
    if (pileRects.length === 0) return 0;
    const pileLeft = Math.min(...pileRects.map((rect) => rect.left));
    const pileRight = Math.max(...pileRects.map((rect) => rect.right));

    return exit > 0
      ? Math.max(0, pileRight + LAYER_CLEARANCE_PX - travelerRect.left)
      : Math.max(0, travelerRect.right - pileLeft + LAYER_CLEARANCE_PX);
  };

  /**
   * Holds the departure layer until the browser's rendered rectangles are
   * horizontally disjoint. The nominal waypoint normally clears on its own;
   * this loop covers narrow screens, rounding, rotation, and a pile still
   * settling while the traveller moves. A stalled main thread is safe too:
   * the forwards-filled animation leaves the photo parked outside.
   */
  const moveTravelerUntilClear = async (
    traveler: HTMLElement,
    initialPose: Pose,
    exit: number,
  ): Promise<Pose> => {
    let pose = initialPose;
    for (let step = 0; step < MAX_CLEARANCE_STEPS; step++) {
      if (!traveler.isConnected) return pose;
      const adjustment = calculateRequiredClearance(traveler, exit);
      if (adjustment === 0) return pose;

      const destination = {
        ...pose,
        x: pose.x + exit * adjustment,
      };
      const extension = animateCardToPose(
        traveler,
        destination,
        generateClearanceFrames(pose, destination),
        Math.min(0.2, Math.max(0.08, adjustment / 1200)),
        0,
        true,
        "both",
      );
      playAfterNextPaint([extension]);
      await waitUntilSettled(extension);
      pose = destination;
    }
    return pose;
  };

  /* `exit` is the side the travelling photo swings out to. Buttons and keys
    send it away from the fan — out the open side, where there is nothing to
    cross — while a drag passes the hand's direction so the photo keeps going
    the way it was thrown. */
  const commitPhotoCycle = async (
    cycle: Cycle,
    exit = -getFanDirection(root),
    release = 0,
  ) => {
    if (busy || pointerId !== null) return;
    busy = true;

    const dir = getFanDirection(root);
    const previousFront = front;
    const nextFront = (front + (cycle === "next" ? 1 : count - 1)) % count;

    let traveler: HTMLElement;
    let travelerDest: Pose;

    switch (cycle) {
      case "next": {
        traveler = cards[front];
        travelerDest = getCardRestPose(traveler, count - 1, dir);
        break;
      }
      case "prev": {
        traveler = cards[(front + count - 1) % count];
        travelerDest = getCardRestPose(traveler, 0, dir);
        break;
      }
      default: {
        const _exhaustive: never = cycle;
        busy = false;
        return _exhaustive;
      }
    }

    const travelerFrom = getCardPose(
      traveler,
      getCardRestPose(
        traveler,
        getCardDepth(cards.indexOf(traveler), front, count),
        dir,
      ),
    );

    if (hasReducedMotionPreference()) {
      front = nextFront;
      applyFanLayout(0, true);
      announceCurrentPhoto();
      busy = false;
      return;
    }

    /* The turnaround: out to the side, sagging a little, leaning into its
      own direction of travel the way a card leans when you slide it off a
      pile. The same waypoint serves both directions — next passes through
      it on the way under, prev on the way back out from under. */
    const via: Pose = {
      x: exit * (Math.max(0, exit * travelerFrom.x) + stageWidth * OUT_RATIO),
      y: travelerFrom.y + stageHeight * SAG_RATIO,
      rotate: exit * LEAN_DEG,
      scale: (travelerFrom.scale + travelerDest.scale) / 2,
    };

    /* The trip the photo actually makes, at the speed it actually left. A
      drag that flung it wide has further to go but arrives with momentum
      already spent on the distance. Timing leans toward the mobile throw
      on a narrow window and the desktop throw on a wide one. */
    const desktop = calculateDesktopProgress(viewportWidth);
    const travel = calculateTravelTime(
      calculatePathLength(travelerFrom, via, travelerDest),
      release,
      release > 0
        ? interpolate(DRAG_GRAVITY_PX_S2, GRAVITY_PX_S2, desktop)
        : GRAVITY_PX_S2,
      release > 0
        ? interpolate(DRAG_MIN_TRAVEL_S, MIN_TRAVEL_S, desktop)
        : MIN_TRAVEL_S,
    );
    const promoteDelay = travel * PROMOTE_DELAY_RATIO;
    const arcEase = release > 0 ? calculateEaseOut : calculateEaseInOut;
    const arc = generateArcSegments(travelerFrom, via, travelerDest, arcEase);

    front = nextFront;
    announceCurrentPhoto();
    lockPageScroll();
    traveler.style.pointerEvents = cycle === "prev" ? "auto" : "none";
    traveler.style.cursor = cycle === "prev" ? "grab" : "";
    /* Keep the full departure stack order across the pile while the
      traveller clears it: top card stays strictly above on `next`, back
      card stays strictly below on `prev`. Switching the pile to `nextFront`
      early would let a departing back card tie the deepest stationary card
      at layer 1 and pop forward by DOM order. */
    applyCardLayers(previousFront);

    const outbound = animateCardToPose(
      traveler,
      via,
      arc.outbound,
      travel *
        arc.handoffOffset *
        (release > 0
          ? interpolate(DRAG_EXIT_DURATION_SCALE, 1, desktop)
          : 1),
      0,
      true,
      "both",
    );

    /* The pile does not dodge. Each photo turns to its new slot in place on
      a spring, a beat behind the traveller, and puts itself down with the
      slight overshoot of settling paper. */
    const started: Animation[] = [outbound];
    const pileJobs: Promise<void>[] = [];
    for (const [index, card] of cards.entries()) {
      if (card === traveler) continue;
      const destDepth = getCardDepth(index, nextFront, count);
      const destPose = getCardRestPose(card, destDepth, dir);
      card.style.pointerEvents = destDepth === 0 ? "auto" : "none";
      card.style.cursor = destDepth === 0 ? "grab" : "";
      const fromPose = getCardPose(card, destPose);
      const spring = generateSpringFrames(fromPose, destPose, stageWidth);
      const settle = animateCardToPose(
        card,
        destPose,
        spring.frames,
        spring.seconds,
        promoteDelay,
        true,
      );
      started.push(settle);
      pileJobs.push(waitUntilSettled(settle));
    }

    /* Everything is built paused and released only after the next frame has
      reached the screen. A new animation's clock is anchored to the frame it
      was created in, so when the commit stalls the pipeline — fresh pixels
      to rasterise, a busy main thread — a running flight silently loses its
      opening leg: the first painted frame is already past the turnaround,
      and the photo appears to teleport under the pile. Deferring the start
      spends the same stall standing still in the hand, and the whole arc
      plays on screen. */
    playAfterNextPaint(started);

    try {
      await waitUntilSettled(outbound);
      const clearPose = await moveTravelerUntilClear(traveler, via, exit);

      /* This is the only layer change in the trip. It switches the whole
        stack to `nextFront` atomically while the outbound animation holds
        the traveller outside and after a live rectangle measurement has
        returned zero intersection. */
      applyCardLayers(nextFront);

      const returnArc = generateArcSegments(
        travelerFrom,
        clearPose,
        travelerDest,
        arcEase,
      );
      const extraDistance = Math.abs(clearPose.x - via.x);
      const inbound = animateCardToPose(
        traveler,
        travelerDest,
        returnArc.inbound,
        travel * (1 - returnArc.handoffOffset) + extraDistance / 1200,
        0,
        true,
        "both",
      );
      playAfterNextPaint([inbound]);

      await Promise.all([waitUntilSettled(inbound), ...pileJobs]);
    } finally {
      applyFanLayout(0, true);
      unlockPageScroll();
      busy = false;
    }
  };

  applyFanLayout(0, true);
  announceCurrentPhoto();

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

  const measureLayout = () => {
    stageWidth = stage.offsetWidth;
    stageHeight = stage.offsetHeight;
    viewportWidth = document.documentElement.clientWidth;
  };

  const layoutObserver = new ResizeObserver(() => {
    measureLayout();
    if (!busy && pointerId === null) applyFanLayout(0, true);
  });
  layoutObserver.observe(stage);
  layoutObserver.observe(document.documentElement);

  /* Pointers report faster than the screen draws — 120Hz and beyond — and
    every extra report would spawn styles the browser never paints. The
    handler only records where the hand is; one frame callback moves the
    photos, once, at whatever rate the screen actually refreshes. */
  const applyDragFrame = () => {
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
    setCardPose(card, {
      x: skew.x + dx,
      y: skew.y + dy,
      rotate: skew.rotate + dx * TILT_PER_PX,
      scale: 1,
    });
    applyFanLayout(progress, true, card);
  };

  const handlePointerDown = (event: PointerEvent) => {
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
    lockPageScroll();
    /* Last, because capture can be refused for a pointer that ended between
      dispatch and here. The drag is still tracked without it; leaving the
      origin unrecorded would strand it against stale coordinates. */
    try {
      card.setPointerCapture(pointerId);
    } catch {
      /* Capture can be refused if the pointer ended between dispatch and here. */
    }
    event.preventDefault();
  };

  const handlePointerMove = (event: PointerEvent) => {
    if (pointerId !== event.pointerId || !dragCard) return;
    const dt = event.timeStamp - lastT;
    if (dt > 0) {
      vx = ((event.clientX - lastX) / dt) * 1000;
      vy = ((event.clientY - lastY) / dt) * 1000;
    }
    lastX = event.clientX;
    lastY = event.clientY;
    lastT = event.timeStamp;

    if (!dragFrame) dragFrame = requestAnimationFrame(applyDragFrame);
  };

  /** Puts the drag down without committing anything, and hands back the card. */
  const endDragTracking = (event: PointerEvent): HTMLElement | null => {
    if (pointerId !== event.pointerId || !dragCard) return null;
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
    return card;
  };

  /* A cancelled pointer is the system taking the finger for itself -- a
    long-press callout, an edge gesture, a lost capture. The finger may
    still be on the glass, so nothing is thrown: the photo just goes home.
    Committing here is what made a held photo pop to the bottom of the
    pile mid-drag. */
  const handlePointerCancel = (event: PointerEvent) => {
    if (!endDragTracking(event)) return;
    const animations = applyFanLayout();
    void Promise.all(animations.map(waitUntilSettled)).then(unlockPageScroll);
  };

  const handlePointerUp = (event: PointerEvent) => {
    if (!endDragTracking(event)) return;

    const dx = event.clientX - originX;
    const dy = event.clientY - originY;
    const thrown =
      Math.hypot(dx, dy) > stageWidth * COMMIT_RATIO ||
      Math.hypot(vx, vy) > 800;

    /* The commit takes its own lock before this one is let go, so the page
      never has a frame of freedom between the hand opening and the flight
      beginning. */
    if (thrown) {
      /* A throw is always the top photo going to the back, whichever way it
        went. Pulling one off the bottom mid-throw would fight the hand. It
        leaves on the side it was thrown to, falling back to the open side
        for a purely vertical throw. */
      void commitPhotoCycle(
        "next",
        Math.sign(dx) || -getFanDirection(root),
        Math.hypot(vx, vy),
      );
    } else {
      const animations = applyFanLayout();
      void Promise.all(animations.map(waitUntilSettled)).then(unlockPageScroll);
      return;
    }
    unlockPageScroll();
  };

  for (const card of cards) {
    card.addEventListener("pointerdown", handlePointerDown);
    card.addEventListener("pointermove", handlePointerMove);
    card.addEventListener("pointerup", handlePointerUp);
    card.addEventListener("pointercancel", handlePointerCancel);
    card.addEventListener("lostpointercapture", handlePointerCancel);
  }

  prev?.addEventListener("click", () => {
    void commitPhotoCycle("prev");
  });
  next?.addEventListener("click", () => {
    void commitPhotoCycle("next");
  });

  /* The remote is the only tab stop. Arrows press the matching button
    rather than moving focus onto it, the way a clicker works in the hand. */
  if (remote && prev && next) {
    type RemoteArrow = "ArrowLeft" | "ArrowRight";

    const isRemoteArrow = (key: string): key is RemoteArrow =>
      key === "ArrowLeft" || key === "ArrowRight";

    let pressedButton: HTMLButtonElement | null = null;

    const setRemoteButtonPressed = (button: HTMLButtonElement | null) => {
      pressedButton = button;
      for (const candidate of [prev, next]) {
        if (candidate === button) candidate.dataset.pressed = "";
        else delete candidate.dataset.pressed;
      }
    };

    const getRemoteButtonForArrow = (key: RemoteArrow): HTMLButtonElement => {
      const dir = getFanDirection(root);
      switch (key) {
        case "ArrowRight":
          return dir >= 0 ? next : prev;
        case "ArrowLeft":
          return dir >= 0 ? prev : next;
        default: {
          const _exhaustive: never = key;
          return _exhaustive;
        }
      }
    };

    const keepFocusOffButtons = (event: PointerEvent) => {
      /* Mouse: preventDefault stops the button from taking focus without
        cancelling the click, so a pointer press never paints a focus ring. */
      if (event.pointerType === "mouse") event.preventDefault();
    };

    prev.addEventListener("pointerdown", keepFocusOffButtons);
    next.addEventListener("pointerdown", keepFocusOffButtons);

    remote.addEventListener("keydown", (event) => {
      if (!isRemoteArrow(event.key)) return;
      event.preventDefault();
      const button = getRemoteButtonForArrow(event.key);
      if (!event.repeat) playButtonSound("uhk-soft", "press");
      setRemoteButtonPressed(button);
      button.click();
    });

    remote.addEventListener("keyup", (event) => {
      if (!isRemoteArrow(event.key)) return;
      if (pressedButton) playButtonSound("uhk-soft", "release");
      setRemoteButtonPressed(null);
    });

    remote.addEventListener("blur", () => {
      setRemoteButtonPressed(null);
    });
  }
}

export function bindPhotoStacks(): void {
  for (const root of document.querySelectorAll<HTMLElement>(
    "[data-photo-stack]",
  )) {
    bindPhotoStack(root);
  }
}
