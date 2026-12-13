/**
 * Slides a single pill indicator (`[data-pill-thumb]`) behind the active
 * `[aria-pressed="true"]` button inside any `[data-segmented]` group.
 */
export function bindSegmentedPills() {
  document
    .querySelectorAll<HTMLElement>("[data-segmented]")
    .forEach((group) => {
      if (group.dataset.pillBound === "true") return;
      group.dataset.pillBound = "true";

      const thumb = group.querySelector<HTMLElement>("[data-pill-thumb]");
      if (!thumb) return;

      const sync = (animate: boolean) => {
        const active = group.querySelector<HTMLElement>('[aria-pressed="true"]');
        if (!active) return;

        if (!animate) {
          thumb.style.transition = "none";
        }
        thumb.style.width = `${active.offsetWidth}px`;
        thumb.style.height = `${active.offsetHeight}px`;
        thumb.style.transform = `translate3d(${active.offsetLeft}px, ${active.offsetTop}px, 0)`;
        thumb.style.opacity = "1";

        if (!animate) {
          void thumb.offsetWidth;
          thumb.style.transition = "";
        }
      };

      // React to aria-pressed changes triggered by each demo's own click handler
      const mo = new MutationObserver(() => sync(true));
      mo.observe(group, {
        subtree: true,
        attributes: true,
        attributeFilter: ["aria-pressed"],
      });

      const ro = new ResizeObserver(() => sync(false));
      ro.observe(group);

      // Position immediately without sliding in from x=0 on load
      requestAnimationFrame(() => sync(false));
      document.fonts?.ready.then(() => sync(false));
    });
}
