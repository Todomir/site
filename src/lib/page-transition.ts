import type {
  TransitionBeforePreparationEvent,
  TransitionBeforeSwapEvent,
} from "astro:transitions/client";
import { pageRoutes, parseLocation, type ParsedLocation } from "@/i18n/locales";

function sectionIndex(location: ParsedLocation): number {
  if (location.kind === "unknown") return -1;
  return pageRoutes.indexOf(location.kind === "post" ? "blog" : location.route);
}

function isBlogIndex(location: ParsedLocation): boolean {
  return location.kind === "page" && location.route === "blog";
}

function prepareTransition(event: TransitionBeforePreparationEvent) {
  const { newDocument, signal, navigationType } = event;
  const from = parseLocation(event.from.pathname);
  const to = parseLocation(event.to.pathname);
  const root = newDocument.documentElement;
  const start = sectionIndex(from);
  const end = sectionIndex(to);

  if (start !== end && start >= 0 && end >= 0) {
    root.dataset.navDir = end > start ? "forward" : "backward";
    return;
  }

  if (from.locale !== to.locale) {
    root.dataset.localeChange = "";
    return;
  }

  if (event.to.hash) return;
  const opening = isBlogIndex(from);
  if (!opening && !isBlogIndex(to)) return;
  const post = opening ? to : from;
  if (post.kind !== "post") return;

  // Keep the return position on this visit to the post. Astro already restores
  // both scroll offsets when traversing existing history entries.
  if (navigationType !== "traverse") {
    const listY = opening ? window.scrollY : history.state?.blogListY;
    if (typeof listY !== "number") return;
    document.addEventListener(
      "astro:after-swap",
      () => {
        if (opening) {
          history.replaceState({ ...history.state, blogListY: listY }, "");
        } else {
          window.scrollTo({ top: listY, behavior: "instant" });
        }
      },
      { once: true, signal },
    );
  }

  const slug = CSS.escape(decodeURIComponent(post.slug));
  const selector = `[data-vt-slug="${slug}"]`;
  const source = document.querySelector(selector);
  const target = newDocument.querySelector(selector);
  if (!source || !target) return;

  const { top, bottom } = source.getBoundingClientRect();
  if (bottom <= 0 || top >= innerHeight) return;

  root.dataset.blogTransition = "";
  source.setAttribute("data-vt-active", "");
  target.setAttribute("data-vt-active", "");
}

export function initPageTransitions(): void {
  document.addEventListener("astro:before-preparation", (event) => {
    const navigation = event as TransitionBeforePreparationEvent;
    const { signal } = navigation;

    // Both documents are available here, before the browser captures the old one.
    document.addEventListener(
      "astro:after-preparation",
      () => prepareTransition(navigation),
      { once: true, signal },
    );

    function clearTransition() {
      delete document.documentElement.dataset.navDir;
      delete document.documentElement.dataset.localeChange;
      delete document.documentElement.dataset.blogTransition;
      document
        .querySelector("[data-vt-active]")
        ?.removeAttribute("data-vt-active");
    }

    signal.addEventListener("abort", clearTransition, { once: true });
    document.addEventListener(
      "astro:before-swap",
      (event) => {
        const { viewTransition } = event as TransitionBeforeSwapEvent;
        void viewTransition.finished.finally(() => {
          if (!signal.aborted) clearTransition();
        });
      },
      { once: true, signal },
    );
  });
}
