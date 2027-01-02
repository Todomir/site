import type { TransitionBeforePreparationEvent } from "astro:transitions/client";

type Page = { html: string; links: string[] };

/**
 * Pages kept in memory, so a click never waits for the network. The HTTP cache
 * can't do this: HTML is served with `max-age=0`, so the browser asks for a
 * prefetched page again on the click.
 */
const pages = new Map<string, Promise<Page | null>>();
const warmedAssets = new Set<string>();
const parser = new DOMParser();

/** Long enough for a slow network, short enough to recover from a dead one. */
const FETCH_TIMEOUT_MS = 20_000;

/** One click away, and one more for whoever clicks again right after. */
const WARM_DEPTH = 2;

function parse(html: string): Document {
  return parser.parseFromString(html, "text/html");
}

function pageLinks(doc: Document): string[] {
  const links = new Set<string>();
  for (const { origin, pathname } of doc.querySelectorAll<HTMLAnchorElement>(
    "a[href]",
  )) {
    // Pages end in a slash. Feeds and files don't.
    if (origin === location.origin && pathname.endsWith("/")) {
      links.add(pathname);
    }
  }
  return [...links];
}

/** Puts what the page needs on arrival in the HTTP cache, where it can stay. */
function warmAssets(doc: Document): void {
  for (const element of doc.querySelectorAll<HTMLElement>(
    'link[rel="stylesheet"], script[src^="/_astro/"], img[loading="eager"]',
  )) {
    const url = element.getAttribute("href") ?? element.getAttribute("src");
    if (!url || warmedAssets.has(url)) continue;
    warmedAssets.add(url);

    if (element instanceof HTMLImageElement) {
      // An image picks the same candidate here as it will on the page.
      const image = new Image();
      image.fetchPriority = "low";
      image.sizes = element.sizes;
      image.srcset = element.srcset;
      image.src = url;
    } else {
      fetch(url, { priority: "low" }).catch(() => warmedAssets.delete(url));
    }
  }
}

async function fetchPage(
  pathname: string,
  priority: RequestPriority,
): Promise<Page | null> {
  try {
    const response = await fetch(pathname, {
      priority,
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    const isPage =
      response.ok &&
      !response.redirected &&
      response.headers.get("content-type")?.startsWith("text/html");
    if (!isPage) return null;

    const html = await response.text();
    const doc = parse(html);
    // Redirect stubs carry no router. The browser has to follow those.
    if (!doc.querySelector('[name="astro-view-transitions-enabled"]')) {
      return null;
    }
    warmAssets(doc);
    return { html, links: pageLinks(doc) };
  } catch {
    return null;
  }
}

function getPage(
  pathname: string,
  priority: RequestPriority,
): Promise<Page | null> {
  let page = pages.get(pathname);
  if (!page) {
    page = fetchPage(pathname, priority).then((result) => {
      // Leave failures out, so the next page load tries again.
      if (!result) pages.delete(pathname);
      return result;
    });
    pages.set(pathname, page);
  }
  return page;
}

async function warmPages(
  links: string[],
  depth = WARM_DEPTH,
): Promise<void> {
  const priority = depth === WARM_DEPTH ? "high" : "low";
  const linked = await Promise.all(
    links.map((pathname) => getPage(pathname, priority)),
  );
  if (depth === 1) return;
  await warmPages(
    linked.flatMap((page) => page?.links ?? []),
    depth - 1,
  );
}

/** Without its stylesheets, the new page would be captured unstyled. */
async function preloadStyles(doc: Document): Promise<void> {
  const loads = [
    ...doc.querySelectorAll<HTMLLinkElement>('head link[rel="stylesheet"]'),
  ].map((stylesheet) => {
    const href = stylesheet.getAttribute("href") ?? "";
    if (
      document.querySelector(
        `link[rel="stylesheet"][href="${CSS.escape(href)}"]`,
      )
    ) {
      return;
    }
    return new Promise((resolve) => {
      const preload = document.createElement("link");
      preload.rel = "preload";
      preload.as = "style";
      preload.href = href;
      preload.onload = preload.onerror = resolve;
      document.head.append(preload);
    });
  });
  await Promise.all(loads);
}

/** Stands in for Astro's loader, which fetches the page on every click. */
async function loadStoredPage(
  event: TransitionBeforePreparationEvent,
  loadFromNetwork: () => Promise<void>,
): Promise<void> {
  const page = await getPage(event.to.pathname, "high");
  if (!page) return loadFromNetwork();

  event.newDocument = parse(page.html);
  await preloadStyles(event.newDocument);
  // A newer click took over. Stop here, or its listeners would hear this one.
  if (event.signal.aborted) event.preventDefault();
}

export function initPageStore(): void {
  // In development a page has to show the last edit.
  if (import.meta.env.DEV) return;

  document.addEventListener("astro:before-preparation", (event) => {
    const navigation = event as TransitionBeforePreparationEvent;
    if (navigation.formData) return;
    const loadFromNetwork = navigation.loader;
    navigation.loader = () => loadStoredPage(navigation, loadFromNetwork);
  });

  const connection = (
    navigator as Navigator & { connection?: { saveData?: boolean } | null }
  ).connection;
  if (connection?.saveData) return;

  const warm = () => void warmPages(pageLinks(document));
  warm();
  document.addEventListener("astro:page-load", warm);
}
