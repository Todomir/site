/* Multi-sampled mechanical button sounds from Josh W. Comeau's `button-sounds`
   (MIT), self-hosted as MP3 sprites under `/public/sounds/`. Each sprite places
   sample pair `i` (1-indexed) on a 1-second grid: `press` at `i` s for 190 ms,
   `release` at `i + 0.2` s for 790 ms. */

type SoundConfig = {
  readonly src: string;
  readonly samples: number;
  readonly volume: number;
  readonly rate?: number;
  readonly pitchVariation?: number;
};

/* Volumes are loudness-matched from each sprite's measured peak/40ms-RMS levels
   so all interactions stay subtle and balanced (`kvm-switch` is recorded ~11 dB
   quieter than the others; `popper-empty` is both louder and pitched up). */
const SOUNDS = {
  "hi75-space": { src: "/sounds/hi75-space.mp3", samples: 6, volume: 0.3 },
  "uhk-soft": { src: "/sounds/uhk-soft.mp3", samples: 6, volume: 0.22 },
  "kvm-switch": { src: "/sounds/kvm-switch.mp3", samples: 5, volume: 0.55 },
  "raddy-low": { src: "/sounds/raddy-low.mp3", samples: 5, volume: 0.17 },
  "raddy-high": { src: "/sounds/raddy-high.mp3", samples: 6, volume: 0.18 },
  "popper-empty": {
    src: "/sounds/popper-empty.mp3",
    samples: 5,
    volume: 0.18,
    rate: 1.25,
  },
  "popper-segment": {
    src: "/sounds/popper-empty.mp3",
    samples: 5,
    volume: 0.16,
    rate: 1.38,
  },
  "tonal-on": {
    src: "/sounds/tonal-on.mp3",
    samples: 4,
    volume: 0.12,
    pitchVariation: 0.02,
  },
  "tonal-off": {
    src: "/sounds/tonal-off.mp3",
    samples: 4,
    volume: 0.14,
    pitchVariation: 0.02,
  },
} as const satisfies Record<string, SoundConfig>;

export type ButtonSoundName = keyof typeof SOUNDS;
export type ButtonSoundPhase = "press" | "release";

const PITCH_VARIATION = 0.1;
const MAX_PLAYBACK_DELAY_MS = 150;
const PRESS_DURATION_S = 0.19;
const RELEASE_OFFSET_S = 0.2;
const RELEASE_DURATION_S = 0.79;
const RELEASE_DELAY_S = 0.09;
const SOUND_ATTR = "data-button-sound";
const MUTE_KEY = "sounds-muted";

let audioContext: AudioContext | null = null;
const rawBytesCache = new Map<string, Promise<ArrayBuffer | null>>();
const bufferCache = new Map<string, Promise<AudioBuffer | null>>();
const lastSampleIndex = new Map<string, number>();
let bound = false;

export let soundsMuted = false;
try {
  soundsMuted = localStorage.getItem(MUTE_KEY) === "true";
} catch {}

export function toggleSounds(): void {
  soundsMuted = !soundsMuted;
  try {
    localStorage.setItem(MUTE_KEY, String(soundsMuted));
  } catch {}

  if (!soundsMuted) {
    preloadPageSounds();
    playToggleCue("tonal-on", false);
  } else {
    playToggleCue("tonal-off", true);
  }
}

function isButtonSoundName(value: string | null): value is ButtonSoundName {
  return value !== null && Object.hasOwn(SOUNDS, value);
}

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!audioContext) {
    const AudioContextCtor =
      window.AudioContext ??
      (window as Window & { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioContextCtor) return null;
    audioContext = new AudioContextCtor();
  }
  return audioContext;
}

/* Fetch raw bytes ahead of time without creating an AudioContext, so preloading
   on page load never trips browser autoplay warnings. */
function fetchBytes(name: ButtonSoundName): Promise<ArrayBuffer | null> {
  const { src } = SOUNDS[name];
  let pending = rawBytesCache.get(src);
  if (!pending) {
    // Pages come first when the network is slow.
    pending = fetch(src, { priority: "low" })
      .then((res) => (res.ok ? res.arrayBuffer() : null))
      .catch(() => null)
      .then((bytes) => {
        if (!bytes) rawBytesCache.delete(src);
        return bytes;
      });
    rawBytesCache.set(src, pending);
  }
  return pending;
}

function decodeSound(
  name: ButtonSoundName,
  ctx: AudioContext,
): Promise<AudioBuffer | null> {
  const { src } = SOUNDS[name];
  let pending = bufferCache.get(src);
  if (!pending) {
    pending = fetchBytes(name)
      .then((bytes) => (bytes ? ctx.decodeAudioData(bytes.slice(0)) : null))
      .catch(() => null)
      .then((buffer) => {
        if (!buffer) bufferCache.delete(src);
        return buffer;
      });
    bufferCache.set(src, pending);
  }
  return pending;
}

function pickSampleIndex(name: ButtonSoundName, phase: ButtonSoundPhase): number {
  const count = SOUNDS[name].samples;
  if (count <= 1) return 1;

  const key = `${name}:${phase}`;
  const previous = lastSampleIndex.get(key);
  let next: number;
  if (previous === undefined) {
    next = Math.floor(Math.random() * count) + 1;
  } else {
    next = Math.floor(Math.random() * (count - 1)) + 1;
    if (next >= previous) next += 1;
  }
  lastSampleIndex.set(key, next);
  return next;
}

function computePlaybackRate(sound: SoundConfig): number {
  const baseRate = sound.rate ?? 1;
  const variation = sound.pitchVariation ?? PITCH_VARIATION;
  return baseRate * (1 - variation + Math.random() * variation * 2);
}

function playSlice(
  ctx: AudioContext,
  buffer: AudioBuffer,
  name: ButtonSoundName,
  phase: ButtonSoundPhase,
  options?: { sample?: number; rate?: number; delayS?: number },
): AudioBufferSourceNode | null {
  const sample = options?.sample ?? pickSampleIndex(name, phase);
  const offset = phase === "press" ? sample : sample + RELEASE_OFFSET_S;
  const maxDuration = Math.max(0, buffer.duration - offset);
  const duration = Math.min(
    phase === "press" ? PRESS_DURATION_S : RELEASE_DURATION_S,
    maxDuration,
  );
  if (duration <= 0) return null;

  const sound: SoundConfig = SOUNDS[name];
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.playbackRate.value = options?.rate ?? computePlaybackRate(sound);

  const gain = ctx.createGain();
  gain.gain.value = sound.volume;

  source.connect(gain);
  gain.connect(ctx.destination);
  const startAt = options?.delayS ? ctx.currentTime + options.delayS : 0;
  source.start(startAt, offset, duration);
  return source;
}

/* Plays the full press + release interval on a shared sample & pitch so tonal
   toggle cues keep their rising/falling musical interval intact. */
function playToggleCue(
  name: ButtonSoundName,
  closeAfter: boolean,
): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  if (ctx.state === "suspended") {
    void ctx.resume().catch(() => {});
  }

  const closeIfMuted = () => {
    if (soundsMuted && ctx === audioContext) {
      void ctx.close().catch(() => {});
      audioContext = null;
    }
  };

  void decodeSound(name, ctx).then((buffer) => {
    if (!buffer || ctx !== audioContext || soundsMuted !== closeAfter) {
      if (closeAfter) closeIfMuted();
      return;
    }

    const sample = pickSampleIndex(name, "press");
    const rate = computePlaybackRate(SOUNDS[name]);
    playSlice(ctx, buffer, name, "press", { sample, rate });
    const release = playSlice(ctx, buffer, name, "release", {
      sample,
      rate,
      delayS: RELEASE_DELAY_S,
    });

    if (closeAfter) {
      if (release) {
        release.onended = closeIfMuted;
      } else {
        closeIfMuted();
      }
    }
  });
}

export function playButtonSound(
  name: ButtonSoundName,
  phase: ButtonSoundPhase,
  delayS = 0,
): void {
  if (soundsMuted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  if (ctx.state === "suspended") {
    void ctx.resume().catch(() => {});
  }

  const triggeredAt = performance.now();
  void decodeSound(name, ctx).then((buffer) => {
    if (
      buffer &&
      ctx === audioContext &&
      performance.now() - triggeredAt <= MAX_PLAYBACK_DELAY_MS
    ) {
      playSlice(ctx, buffer, name, phase, { delayS });
    }
  });
}

function preloadPageSounds(): void {
  if (soundsMuted) return;
  for (const el of document.querySelectorAll<HTMLElement>(`[${SOUND_ATTR}]`)) {
    const name = el.getAttribute(SOUND_ATTR);
    if (isButtonSoundName(name)) {
      void fetchBytes(name);
    }
  }
  if (document.querySelector("[data-sound-toggle]")) {
    void fetchBytes("tonal-on");
    void fetchBytes("tonal-off");
  }
}

function isControlDisabled(element: HTMLElement): boolean {
  if (element.matches(":disabled")) return true;
  if (element instanceof HTMLLabelElement && element.control?.matches(":disabled")) {
    return true;
  }
  return false;
}

function resolveSoundTarget(target: EventTarget | null): {
  element: HTMLElement;
  name: ButtonSoundName;
} | null {
  if (!(target instanceof Element)) return null;
  const element = target.closest<HTMLElement>(`[${SOUND_ATTR}]`);
  if (!element || isControlDisabled(element)) return null;
  const name = element.getAttribute(SOUND_ATTR);
  if (!isButtonSoundName(name)) return null;
  return { element, name };
}

function isCheckedRadio(element: HTMLElement): boolean {
  const control =
    element instanceof HTMLLabelElement ? element.control : element;
  return (
    control instanceof HTMLInputElement &&
    control.type === "radio" &&
    control.checked
  );
}

/* Opening the audio device can hold the page for over 100 ms. On the press itself
   that would swallow the button's way down, so it happens on the approach. */
function prepareSound(event: Event): void {
  if (soundsMuted || audioContext) return;
  const match = resolveSoundTarget(event.target);
  if (!match) return;
  setTimeout(() => {
    const ctx = soundsMuted ? null : getAudioContext();
    if (ctx) void decodeSound(match.name, ctx);
  });
}

/* A finger landing on a button may be starting a scroll, and only the click
   tells a tap apart. Until then the touched button waits here. */
let touched: ReturnType<typeof resolveSoundTarget> = null;

function handlePointerDown(event: PointerEvent): void {
  touched = null;
  if (event.pointerType === "mouse" && event.button !== 0) return;
  const match = resolveSoundTarget(event.target);
  if (!match || isCheckedRadio(match.element)) return;

  if (event.pointerType !== "mouse") {
    touched = match;
    return;
  }

  const { name } = match;
  const { pointerId } = event;
  playButtonSound(name, "press");

  /* Nest release on window so moving off the button before lifting still plays
     the release, while stray pointerups from text selection are ignored. */
  const cleanup = () => {
    window.removeEventListener("pointerup", onUp);
    window.removeEventListener("pointercancel", onCancel);
  };
  const onUp = (upEvent: PointerEvent) => {
    if (upEvent.pointerId !== pointerId) return;
    cleanup();
    playButtonSound(name, "release");
  };
  const onCancel = (cancelEvent: PointerEvent) => {
    if (cancelEvent.pointerId !== pointerId) return;
    cleanup();
  };

  window.addEventListener("pointerup", onUp);
  window.addEventListener("pointercancel", onCancel);
}

function handleClick(event: MouseEvent): void {
  if (!touched) return;
  const { element, name } = touched;
  touched = null;
  if (!(event.target instanceof Node) || !element.contains(event.target)) return;
  playButtonSound(name, "press");
  playButtonSound(name, "release", RELEASE_DELAY_S);
}

function handleKeyDown(event: KeyboardEvent): void {
  touched = null;
  if (event.repeat) return;
  const match = resolveSoundTarget(event.target);
  if (!match) return;

  const { element, name } = match;
  const activeEl = event.target instanceof HTMLElement ? event.target : element;
  const isButton =
    activeEl.tagName === "BUTTON" || activeEl.getAttribute("role") === "button";
  const isSwitchOrCheckbox =
    activeEl.getAttribute("role") === "switch" ||
    (activeEl instanceof HTMLInputElement && activeEl.type === "checkbox");
  const isRadio =
    activeEl instanceof HTMLInputElement && activeEl.type === "radio";
  const isArrowKey =
    event.key === "ArrowLeft" ||
    event.key === "ArrowRight" ||
    event.key === "ArrowUp" ||
    event.key === "ArrowDown";
  const isTriggerKey =
    (event.key === "Enter" && !isSwitchOrCheckbox && !isRadio) ||
    (event.key === " " &&
      (isButton || isSwitchOrCheckbox || (isRadio && !activeEl.checked))) ||
    (isRadio && isArrowKey);
  if (!isTriggerKey) return;

  const { key } = event;
  playButtonSound(name, "press");

  const cleanup = () => {
    window.removeEventListener("keyup", onKeyUp);
    window.removeEventListener("blur", cleanup);
  };
  const onKeyUp = (upEvent: KeyboardEvent) => {
    if (upEvent.key !== key) return;
    cleanup();
    playButtonSound(name, "release");
  };

  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("blur", cleanup);
}

/* Delegates `[data-button-sound]` interactions at the document level so one
   binding outlives Astro view transitions. Safe to call repeatedly. */
export function bindButtonSounds(): void {
  if (typeof document === "undefined") return;
  preloadPageSounds();
  if (bound) return;
  bound = true;

  document.addEventListener("astro:page-load", preloadPageSounds);
  document.addEventListener("pointerover", prepareSound);
  document.addEventListener("focusin", prepareSound);
  document.addEventListener("pointerdown", handlePointerDown);
  // Captured, so the sound starts before the button's own work.
  document.addEventListener("click", handleClick, true);
  document.addEventListener("keydown", handleKeyDown);
}
