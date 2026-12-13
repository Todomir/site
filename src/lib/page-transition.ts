import type {
  TransitionBeforePreparationEvent,
  TransitionBeforeSwapEvent,
} from "astro:transitions/client";

type NavDir = "forward" | "backward" | "none";

const SECTION_PATTERNS: ReadonlyArray<{
  index: number;
  test: (p: string) => boolean;
}> = [
  { index: 3, test: (p) => /^\/(pt-BR\/)?blog(\/|$)/.test(p) },
  { index: 2, test: (p) => /^\/(pt-BR\/)?(projects|projetos)(\/|$)/.test(p) },
  { index: 1, test: (p) => /^\/(pt-BR\/)?(about|sobre)(\/|$)/.test(p) },
  { index: 0, test: (p) => /^\/(pt-BR)?\/?$/.test(p) },
];

function sectionIndex(pathname: string): number {
  const normalized = pathname.replace(/\/+$/, "") || "/";
  for (const { index, test } of SECTION_PATTERNS) {
    if (test(normalized)) return index;
  }
  return -1;
}

let bound = false;
let activeDir: NavDir = "none";

function applyDir(root: HTMLElement, dir: NavDir): void {
  if (dir === "none") {
    delete root.dataset.navDir;
  } else {
    root.dataset.navDir = dir;
  }
}

export function initPageTransitions(): void {
  if (typeof document === "undefined" || bound) return;
  bound = true;

  document.addEventListener("astro:before-preparation", (event) => {
    const { from, to } = event as TransitionBeforePreparationEvent;
    const fromIdx = sectionIndex(from.pathname);
    const toIdx = sectionIndex(to.pathname);

    if (fromIdx === -1 || toIdx === -1 || fromIdx === toIdx) {
      activeDir = "none";
    } else {
      activeDir = toIdx > fromIdx ? "forward" : "backward";
    }
    applyDir(document.documentElement, activeDir);
  });

  document.addEventListener("astro:before-swap", (event) => {
    const { newDocument, viewTransition } = event as TransitionBeforeSwapEvent;
    applyDir(newDocument.documentElement, activeDir);

    const dirForThisTransition = activeDir;
    void viewTransition?.finished.finally(() => {
      if (activeDir === dirForThisTransition) {
        activeDir = "none";
        applyDir(document.documentElement, "none");
      }
    });
  });
}
