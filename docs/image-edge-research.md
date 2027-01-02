# A lock-screen edge for the thumbnails

**What shipped: `soft-light` in both schemes**, after rendering the candidates on the real thumbnails. Light mode has an even black line at 0.25. Dark mode has a white rim at 0.55 in the two lit corners and 0.22 between them. The floor is black 0.03 or white 0.07. The first version was about twice as strong and was toned down to be more subtle. It differs from the recommendation below in two ways:

- **Dark:** `plus-lighter` turned the rim on the pastel covers nearly white. `soft-light` stayed calm there. At its first strength it looked about as bright on the near-black screenshots.
- **Light:** there are no lit corners. A white rim, tried with `plus-lighter`, disappeared into the pale page. White corners with `overlay` were not rendered.

The rest of this file is the research as written before those renders.

**Recommendation: a directional 1px ring, with a different blend mode per scheme.** In light mode use `overlay`, running from black in the unlit parts to white at two opposite corners. In dark mode use `plus-lighter` with white only, faint along the sides and bright at the same corners. Keep the plain floor line under both. All of it is Baseline.

| | Floor (`::before`, normal) | Unlit edge (`::after`) | Lit corners (`::after`) | Mode of `::after` |
| --- | --- | --- | --- | --- |
| Light | black 0.06 | black 0.4 | white 0.5 | `overlay` |
| Dark | white 0.08 | white 0.04 | white 0.25 | `plus-lighter`, else `screen` |

Apple documents the ingredients (moving highlights, a darkened edge), but no blend mode, opacity or corner for the lock-screen edge. The alphas and corners here are *inference*, chosen from the maths below and not yet judged on screen.

If only a uniform line is wanted, `overlay` is a sound choice for light and a poor one for near-black images in dark.

Sources were read on 2027-01-02. Statements marked *inference* are not stated by a source.

## What the lock-screen edge is

**Documented**

- The [Lock Screen and notifications use Liquid Glass, and the clock is made of it](https://www.apple.com/newsroom/2025/06/apple-introduces-a-delightful-and-elegant-new-software-design/).
- The edge is a lighting effect. Light sources produce [highlights that respond to geometry](https://developer.apple.com/videos/play/wwdc2025/219/). Locking and unlocking moves the lights around the material, "defining its silhouette", and in some cases they follow device motion.
- iOS 27 added [a darkened edge along with brighter specular highlights](https://developer.apple.com/videos/play/wwdc2026/112/) for depth and separation. *Inference:* a white rim alone is the older look.
- Lock Screen widgets use a separate [vibrant rendering mode](https://developer.apple.com/design/human-interface-guidelines/widgets), which desaturates content and colours it for the background.
- Older materials pair a blur with [vibrancy, which amplifies and adjusts the colour behind it](https://developer.apple.com/documentation/uikit/uivibrancyeffect). Apple offers [one vibrancy level for separators](https://developer.apple.com/design/human-interface-guidelines/materials), but describes no specular rim for these materials in the pages read.

**Uniform or directional?** Directional and moving, by the description above. Apple does not say which corners are lit at rest. Top left and bottom right is a common reading of screenshots, so treat it as *inference*. A static image can only freeze one position.

**Scheme or content?** Mostly content. Each Liquid Glass layer [adapts to what is behind it, unlike earlier materials with a fixed light or dark appearance](https://developer.apple.com/videos/play/wwdc2025/219/). Small elements flip between light and dark, large ones adapt without flipping, and the Clear variant does not adapt. Apple does not describe the rim's own rule.

*Inference:* this does not carry over directly. Glass sits on a wallpaper, while a thumbnail sits on a page and is itself the content. The line has to separate image from page, and the page follows the scheme. So the scheme should choose the mode, and the blend supplies the response to content.

## Blend modes Apple names

| Apple | Closest CSS | Cross-browser |
| --- | --- | --- |
| [`plusLighter`](https://developer.apple.com/documentation/coregraphics/cgblendmode/pluslighter), `min(1, S + D)` | `plus-lighter` | Yes |
| [`plusDarker`](https://developer.apple.com/documentation/coregraphics/cgblendmode/plusdarker), `max(0, 1 - ((1 - D) + (1 - S)))` | `plus-darker` | Safari only |
| Vibrancy styles | None. WebKit has [`-apple-visual-effect`](https://github.com/WebKit/WebKit/blob/main/Source/WebCore/css/CSSProperties.json), non-standard and behind an internal setting | No |
| Liquid Glass | None. The same WebKit property has glass values | No |

- WebKit maps the two CSS values to the Core Animation filters [`kCAFilterPlusL` and `kCAFilterPlusD`](https://github.com/WebKit/WebKit/blob/main/Source/WebCore/platform/graphics/ca/cocoa/PlatformCAFiltersCocoa.mm). That shows what they are, not that the lock screen uses them.
- The closest first-party edge found is WebKit's [visionOS media slider](https://github.com/WebKit/WebKit/blob/main/Source/WebCore/Modules/modern-media-controls/controls/vision-slider.css). It draws `inset 0 -0.5px 1px` in white at 0.3 with `plus-lighter`, and its shadows with `plus-darker`. This supports `plus-lighter` for a highlight, at a similar alpha. It is a slider groove, not an image border.

## Recipe

Untested. It keeps the current container, `isolation: isolate` and `::before` floor, and replaces the `::after` shadow with a masked gradient.

```css
&::after {
  --unlit: light-dark(oklch(0 0 0 / 0.4), oklch(1 0 0 / 0.04));
  --lit: light-dark(oklch(1 0 0 / 0.5), oklch(1 0 0 / 0.25));
  padding: 1px;
  background: linear-gradient(
    to bottom right,
    var(--lit), var(--unlit) 30% 70%, var(--lit)
  );
  mask: linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0);
  mix-blend-mode: overlay;
}

@variant dark {
  &::after {
    mix-blend-mode: screen; /* fallback */
    mix-blend-mode: plus-lighter;
  }
}
```

- Set the floor to `light-dark(oklch(0 0 0 / 0.06), oklch(1 0 0 / 0.08))`.
- `light-dark()` cannot carry a blend mode here, so the mode needs the existing `dark` variant in `global.css`. Keep the variant outside `&::after`: its `:where(… *)` selector cannot follow a pseudo-element.
- `mask-composite: exclude` is [Baseline widely available](https://github.com/web-platform-dx/web-features/blob/main/features/masks.yml.dist). Without it the gradient would cover the whole image, so wrap the rule in `@supports (mask-composite: exclude)` if older browsers matter.
- In light mode a lit corner is a pale gap next to a pale page. Keep the lit arcs short, or drop `--lit` to 0.3 if the corners seem to dissolve.
- In dark mode the iOS 27 dark edge is left out: on a dark page it would hide the boundary (*inference*).

Result in RGB, floor included:

| Backdrop | Light, unlit | Light, lit | Dark, unlit | Dark, lit |
| --- | --- | --- | --- | --- |
| 179,166,238 | 134,116,211 | 212,206,239 | 195,183,250 | 249,237,255 |
| 252,200,143 | 230,161,86 | 246,222,195 | 255,215,162 | 255,255,216 |
| 251,237,193 | 228,210,152 | 245,239,218 | 255,249,208 | 255,255,255 |
| 201,236,220 | 163,209,188 | 222,238,231 | 216,248,233 | 255,255,255 |
| 15,21,21 | 8,12,12 | 21,30,30 | 44,50,50 | 98,103,103 |
| 24,28,32 | 14,16,18 | 34,39,45 | 53,56,60 | 106,110,114 |
| 0,0,0 | 0,0,0 | 0,0,0 | 31,31,31 | 84,84,84 |

## The maths

Over an opaque image, source alpha `a` is a mix: [`result = (1 - a) × Cb + a × B(Cb, Cs)`](https://www.w3.org/TR/compositing-1/#blending). `plus-lighter` is instead a sum, [`min(1, a × Cs + Cb)`](https://drafts.csswg.org/compositing-2/#porterduffcompositingoperators_plus_lighter).

| Mode | [`B(Cb, Cs)`](https://www.w3.org/TR/compositing-1/#blendingseparable) | Black source | White source |
| --- | --- | --- | --- |
| `multiply` | `Cb × Cs` | Same as normal | Nothing |
| `screen` | `Cb + Cs - Cb × Cs` | Nothing | Same as normal |
| `hard-light` | multiply by `2Cs` if `Cs ≤ 0.5`, else screen with `2Cs - 1` | Same as normal | Same as normal |
| `overlay` | `hard-light` with the layers swapped | `max(0, 2Cb - 1)`; white stays | `min(1, 2Cb)`; black stays |
| `soft-light` | `Cb - (1 - 2Cs) × Cb × (1 - Cb)` if `Cs ≤ 0.5`, else `Cb + (2Cs - 1) × (D(Cb) - Cb)` | `Cb²`; white stays | `D(Cb)`; black stays |
| `color-burn` | `1 - min(1, (1 - Cb) / Cs)` | Same as normal; white stays | Nothing |
| `color-dodge` | `min(1, Cb / (1 - Cs))` | Nothing | Same as normal; black stays |
| `plus-lighter` | Sum, above | Nothing | Adds `a` to each channel |
| `plus-darker` | See below | Subtracts `a` from each channel | Nothing |

`D(Cb)` is `√Cb` above 0.25, else `((16Cb - 12) × Cb + 4) × Cb`. "Same as normal" means the mode adds nothing to a plain line. The source columns are derived from the formulas.

The draft's [`plus-darker` formula](https://drafts.csswg.org/compositing-2/#porterduffcompositingoperators_plus_darker) is [known to be wrong](https://github.com/w3c/fxtf-drafts/issues/447). The [open fix](https://github.com/w3c/csswg-drafts/pull/15104) gives `max(0, Cb - a × (1 - Cs))` over an opaque image, matching Safari. The numbers below use it.

Each mode at alpha 0.3, without a floor:

| Black source | 179,166,238 | 252,200,143 | 251,237,193 | 201,236,220 | 15,21,21 | 24,28,32 | 0,0,0 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| normal, multiply, hard-light, color-burn | 125,116,167 | 176,140,100 | 176,166,135 | 141,165,154 | 10,15,15 | 17,20,22 | 0,0,0 |
| overlay | 156,139,233 | 251,183,109 | 250,232,174 | 185,230,210 | 10,15,15 | 17,20,22 | 0,0,0 |
| soft-light | 163,149,233 | 251,187,124 | 250,232,179 | 188,231,211 | 11,15,15 | 17,21,24 | 0,0,0 |
| plus-darker | 102,90,162 | 176,124,66 | 174,160,116 | 124,160,144 | 0,0,0 | 0,0,0 | 0,0,0 |
| screen, color-dodge, plus-lighter | no change | no change | no change | no change | no change | no change | no change |

| White source | 179,166,238 | 252,200,143 | 251,237,193 | 201,236,220 | 15,21,21 | 24,28,32 | 0,0,0 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| normal, screen, hard-light | 202,193,243 | 253,216,177 | 252,242,212 | 217,242,230 | 87,91,91 | 93,96,99 | 76,76,76 |
| color-dodge | as above | as above | as above | as above | 87,91,91 | 93,96,99 | 0,0,0 |
| overlay | as above | as above | as above | as above | 20,27,27 | 31,36,42 | 0,0,0 |
| soft-light | 189,178,241 | 252,208,157 | 252,240,202 | 209,239,225 | 26,34,34 | 38,44,49 | 0,0,0 |
| plus-lighter | 255,242,255 | 255,255,220 | 255,255,255 | 255,255,255 | 92,98,98 | 100,104,108 | 76,76,76 |
| multiply, color-burn, plus-darker | no change | no change | no change | no change | no change | no change | no change |

What follows for the thumbnails:

- **Light:** `overlay` and `soft-light` both deepen the pastels and raise their OKLCH chroma, where a plain black line lowers it. They are close: `soft-light` at 0.6 over the floor gives nearly the lightness of `overlay` at 0.4. `overlay` wins here because its white end lifts the lit corners more.
- **Dark:** white `overlay` barely moves near-black, so today's line there is almost all floor. `soft-light` at 0.45 gives 31,41,41 on 15,21,21 and keeps the tint, but cannot move pure black or reach a bright highlight. `plus-lighter` can do both. Its cost is clipping: pastels wash out to white at the lit corners.
- On near-black, `plus-lighter` is only slightly brighter than a plain white line. Its visible difference is on pastels.

## The half-remembered mode

"Mix light" is most likely `soft-light` or `plus-lighter` (*inference*). `hard-light` is also real CSS but gives a grey line with black. `lighten` exists too: with white it equals a normal line, with black it does nothing.

- **Same maths, other name:** Photoshop's Linear Dodge (Add) is Figma's [Plus lighter](https://developers.figma.com/docs/plugins/api/BlendMode/), close to CSS `plus-lighter`. Linear Burn is Figma's Plus darker, close to `plus-darker`. Handling of partial alpha may differ.
- **Photoshop only, no CSS value:** [Linear Light, Vivid Light, Pin Light, Hard Mix, Darker Color, Lighter Color, Subtract, Divide and Dissolve](https://helpx.adobe.com/photoshop/using/blending-modes.html). Figma's API lists none of these.
- With pure black or white, Linear Light reduces to Linear Burn or Dodge, and Vivid Light to Color Burn or Dodge (*inference* from Adobe's descriptions). Neither would add anything here.

## Browser support

| `mix-blend-mode` value | Chrome | Firefox | Safari | Baseline |
| --- | --- | --- | --- | --- |
| The other separable modes above | 41 | 32 | 8 | [Widely available](https://github.com/web-platform-dx/web-features/blob/main/features/mix-blend-mode.yml.dist) |
| `plus-lighter` | 100 | 99 | 9.1 | Widely available since October 2024 |
| `plus-darker` | No | No | 9 | No |

Versions come from [MDN browser-compat-data](https://github.com/mdn/browser-compat-data/blob/main/css/properties/mix-blend-mode.json). The Level 2 draft [lists only `plus-lighter`](https://drafts.csswg.org/compositing-2/#mix-blend-mode) for this property, although the working group [resolved to add both](https://github.com/w3c/fxtf-drafts/issues/445).

## What would change this

- **Lit corners look washed out on pastels in dark mode:** use `soft-light` with white 0.45 over the floor and accept a weaker highlight on near-black.
- **Lit corners vanish into the light page:** drop the white end and keep a uniform `overlay` black 0.4.
- **`plus-darker` ships in Chrome and Firefox:** try it in light mode at black 0.1. It darkens every channel equally and moves white, so it would need no floor.
- **Most covers become pure white or black:** the floor does the work, and a plain line is simpler.

## Not verified

- Nothing was rendered. Values are computed in sRGB and rounded, and browsers may differ by a step.
- The lock screen was not inspected on a device. Its actual modes, alphas and resting light position are not public in the sources read.
- No first-party use of a blend mode on an image border was found.
