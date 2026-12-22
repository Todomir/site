import type {
  TransitionBeforePreparationEvent,
  TransitionBeforeSwapEvent,
} from "astro:transitions/client";
import { pageRoutes, parseLocation, type ParsedLocation } from "@/i18n/locales";

/**
 * Past this wait, a slide no longer reads as the answer to the click. Shared
 * parts still travel: they show where things went, however late.
 */
const SLIDE_BUDGET_MS = 100;

const reducedMotionQuery = matchMedia("(prefers-reduced-motion: reduce)");

function sectionIndex(location: ParsedLocation): number {
  if (location.kind === "unknown") return -1;
  return pageRoutes.indexOf(location.kind === "post" ? "blog" : location.route);
}

function isBlogIndex(location: ParsedLocation): boolean {
  return location.kind === "page" && location.route === "blog";
}

function postSelector(slug: string): string {
  return `[data-vt-slug="${CSS.escape(decodeURIComponent(slug))}"]`;
}

function markShared(source: Element, target: Element) {
  source.setAttribute("data-vt-active", "");
  target.setAttribute("data-vt-active", "");
}

/**
 * Names the parts two sections have in common, so each one travels to its
 * place on the next page instead of leaving and coming back. Says whether
 * any of them is content, rather than only the rule under the intro.
 */
function linkSections({
  newDocument,
  navigationType,
}: TransitionBeforePreparationEvent): boolean {
  if (reducedMotionQuery.matches) return false;
  // Returning to the middle of a page, its shared parts are above the fold.
  if (
    navigationType === "traverse" &&
    history.state?.scrollY > innerHeight / 2
  ) {
    return false;
  }

  let hasSharedContent = false;
  for (const source of document.querySelectorAll<HTMLElement>(
    "[data-vt-shared]",
  )) {
    const part = source.dataset.vtShared;
    const target = newDocument.querySelector(`[data-vt-shared="${part}"]`);
    const { top } = source.getBoundingClientRect();
    if (!target || top < 0 || top >= innerHeight) continue;

    markShared(source, target);
    if (part !== "rule") hasSharedContent = true;
  }
  return hasSharedContent;
}

/** The card on the blog index and the header of its post. */
function linkPost(newDocument: Document, slug: string): boolean {
  if (reducedMotionQuery.matches) return false;

  const source = document.querySelector(postSelector(slug));
  const target = newDocument.querySelector(postSelector(slug));
  if (!source || !target) return false;

  const { top, bottom } = source.getBoundingClientRect();
  if (bottom <= 0 || top >= innerHeight) return false;

  markShared(source, target);
  return true;
}

function prepareTransition(
  event: TransitionBeforePreparationEvent,
  isLate: boolean,
) {
  const { newDocument, signal, navigationType } = event;
  const fromLocation = parseLocation(event.from.pathname);
  const toLocation = parseLocation(event.to.pathname);
  const newRoot = newDocument.documentElement;
  const fromSectionIndex = sectionIndex(fromLocation);
  const toSectionIndex = sectionIndex(toLocation);
  const isSameLocale = fromLocation.locale === toLocation.locale;

  function slide(navDir: "forward" | "backward") {
    if (isLate) newRoot.dataset.navLate = "";
    else newRoot.dataset.navDir = navDir;
  }

  if (
    fromSectionIndex !== toSectionIndex &&
    fromSectionIndex >= 0 &&
    toSectionIndex >= 0
  ) {
    if (isSameLocale && linkSections(event)) {
      newRoot.dataset.sharedTransition = "";
      return;
    }
    slide(toSectionIndex > fromSectionIndex ? "forward" : "backward");
    return;
  }

  if (!isSameLocale) {
    newRoot.dataset.localeChange = "";
    return;
  }

  // One post linking to another.
  if (fromLocation.kind === "post" && toLocation.kind === "post") {
    slide(event.direction === "back" ? "backward" : "forward");
    return;
  }

  const isOpeningPost = isBlogIndex(fromLocation);
  const postLocation = isOpeningPost ? toLocation : fromLocation;
  const isBetweenBlogAndPost =
    postLocation.kind === "post" && (isOpeningPost || isBlogIndex(toLocation));
  if (!isBetweenBlogAndPost || event.to.hash) {
    if (isLate) newRoot.dataset.navLate = "";
    return;
  }

  // Keep the return position on this visit to the post. Astro already restores
  // both scroll offsets when traversing existing history entries.
  const listScrollY = isOpeningPost ? window.scrollY : history.state?.blogListY;
  const hasListPosition =
    navigationType === "traverse" || typeof listScrollY === "number";
  if (navigationType !== "traverse" && hasListPosition) {
    document.addEventListener(
      "astro:after-swap",
      () => {
        if (isOpeningPost) {
          history.replaceState({ ...history.state, blogListY: listScrollY }, "");
        } else {
          window.scrollTo({ top: listScrollY, behavior: "instant" });
        }
      },
      { once: true, signal },
    );
  }

  if (hasListPosition && linkPost(newDocument, postLocation.slug)) {
    newRoot.dataset.sharedTransition = "";
    return;
  }

  // Nothing can travel, so the page itself says which way this went.
  slide(isOpeningPost ? "forward" : "backward");
}

/** The swap drops focus on the body. Put it where the navigation leads. */
function moveFocus(
  { from, to, direction, sourceElement }: TransitionBeforePreparationEvent,
  shouldShowRing: boolean,
) {
  // Hash targets own their focus, and the settings sheet restores its own.
  if (to.hash || document.activeElement !== document.body) return;
  // Engines disagree on whether scripted focus shows a ring. Carry over what
  // the visitor had: a ring for the keyboard, none for the pointer.
  const focusOptions = { preventScroll: true, focusVisible: shouldShowRing };

  const dockLink = sourceElement?.closest(".nav-dock a");
  if (dockLink) {
    const linkSelector = dockLink.matches("[data-locale-switch-link]")
      ? "[data-locale-switch-link]"
      : "nav a";
    const href = CSS.escape(dockLink.getAttribute("href") ?? "");
    document
      .querySelector<HTMLElement>(`.nav-dock ${linkSelector}[href="${href}"]`)
      ?.focus(focusOptions);
    return;
  }

  // Coming back out, pick up at the link that led in.
  const isReturning =
    direction === "back" || isBlogIndex(parseLocation(to.pathname));
  const followedLink =
    isReturning &&
    document.querySelector<HTMLElement>(
      `main a[href="${CSS.escape(from.pathname)}"]:not(.nav-dock a)`,
    );
  if (followedLink) {
    followedLink.focus(focusOptions);
    return;
  }

  const heading = document.querySelector("h1");
  heading?.setAttribute("tabindex", "-1");
  heading?.focus(focusOptions);
}

export function initPageTransitions(): void {
  document.addEventListener("astro:before-preparation", (event) => {
    const navigation = event as TransitionBeforePreparationEvent;
    const { signal } = navigation;
    const startedAt = performance.now();
    const hadFocusRing = !!document.activeElement?.matches(":focus-visible");

    // Both documents are available here, before the browser captures the old one.
    document.addEventListener(
      "astro:after-preparation",
      () =>
        prepareTransition(
          navigation,
          performance.now() - startedAt > SLIDE_BUDGET_MS,
        ),
      { once: true, signal },
    );
    document.addEventListener(
      "astro:after-swap",
      () => moveFocus(navigation, hadFocusRing),
      { once: true, signal },
    );

    function clearTransition() {
      delete document.documentElement.dataset.navDir;
      delete document.documentElement.dataset.navLate;
      delete document.documentElement.dataset.localeChange;
      delete document.documentElement.dataset.sharedTransition;
      for (const part of document.querySelectorAll("[data-vt-active]")) {
        part.removeAttribute("data-vt-active");
      }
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
