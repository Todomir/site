# Navbar settings

Place the settings controls beside the [primary navigation](../src/components/nav.astro), outside the `<nav>` landmark. On desktop (`@container dock (width >= 25rem)`), render the switches and language links inline in the dock. On compact viewports (`@container dock (width < 25rem)`), collapse them into one Settings button that opens a modal bottom sheet.

## Mobile bottom sheet

Use a native [modal `<dialog>`](https://html.spec.whatwg.org/multipage/interactive-elements.html#the-dialog-element) opened with `showModal()` so the background is natively inert and Tab/Shift+Tab stays inside the dialog.

- Point `aria-labelledby` at the Settings heading (`<h2>`). Focus the visible Close button (`autofocus`) on entry.
- Support Escape dismissal, Close button dismissal, and outside backdrop dismissal (`closedby="any"` with a pointerdown+pointerup fallback when `closedBy` is unsupported). Return focus to the Settings trigger on close.
- Make swipe-to-dismiss optional on the drag header (`touch-action: none`). Commit only on release past the threshold (WCAG 2.5.2 Pointer Cancellation) and clean up drag state on `pointerup`, `pointercancel`, and `lostpointercapture`.
- When switching language from inside the sheet, restore the open sheet on the incoming page and scroll-focus the newly active language link.
- When crossing the responsive container breakpoint, transfer focus to the visible equivalent (from inline controls to Settings when narrowing; from Close to the first inline switch when widening).

## Shared controls and fallback

- Keep [Sound effects](../src/components/sound-toggle.astro) and [Dark theme](../src/components/scheme-toggle.astro) as [button switches](https://www.w3.org/WAI/ARIA/apg/patterns/switch/) with stable accessible names, synchronized `aria-checked`, and single-node tooltip labels. Suppress tooltips and their `aria-describedby` relationship while the controls are inside the modal sheet.
- Keep the [language links](../src/components/locale-switch.astro) in a named `role="group"` as real `<a href>` destinations with `lang`, `hreflang`, full accessible names (`EN — English`, `PT — Português`), and `aria-current="page"` only when the link matches the current pathname.
- Gate scripted controls with `@media (scripting: none)` / `@media (scripting: enabled)` so there is zero layout flash when JS is enabled, while no-JS environments hide the scripted buttons and keep the language links usable.
- Sync theme, sound state, `aria-checked`, and tooltip labels synchronously before first paint and during `astro:before-swap` in [base.astro](../src/layout/base.astro).
