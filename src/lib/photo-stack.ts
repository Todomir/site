import { spring } from "motion";
import { playButtonSound } from "@/lib/button-sounds";

const FAN_ROTATE_DEG = 4.9;
const FAN_SCALE = 0.026;
const PEEK_PX = 7.5;
const TILT_PER_PX = 0.062;
const COMMIT_RATIO = 0.26;
const OUT_RATIO = 1.05;
const LAYER_CLEARANCE_PX = 9;
const MAX_CLEARANCE_STEPS = 4;
const SAG_RATIO = -0.08;
const LEAN_DEG = 10;
const TRAVEL_MS = 800;
const PROMOTE_DELAY_RATIO = 0.35;
const STIFFNESS = 120;
const DAMPING_RATIO = 0.81;
const SAMPLE_MS = 1000 / 120;
const MIN_DRAG_PX = 10;
const VELOCITY_WINDOW_MS = 100;
const DECELERATION = 0.99;
const COAST_SECONDS = DECELERATION / (1 - DECELERATION) / 1000;

type Point = { x: number; y: number };
type Pose = Point & { rotate: number; scale: number };
type Card = {
  element: HTMLElement;
  skew: Pose;
  pose: Pose;
  animation?: Animation;
};

const STILL = { x: 0, y: 0 };
const FAN_SPRING = {
  stiffness: STIFFNESS,
  damping: 2 * DAMPING_RATIO * Math.sqrt(STIFFNESS),
};
const SNAP_FREQUENCY = (2 * Math.PI) / 0.4;
const SNAP_SPRING = {
  stiffness: SNAP_FREQUENCY ** 2,
  damping: 2 * 0.9 * SNAP_FREQUENCY,
};

function createCard(element: HTMLElement): Card {
  const jitter = (amount: number) => (Math.random() * 2 - 1) * amount;
  const skew = { x: jitter(3), y: jitter(2.5), rotate: jitter(1.6), scale: 1 };
  return { element, skew, pose: skew };
}

function transform({ x, y, scale, rotate }: Pose) {
  return `translate3d(${x}px, ${y}px, 0) scale(${scale}) rotate(${rotate}deg)`;
}

function place(card: Card, pose: Pose) {
  card.pose = pose;
  card.element.style.transform = transform(pose);
}

// The inline style holds the destination. Catch the visible pose before cancelling.
function stop(card: Card) {
  if (!card.animation) return;
  const { a, b, e, f } = new DOMMatrixReadOnly(
    getComputedStyle(card.element).transform,
  );
  card.animation.cancel();
  card.animation = undefined;
  place(card, {
    x: e,
    y: f,
    scale: Math.hypot(a, b),
    rotate: (Math.atan2(b, a) * 180) / Math.PI,
  });
}

// Sample Motion's independent axes into one compositor animation per card.
function move(
  card: Card,
  to: Pose,
  { velocity = STILL, physics = SNAP_SPRING, delay = 0, until = Infinity } = {},
) {
  // Convert rotation and scale to approximate pixel travel at the corner.
  const radius = 300;
  const axis = (key: keyof Pose, speed = 0, pixelsPerUnit = 1) =>
    spring({
      // Lift slightly ahead of the horizontal sweep to round the path.
      ...(key === "y" ? SNAP_SPRING : physics),
      keyframes: [card.pose[key], to[key]],
      velocity: speed,
      restDelta: 0.5 / pixelsPerUnit,
      restSpeed: 15 / pixelsPerUnit,
    });
  const x = axis("x", velocity.x);
  const y = axis("y", velocity.y);
  const rotate = axis(
    "rotate",
    velocity.x * TILT_PER_PX,
    (radius * Math.PI) / 180,
  );
  const scale = axis("scale", 0, radius);
  const frames: string[] = [];
  let time = 0;
  let pose: Pose;
  do {
    time = frames.length * SAMPLE_MS;
    const tx = x.next(time);
    const ty = y.next(time);
    const angle = rotate.next(time);
    const size = scale.next(time);
    pose = { x: tx.value, y: ty.value, rotate: angle.value, scale: size.value };
    frames.push(transform(pose));
    if (tx.done && ty.done && angle.done && size.done) break;
  } while (time < until);

  place(card, pose);
  if (!time) return Promise.resolve(STILL);
  const animation = card.element.animate(
    { transform: frames },
    {
      duration: time,
      delay,
      fill: "backwards",
    },
  );
  card.animation = animation;
  return animation.finished.then(
    () => {
      if (card.animation === animation) card.animation = undefined;
      return { x: x.velocity?.(time) ?? 0, y: y.velocity?.(time) ?? 0 };
    },
    () => null,
  );
}

// Two stacks can be moving at once. The last one to settle restores scrolling.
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

function bindPhotoStack(root: HTMLElement) {
  if (root.dataset.bound) return;
  const stage = root.querySelector<HTMLElement>("[data-photo-stack-stage]");
  const cards = Array.from(
    root.querySelectorAll<HTMLElement>("[data-photo-stack-card]"),
    createCard,
  );
  const count = cards.length;
  if (!stage || count < 2) return;

  root.dataset.bound = "true";
  root.classList.add("is-ready");
  const live = root.querySelector<HTMLElement>("[data-photo-stack-live]");
  const position = root.querySelector<HTMLElement>(
    "[data-photo-stack-position]",
  );
  const template = root.dataset.positionTemplate ?? "{current} of {total}";
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const direction = () => (getComputedStyle(root).direction === "rtl" ? -1 : 1);
  const wrap = (index: number) => (index + count) % count;

  let width = stage.offsetWidth;
  let height = stage.offsetHeight;
  let dir = direction();
  let front = 0;
  let departing = 0;
  let queued = false;
  let locked = false;

  function setLocked(value: boolean) {
    if (locked === value) return;
    locked = value;
    if (locked) lockPageScroll();
    else unlockPageScroll();
  }

  // Rotate around the bottom edge while keeping a center origin for the throw.
  function rest(card: Card, depth: number): Pose {
    const rotate = depth * FAN_ROTATE_DEG * dir;
    const radians = (rotate * Math.PI) / 180;
    const scale = 1 - depth * FAN_SCALE;
    return {
      x:
        card.skew.x +
        depth * PEEK_PX * dir +
        (height / 2) * scale * Math.sin(radians),
      y: card.skew.y + (height / 2) * (1 - scale * Math.cos(radians)),
      rotate: card.skew.rotate + rotate,
      scale,
    };
  }

  function announce(index: number) {
    const label = template
      .replaceAll("{current}", String(index + 1))
      .replaceAll("{total}", String(count));
    const alt = cards[index].element.querySelector("img")?.alt;
    if (position) position.textContent = label;
    if (live) live.textContent = alt ? `${label}. ${alt}` : label;
    cards.forEach(({ element }, i) => {
      if (i === index) element.removeAttribute("aria-hidden");
      else element.setAttribute("aria-hidden", "true");
    });
  }

  function layer() {
    cards.forEach(({ element }, i) => {
      element.style.zIndex = String(count - wrap(i - front));
      element.style.pointerEvents = i === front ? "auto" : "none";
      element.style.cursor = i === front ? "grab" : "";
    });
  }

  function layout() {
    cards.forEach((card, i) => place(card, rest(card, wrap(i - front))));
    layer();
  }

  function interrupt() {
    cards.forEach(stop);
    departing = 0;
    queued = false;
  }

  function finish() {
    layout();
    setLocked(false);
  }

  async function settle(velocity = STILL) {
    if (reduced.matches) return finish();
    const finished = await Promise.all(
      cards.map((card, i) =>
        move(card, rest(card, wrap(i - front)), {
          velocity: i === front ? velocity : STILL,
        }),
      ),
    );
    if (finished.every(Boolean)) finish();
  }

  // Project the rotated bounds onto the exit axis so the turn clears the whole fan.
  function edge(pose: Pose, side: number) {
    const angle = (pose.rotate * Math.PI) / 180;
    return (
      side * pose.x +
      (pose.scale *
        (width * Math.abs(Math.cos(angle)) +
          height * Math.abs(Math.sin(angle)))) /
        2
    );
  }

  function remainingClearance(traveler: Card, side: number) {
    const rect = traveler.element.getBoundingClientRect();
    if (!rect.width) return 0;
    const near = side > 0 ? rect.left : -rect.right;
    let gap = 0;
    for (const card of cards) {
      if (card === traveler) continue;
      const bounds = card.element.getBoundingClientRect();
      const far = side > 0 ? bounds.right : -bounds.left;
      gap = Math.max(gap, far + LAYER_CLEARANCE_PX - near);
    }
    return Math.ceil(gap);
  }

  async function cycle(step: 1 | -1, side = -direction(), velocity?: Point) {
    if (drag) return;
    if (departing === step) {
      queued = true;
      return;
    }
    const reverse = departing !== 0;
    interrupt();
    dir = direction();
    if (reverse) {
      announce(front);
      return settle();
    }

    const next = wrap(front + step);
    announce(next);
    if (reduced.matches) {
      front = next;
      return finish();
    }

    departing = step;
    setLocked(true);
    const travelerIndex = step > 0 ? front : next;
    const traveler = cards[travelerIndex];
    const targets = cards.map((card, i) => rest(card, wrap(i - next)));
    const destination = targets[travelerIndex];
    const turn = {
      x: 0,
      y: traveler.pose.y + height * SAG_RATIO,
      rotate: side * LEAN_DEG,
      scale: (traveler.pose.scale + destination.scale) / 2,
    };
    const pile: Promise<Point | null>[] = [];
    let farEdge = 0;
    cards.forEach((card, i) => {
      if (card === traveler) return;
      farEdge = Math.max(
        farEdge,
        edge(card.pose, side),
        edge(targets[i], side),
      );
      pile.push(
        move(card, targets[i], {
          physics: FAN_SPRING,
          delay: velocity ? 0 : TRAVEL_MS * PROMOTE_DELAY_RATIO,
        }),
      );
    });
    turn.x =
      side *
      Math.max(
        width * OUT_RATIO,
        side * traveler.pose.x,
        farEdge + edge(turn, side) + LAYER_CLEARANCE_PX,
      );

    let momentum = await move(traveler, turn, {
      velocity,
      physics: FAN_SPRING,
      until: TRAVEL_MS / 2,
    });
    // Verify actual painted bounds before swapping layers, including after resize.
    for (let attempt = 0; momentum && root.isConnected; attempt++) {
      const gap = remainingClearance(traveler, side);
      if (!gap) break;
      if (attempt === MAX_CLEARANCE_STEPS) {
        interrupt();
        announce(front);
        return settle();
      }
      const x = traveler.pose.x + side * gap;
      momentum = await move(
        traveler,
        { ...traveler.pose, x },
        { velocity: momentum },
      );
    }
    if (!momentum) return;

    front = next;
    departing = 0;
    layer();
    pile.push(move(traveler, destination, { velocity: momentum }));
    const finished = await Promise.all(pile);
    if (!finished.every(Boolean)) return;
    if (queued) void cycle(step);
    else finish();
  }

  type Drag = {
    start: PointerEvent;
    samples: PointerEvent[];
    origins: Pose[];
    frame: number;
  };
  let drag: Drag | null = null;

  function begin(event: PointerEvent) {
    if (drag || !event.isPrimary || event.button !== 0 || event.ctrlKey) return;
    const { element } = cards[front];
    if (event.currentTarget !== element) return;
    try {
      element.setPointerCapture(event.pointerId);
    } catch {
      return;
    }
    event.preventDefault();
    if (departing) announce(front);
    interrupt();
    dir = direction();
    setLocked(true);
    element.style.cursor = "grabbing";
    drag = {
      start: event,
      samples: [event],
      origins: cards.map((card) => card.pose),
      frame: 0,
    };
  }

  function drawDrag() {
    if (!drag) return;
    drag.frame = 0;
    const pointer = drag.samples[drag.samples.length - 1];
    const dx = pointer.clientX - drag.start.clientX;
    const dy = pointer.clientY - drag.start.clientY;
    const progress = Math.min(1, Math.hypot(dx, dy) / (width * COMMIT_RATIO));
    const origins = drag.origins;
    cards.forEach((card, i) => {
      const from = origins[i];
      if (i === front) {
        place(card, {
          x: from.x + dx,
          y: from.y + dy,
          rotate: from.rotate + dx * TILT_PER_PX,
          scale: from.scale,
        });
      } else {
        const to = rest(card, wrap(i - front) - 1);
        place(card, {
          x: from.x + (to.x - from.x) * progress,
          y: from.y + (to.y - from.y) * progress,
          rotate: from.rotate + (to.rotate - from.rotate) * progress,
          scale: from.scale + (to.scale - from.scale) * progress,
        });
      }
    });
  }

  function track(event: PointerEvent) {
    if (!drag || drag.start.pointerId !== event.pointerId) return;
    const { samples } = drag;
    samples.push(event);
    while (event.timeStamp - samples[0].timeStamp > VELOCITY_WINDOW_MS)
      samples.shift();
    if (!drag.frame) drag.frame = requestAnimationFrame(drawDrag);
  }

  function end(event?: PointerEvent) {
    if (!drag || (event && event.pointerId !== drag.start.pointerId)) return;
    const released = event?.type === "pointerup";
    if (released) track(event);
    cancelAnimationFrame(drag.frame);
    drawDrag();
    const { start, samples } = drag;
    drag = null;
    const { element } = cards[front];
    element.style.cursor = "grab";
    if (element.hasPointerCapture(start.pointerId))
      element.releasePointerCapture(start.pointerId);
    if (!released) return void settle();

    const first = samples[0];
    const seconds = Math.max(16, event.timeStamp - first.timeStamp) / 1000;
    const velocity = {
      x: (event.clientX - first.clientX) / seconds,
      y: (event.clientY - first.clientY) / seconds,
    };
    const dx = event.clientX - start.clientX;
    const dy = event.clientY - start.clientY;
    const x = dx + velocity.x * COAST_SECONDS;
    const y = dy + velocity.y * COAST_SECONDS;
    if (
      Math.hypot(dx, dy) >= MIN_DRAG_PX &&
      Math.hypot(x, y) >= width * COMMIT_RATIO
    ) {
      void cycle(1, Math.sign(x) || -dir, velocity);
    } else {
      void settle(velocity);
    }
  }

  for (const { element } of cards) {
    element.addEventListener("pointerdown", begin);
    element.addEventListener("pointermove", track);
    element.addEventListener("pointerup", end);
    element.addEventListener("pointercancel", end);
    element.addEventListener("lostpointercapture", (event) => {
      if (event.target === element) end(event);
    });
  }

  const observer = new ResizeObserver(() => {
    width = stage.offsetWidth;
    height = stage.offsetHeight;
    dir = direction();
    if (!locked) layout();
  });
  observer.observe(stage);
  layout();
  announce(front);

  const cancelDrag = () => end();
  window.addEventListener("blur", cancelDrag);
  document.addEventListener(
    "astro:before-swap",
    () => {
      window.removeEventListener("blur", cancelDrag);
      observer.disconnect();
      if (drag) cancelAnimationFrame(drag.frame);
      drag = null;
      interrupt();
      setLocked(false);
    },
    { once: true },
  );

  const remote = root.querySelector<HTMLElement>("[data-photo-stack-remote]");
  const prev = root.querySelector<HTMLButtonElement>("[data-photo-stack-prev]");
  const next = root.querySelector<HTMLButtonElement>("[data-photo-stack-next]");
  if (!remote || !prev || !next) return;

  prev.addEventListener("click", () => void cycle(-1));
  next.addEventListener("click", () => void cycle(1));
  for (const button of [prev, next]) {
    button.addEventListener("pointerdown", (event) => {
      if (event.pointerType === "mouse") event.preventDefault();
    });
  }

  // Keep the remote as the single tab stop, including for RTL navigation.
  const releaseButton = () => {
    delete prev.dataset.pressed;
    delete next.dataset.pressed;
  };

  remote.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    const forwardKey = direction() > 0 ? "ArrowRight" : "ArrowLeft";
    const button = event.key === forwardKey ? next : prev;
    if (!event.repeat) playButtonSound("uhk-soft", "press");
    releaseButton();
    button.dataset.pressed = "";
    button.click();
  });
  remote.addEventListener("keyup", (event) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    if (
      prev.hasAttribute("data-pressed") ||
      next.hasAttribute("data-pressed")
    ) {
      playButtonSound("uhk-soft", "release");
    }
    releaseButton();
  });
  remote.addEventListener("blur", releaseButton);
}

export function bindPhotoStacks() {
  document
    .querySelectorAll<HTMLElement>("[data-photo-stack]")
    .forEach(bindPhotoStack);
}
