/* Cloudflare Turnstile tells people from robots, and shows a box to tick only when
   in doubt. Its script comes from Cloudflare once a letter is opened, not before. */
const SCRIPT = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
/* The key is public. In development it is Cloudflare's own that always passes. */
const SITE_KEY = import.meta.env.DEV ? "1x00000000000000000000AA" : "0x4AAAAAAHONc5EyNW68dKSS";

type Turnstile = {
  render(container: HTMLElement, options: Record<string, unknown>): string;
  reset(widget: string): void;
  remove(widget: string): void;
};

let script: Promise<Turnstile> | undefined;
function load() {
  script ??= new Promise<Turnstile>((resolve, reject) => {
    const element = document.createElement("script");
    element.src = SCRIPT;
    element.onload = () => resolve((window as unknown as { turnstile: Turnstile }).turnstile);
    element.onerror = () => {
      element.remove();
      script = undefined;
      reject(new Error("Turnstile didn't load"));
    };
    document.head.appendChild(element);
  });
  return script;
}

/** Gets the tokens that prove a letter comes from a person. Each is good for one try. */
export function createTurnstile(container: HTMLElement) {
  let token = Promise.withResolvers<string>();
  let widget: string | undefined;
  let api: Turnstile | undefined;
  let isStopped = false;

  /** Safe to call again: it picks up from wherever the last call got to. */
  async function start() {
    api = await load();
    if (widget || isStopped) return;
    widget = api.render(container, {
      sitekey: SITE_KEY,
      appearance: "interaction-only",
      // Flexible is never narrower than this.
      size: container.clientWidth < 300 ? "compact" : "flexible",
      theme: document.documentElement.dataset.scheme ?? "auto",
      language: document.documentElement.lang.toLowerCase(),
      "response-field": false,
      callback: (value: string) => token.resolve(value),
      "expired-callback": () => {
        token = Promise.withResolvers();
      },
      "before-interactive-callback": () => {
        container.dataset.asking = "";
      },
    });
  }

  return {
    start,
    /** Waits for the token as long as `signal` allows. */
    async token(signal: AbortSignal) {
      const timeout = new Promise<never>((_, reject) => {
        signal.addEventListener("abort", () => reject(signal.reason), { once: true });
      });
      return Promise.race([start().then(() => token.promise), timeout]);
    },
    /** Replaces a token that has been used. */
    renew() {
      token = Promise.withResolvers();
      if (widget) api?.reset(widget);
    },
    stop() {
      isStopped = true;
      if (widget) api?.remove(widget);
    },
  };
}
