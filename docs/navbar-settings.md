# Navbar settings

Put one [Settings button](https://www.w3.org/WAI/ARIA/apg/patterns/button/) beside the [primary navigation](../src/components/nav.astro). Give it a localized accessible name and let Enter or Space open the panel. Choose the container by whether people can still use the page.

## Desktop popover

Use `<button type="button" popovertarget="settings">` with `<div id="settings" popover="auto">`. The browser [exposes expanded state](https://www.w3.org/TR/html-aam-1.0/#att-popovertarget) and handles [outside clicks](https://html.spec.whatwg.org/multipage/popover.html#the-popover-attribute) and [close requests such as Escape](https://html.spec.whatwg.org/multipage/interaction.html#close-requests).

Omit [autofocus](https://html.spec.whatwg.org/multipage/popover.html#popover-focusing-steps). When opened by keyboard, focus stays on Settings. [Tab](https://html.spec.whatwg.org/multipage/interaction.html#focus-navigation-scope-owner) enters the controls and continues into the page. Check that the panel [doesn't cover the next focused control](https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html). Escape from inside should [restore the previously focused button](https://html.spec.whatwg.org/multipage/popover.html#hide-popover-algorithm). Avoid unconditional `focus()` on close, which can steal focus from an outside click.

Skip `role="menu"` and `aria-haspopup="menu"`. An [ARIA menu button](https://www.w3.org/WAI/ARIA/apg/patterns/menu-button/) opens onto the first item. A [menu](https://www.w3.org/WAI/ARIA/apg/patterns/menubar/) uses menu item roles and arrow keys between items. Tab exits the whole menu. Here people should be able to Tab between switches and links.

## Mobile bottom sheet

If the sheet blocks the page, open a [native dialog](https://html.spec.whatwg.org/multipage/interactive-elements.html#the-dialog-element) with `showModal()` to make the [background inert](https://html.spec.whatwg.org/multipage/interaction.html#modal-dialogs-and-inert-subtrees). If the page stays interactive, keep the popover and change its placement.

For a [modal dialog](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/), point `aria-labelledby` at the Settings heading. Focus a visible Close button on entry. Check that Tab and Shift+Tab cycle inside, Escape closes, and dismissal returns focus to Settings. After language navigation, let the destination take focus.

Make swipe optional. Close must work with a tap or click as well as the [keyboard](https://www.w3.org/WAI/WCAG22/Understanding/keyboard.html). That gives people an alternative to both a [directional swipe](https://www.w3.org/WAI/WCAG22/Understanding/pointer-gestures.html) and [dragging the sheet](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html). [Commit on release](https://www.w3.org/WAI/WCAG22/Understanding/pointer-cancellation.html) so dragging back before lifting cancels dismissal.

## Shared controls and fallback

- Keep [Sound effects](../src/components/sound-toggle.astro) and [Dark mode](../src/components/scheme-toggle.astro) as [button switches](https://www.w3.org/WAI/ARIA/apg/patterns/switch/). Keep labels stable, update `aria-checked` to match the actual setting, and leave the panel open. Space toggles a switch. Enter is optional for the switch pattern and works with a native button.
- Keep the [language links](../src/components/locale-switch.astro) as [anchors with real destinations](https://html.spec.whatwg.org/multipage/text-level-semantics.html#the-a-element). [Enter follows the link](https://www.w3.org/WAI/ARIA/apg/patterns/link/). Use [`lang`](https://html.spec.whatwg.org/multipage/dom.html#attr-lang) for the label, `hreflang` for the destination and [`aria-current="page"`](https://www.w3.org/TR/wai-aria-1.2/#aria-current) only for the current page.
- Render the links in a [native disclosure](https://html.spec.whatwg.org/multipage/interactive-elements.html#the-details-element) with a Settings summary so they work without JavaScript. Upgrade that single set of controls when the chosen API is available. Reveal each scripted switch only after initialization. On [Astro swaps](https://docs.astro.build/en/guides/view-transitions/#astroafter-swap), initialize the incoming panel and resync both settings, as the [theme script](../src/layout/base.astro) already does for dark mode.
