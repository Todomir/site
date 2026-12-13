/* Multi-sampled mechanical button sounds from Josh W. Comeau's `button-sounds`
   (MIT), self-hosted as MP3 sprites under `/public/sounds/`. Each sprite places
   sample pair `i` (1-indexed) on a 1-second grid: `press` at `i` s for 190 ms,
   `release` at `i + 0.2` s for 790 ms. */

type SoundConfig = {
  readonly src: string;
  readonly samples: number;
  readonly volume: number;
  readonly rate?: number;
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
} as const satisfies Record<string, SoundConfig>;

export type ButtonSoundName = keyof typeof SOUNDS;
export type ButtonSoundPhase = "press" | "release";

const PITCH_VARIATION = 0.1;
const MAX_PLAYBACK_DELAY_MS = 150;
const PRESS_DURATION_S = 0.19;
const RELEASE_OFFSET_S = 0.2;
const RELEASE_DURATION_S = 0.79;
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
    playButtonSound("kvm-switch", "release");
  } else if (audioContext) {
    void audioContext.close().catch(() => {});
    audioContext = null;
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
    pending = fetch(src)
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

function playSlice(
  ctx: AudioContext,
  buffer: AudioBuffer,
  name: ButtonSoundName,
  phase: ButtonSoundPhase,
): void {
  const sample = pickSampleIndex(name, phase);
  const offset = phase === "press" ? sample : sample + RELEASE_OFFSET_S;
  const maxDuration = Math.max(0, buffer.duration - offset);
  const duration = Math.min(
    phase === "press" ? PRESS_DURATION_S : RELEASE_DURATION_S,
    maxDuration,
  );
  if (duration <= 0) return;

  const sound: SoundConfig = SOUNDS[name];
  const baseRate = sound.rate ?? 1;
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.playbackRate.value =
    baseRate * (1 - PITCH_VARIATION + Math.random() * PITCH_VARIATION * 2);

  const gain = ctx.createGain();
  gain.gain.value = sound.volume;

  source.connect(gain);
  gain.connect(ctx.destination);
  source.start(0, offset, duration);
}

export function playButtonSound(
  name: ButtonSoundName,
  phase: ButtonSoundPhase,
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
      playSlice(ctx, buffer, name, phase);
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

function handlePointerDown(event: PointerEvent): void {
  if (event.pointerType === "mouse" && event.button !== 0) return;
  const match = resolveSoundTarget(event.target);
  if (!match || isCheckedRadio(match.element)) return;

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

function handleKeyDown(event: KeyboardEvent): void {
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
  document.addEventListener("pointerdown", handlePointerDown);
  document.addEventListener("keydown", handleKeyDown);
}
