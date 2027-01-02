import { animate, motionValue, type MotionValue } from "motion";
import { classic, TextMorph, type TorphPlugin } from "torph";
import { mask } from "torph/plugins/mask";
import { words } from "torph/plugins/words";
import { createMachine } from "./machine";
import { springs } from "./springs";
import { createTurnstile } from "./turnstile";

/* The shadow reaches past the sheet itself. */
const CLEARANCE_PX = 64;
const PAGE = { dim: 0.36, blur: 1 };
/* Pulled down, a letter closes once it lands `threshold` of the way out, counting
   `momentum` seconds more at the speed it was let go. Pulled up, it gives little. */
const DRAG = { threshold: 0.3, momentum: 0.2, resistance: 0.18 };
/* The postmark comes down, and there is time to see it. */
const STAMPED_MS = 860;
const THANKS_MS = 5000;
const ANSWER_TIMEOUT_MS = 20_000;

type Field = HTMLInputElement | HTMLTextAreaElement;
type Shape = "none" | "busy" | "done" | "problem";

const clamp = (value: number) => Math.min(Math.max(value, 0), 1);

/* "Enviar", "Enviando", "Enviada": words that open alike keep the letters they
   share. Any `fold` also keeps Torph off its path for single words, which
   forgets how the last change had split them and fades the whole word instead. */
const sameStem: TorphPlugin = {
  name: "same-stem",
  fold: (letter) => letter,
  affinity: (from, to) => (from.slice(0, 3) === to.slice(0, 3) ? 1 : null),
};

function bind(root: HTMLElement) {
  const find = <T extends HTMLElement>(selector: string) => {
    const element = root.querySelector<T>(selector);
    if (!element) throw new Error(`The letter is missing ${selector}`);
    return element;
  };
  const opener = find<HTMLButtonElement>("[data-opener]");
  const announcer = find("[data-announcer]");
  const dialog = find<HTMLDialogElement>("dialog");
  const scrim = find("[data-scrim]");
  const sheet = find("[data-sheet]");
  const title = find("h1");
  const form = find<HTMLFormElement>("[data-contact]");
  const status = find("[role=status][data-status]");
  const fields = [...form.querySelectorAll<Field>("[required]")];
  const message = find<HTMLTextAreaElement>("textarea");
  const turnstile = createTurnstile(find("[data-turnstile]"));

  /* A line that changes carries its letters over from one text to the next, unless
     given other plugins. The icon beside it, if any, goes from one shape to the
     next. */
  const [duration = "", ...ease] = root.style.getPropertyValue("--text").split(" ");
  const morphs: TextMorph[] = [];
  function speaker(element: HTMLElement, plugins = [sameStem, classic()]) {
    const morph = new TextMorph({
      element,
      locale: document.documentElement.lang,
      duration: parseFloat(duration),
      ease: ease.join(" "),
      plugins,
    });
    const icon = element.parentElement?.querySelector<SVGElement>("[data-icon]");
    const say = (text = "", shape: Shape = "none") => {
      morph.update(text);
      if (icon) icon.dataset.icon = shape;
    };
    say(element.textContent?.trim());
    morphs.push(morph);
    return say;
  }
  /* A problem is plain text, so it can take as many lines as it needs. */
  function warner(element: HTMLElement) {
    const icon = element.parentElement?.querySelector<SVGElement>("[data-icon]");
    return (problem = "") => {
      element.textContent = problem;
      if (icon) icon.dataset.icon = problem ? "problem" : "none";
    };
  }
  const openerLabel = find("[data-opener] [data-label]");
  const sendButton = find("[data-send]");
  const sendLabel = find("[data-send] [data-label]");
  const failure = find("[data-failure]");
  // Whole phrases with nothing in common: one rises out as the next follows it in,
  // word by word, and no letter has to find a place in the other.
  const sayOpener = speaker(openerLabel, [words(), mask({ clear: 0 })]);
  const saySend = speaker(sendLabel);
  const sayFailure = warner(failure);
  const sayProblem = new Map(
    fields.map((field) => [field, warner(find(`#${field.id}-error`))]),
  );

  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const canHover = matchMedia("(hover: hover) and (pointer: fine)");

  /* The sheet and the page behind it each move on a spring of their own, so the
     page starts to recede before the letter is in sight and clears after it has
     gone. `y` is 0 at rest and `travel` away from it out of sight; `shade` is 1 at
     rest. Any spring that replaces another starts where that one was, at its
     speed.

     A letter comes from below. Sent, it goes on upwards; put away, back down. */
  const y = motionValue(0);
  const shade = motionValue(0);
  let side: "above" | "below" = "below";
  let travel = 1;

  const away = () => (side === "above" ? -travel : travel);
  const isGone = () => y.get() === away();
  const shown = () => clamp(1 - Math.abs(y.get()) / travel);

  function renderPage() {
    scrim.style.opacity = String(clamp(shade.get()) * PAGE.dim);
    dialog.style.setProperty("--blur", `${clamp(shade.get()) * PAGE.blur}px`);
  }

  /* Browsers scroll the dialog to reach what has just taken the focus, and a sheet on
     its way would move by both. So nothing scrolls until it rests: how far down it had
     been read is `held` meanwhile, as part of where the sheet is drawn. */
  let held = 0;
  function hold(isMoving: boolean) {
    if (isMoving === "moving" in dialog.dataset) return;
    if (isMoving) {
      held = dialog.scrollTop;
      dialog.scrollTop = 0;
      dialog.dataset.moving = "";
    } else {
      delete dialog.dataset.moving;
      dialog.scrollTop = held;
      held = 0;
    }
  }

  function renderSheet() {
    hold(y.get() !== 0);
    const offset = reducedMotion.matches ? 0 : y.get();
    sheet.style.opacity = reducedMotion.matches ? String(shown()) : "1";
    sheet.style.transform = `translateY(${offset - held}px)`;
  }

  function measure() {
    const top = sheet.offsetTop - dialog.scrollTop - held;
    const distance = side === "above" ? top + sheet.offsetHeight : innerHeight - dialog.offsetTop - top;
    travel = distance + CLEARANCE_PX;
  }

  /* A touch keyboard covers the page instead of resizing it in most browsers, so
     the letter keeps to what is left in view. Zoomed in, that is no longer it. */
  const viewport = window.visualViewport;
  function fit() {
    if (!viewport || viewport.scale !== 1) return;
    dialog.style.setProperty("--screen", `${viewport.height}px`);
    dialog.style.setProperty("--screen-top", `${viewport.offsetTop}px`);
    if (dialog.open && y.get() === 0) document.activeElement?.scrollIntoView({ block: "nearest" });
  }

  function spring(
    value: MotionValue<number>,
    to: number,
    transition: typeof springs.enter,
    onComplete?: () => void,
  ) {
    const options = reducedMotion.matches
      ? { duration: 0.15, ease: "linear" as const }
      : { type: "spring" as const, ...transition };
    // The last pixels of a spring take as long as the rest of it, out of sight.
    const rest = to !== 0 ? { restDelta: 4, restSpeed: 60 } : {};
    animate(value, to, { ...options, ...rest, velocity: value.getVelocity(), onComplete });
  }

  function recede(to: number, onComplete?: () => void) {
    spring(shade, to, springs.page, onComplete);
  }

  function open(transition = springs.enter) {
    const wasVisible = "visible" in dialog.dataset;
    dialog.dataset.visible = "";
    if (!dialog.open) {
      letter.send("reopen");
      button.send("open");
      // A touch keyboard opening mid-slide would resize the page under the sheet.
      message.toggleAttribute("autofocus", canHover.matches);
      title.toggleAttribute("autofocus", !canHover.matches);
      form.inert = false;
      // In place before it takes the focus, or the browser scrolls to find it.
      if (!wasVisible) {
        held = 0;
        y.jump(0);
      }
      // Safari doesn't focus a button that is clicked, and the focus goes back on
      // close to wherever it was.
      opener.focus({ preventScroll: true });
      dialog.showModal();
      fit();
      // If it can't be reached now, sending tries again and says so.
      turnstile.start().catch(() => {});
    }
    if (!wasVisible) side = "below";
    measure();
    if (!wasVisible) y.jump(away());
    renderPage();
    renderSheet();
    spring(y, 0, transition);
    recede(1);
  }

  /* Every way out ends in the native close: Esc, the scrim, the button, a drag.
     The page answers again at once while the sheet is still leaving. */
  function leave() {
    side = letter.state === "sent" && y.get() <= 0 ? "above" : "below";
    measure();
    // No longer modal but still in sight, where nobody should tab into it.
    form.inert = true;
    // A letter on its way still has an answer to give, and the button waits for it.
    if (letter.state !== "sending" && letter.state !== "sent") button.send("close");
    const hide = () => {
      if (isGone() && shade.get() === 0) delete dialog.dataset.visible;
    };
    spring(y, away(), springs.exit, () => {
      letter.send("gone");
      hide();
    });
    recede(0, hide);
  }

  /* Not sent: the text is still there to send again. */
  const unsent = {
    on: { send: "sending" },
    enter() {
      if (!dialog.open) button.send("warn");
    },
  } as const;

  /* What has become of the letter. */
  const letter = createMachine(
    "idle",
    {
      idle: { on: { send: "sending" } },
      sending: { on: { delivered: "sent", rejected: "failed", refused: "full" }, enter: deliver },
      sent: {
        on: { gone: "idle", reopen: "idle" },
        enter() {
          const timer = setTimeout(() => dialog.close(), STAMPED_MS);
          // Closed while it was being sent, so there's no stamp to wait for.
          if (!dialog.open && isGone()) letter.send("gone");
          return () => {
            clearTimeout(timer);
            form.reset();
            if (!dialog.open) button.send("thank");
          };
        },
      },
      failed: unsent,
      full: unsent,
    },
    (state) => {
      const shapes = { idle: "none", sending: "busy", sent: "done", failed: "none", full: "none" } as const;
      const isBusy = state === "sending" || state === "sent";
      form.dataset.state = state;
      for (const field of fields) field.readOnly = isBusy;
      sendButton.setAttribute("aria-disabled", String(isBusy));
      sendButton.toggleAttribute("data-pressed", isBusy);
      saySend(sendLabel.dataset[state] ?? sendLabel.dataset.idle, shapes[state]);
      if (!isBusy) sayFailure(failure.dataset[state]);
      status.textContent = failure.dataset[state] ?? (state === "sending" ? (sendLabel.dataset.sending ?? "") : "");
    },
  );

  /* What the button on the page has to say about it. It is held down while `open`
     and `sent`. */
  const button = createMachine(
    "idle",
    {
      idle: { on: { open: "open" } },
      open: { on: { close: "idle", thank: "sent", warn: "failed" } },
      sent: {
        on: { open: "open", rest: "idle" },
        enter() {
          const timer = setTimeout(() => button.send("rest"), THANKS_MS);
          return () => clearTimeout(timer);
        },
      },
      failed: { on: { open: "open" } },
    },
    (state) => {
      const shapes = { idle: "none", open: "none", sent: "done", failed: "problem" } as const;
      opener.dataset.state = state;
      opener.toggleAttribute("data-pressed", state === "open" || state === "sent");
      const text = state === "open" ? openerLabel.dataset.idle : openerLabel.dataset[state];
      sayOpener(text, shapes[state]);
      announcer.textContent = shapes[state] === "none" ? "" : (text ?? "");
    },
  );

  function problemWith(field: Field) {
    if (!field.value.trim()) return field.dataset.missing ?? "";
    return field.validity.valid ? "" : (field.dataset.invalid ?? "");
  }

  function check(field: Field) {
    const problem = problemWith(field);
    sayProblem.get(field)?.(problem);
    field.setAttribute("aria-invalid", String(problem !== ""));
    return problem === "";
  }

  async function post() {
    const signal = AbortSignal.timeout(ANSWER_TIMEOUT_MS);
    const body = new FormData(form);
    body.set("token", await turnstile.token(signal));
    const headers = { accept: "application/json" };
    const { ok, status } = await fetch(form.action, { method: "POST", body, headers, signal });
    return ok ? "delivered" : status === 429 ? "refused" : "rejected";
  }

  function deliver() {
    void post()
      .catch(() => "rejected" as const)
      .then((answer) => {
        if (!root.isConnected) return;
        turnstile.renew();
        letter.send(answer);
      });
  }

  form.noValidate = true;
  form.addEventListener("submit", (event) => {
    if (event.submitter instanceof HTMLButtonElement && event.submitter.formMethod === "dialog") return;
    event.preventDefault();
    if (letter.state === "sending" || letter.state === "sent") return;
    const invalid = fields.filter((field) => !check(field));
    if (invalid[0]) invalid[0].focus();
    else letter.send("send");
  });
  for (const field of fields) {
    field.addEventListener("input", () => {
      if (field.getAttribute("aria-invalid") === "true") check(field);
    });
  }

  opener.addEventListener("click", (event) => {
    event.preventDefault();
    open();
  });
  dialog.addEventListener("close", () => {
    // The event is queued: the letter may be open again by the time it arrives.
    if (!dialog.open) leave();
  });

  /* Mouse drags from any bare paper. Touch drags from the top of the sheet only,
     so the rest still scrolls. */
  sheet.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 || !(event.target instanceof Element)) return;
    if (event.target.closest("textarea, input, button, label")) return;
    if (event.pointerType !== "mouse" && !event.target.closest("[data-grab]")) return;
    y.stop();
    side = "below";
    measure();
    const origin = event.clientY - y.get();
    const drag = new AbortController();
    sheet.setPointerCapture(event.pointerId);
    sheet.dataset.dragging = "";

    const onMove = ({ clientY }: PointerEvent) => {
      const offset = clientY - origin;
      y.set(offset < 0 ? offset * DRAG.resistance : offset);
      recede(shown());
    };
    const onEnd = () => {
      drag.abort();
      delete sheet.dataset.dragging;
      const landing = y.get() + y.getVelocity() * DRAG.momentum;
      if (landing < travel * DRAG.threshold) open(springs.settle);
      else if (dialog.open) dialog.close();
      else leave();
    };
    const { signal } = drag;
    sheet.addEventListener("pointermove", onMove, { signal });
    sheet.addEventListener("pointerup", onEnd, { signal });
    sheet.addEventListener("pointercancel", onEnd, { signal });
  });

  y.on("change", renderSheet);
  shade.on("change", renderPage);
  const unbind = new AbortController();
  viewport?.addEventListener("resize", fit, { signal: unbind.signal });
  viewport?.addEventListener("scroll", fit, { signal: unbind.signal });
  dialog.dataset.js = "";

  document.addEventListener(
    "astro:before-swap",
    () => {
      unbind.abort();
      letter.stop();
      button.stop();
      turnstile.stop();
      y.destroy();
      shade.destroy();
      for (const morph of morphs) morph.destroy();
    },
    { once: true },
  );
}

document.addEventListener("astro:page-load", () => {
  document.querySelectorAll<HTMLElement>("[data-letter]").forEach(bind);
});
