// Add a template to shared.mjs and the registry below. Supply panel geometry
// and colors, keep the shared title fitter, textBottom and sheet rendering.
// The exported SVG carries only inline styles. Use plain same-origin images.
import { layout } from "./shared.mjs";
export const sourceURL = (src) =>
  "/link-previews/source?file=" + encodeURIComponent(src.split("/").pop());
function node(parent, style, tag = "div") {
  const el = document.createElement(tag);
  el.style.cssText =
    "box-sizing:border-box;margin:0;padding:0;border:0;min-width:0;letter-spacing:normal;text-transform:none;text-align:left;font-style:normal;" +
    style;
  parent?.append(el);
  return el;
}
function poster({ color, colors }) {
  const rgb = (c) =>
    c
      .slice(1)
      .match(/../g)
      .map((x) => parseInt(x, 16));
  function luminance(c) {
    return rgb(c)
      .map((n) => n / 255)
      .reduce(
        (l, v, i) =>
          l +
          [0.2126, 0.7152, 0.0722][i] *
            (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4),
        0.05,
      );
  }
  const contrast = (c) =>
    Math.max(luminance(c) / luminance(color), luminance(color) / luminance(c));
  const light = contrast(colors.dark.ink) >= contrast(colors.light.ink);
  const ink = light ? colors.dark.ink : colors.light.ink,
    a = light ? 0.72 : 0.6;
  const label =
    "#" +
    rgb(ink)
      .map((v, i) =>
        Math.round(v * a + rgb(color)[i] * (1 - a))
          .toString(16)
          .padStart(2, "0"),
      )
      .join("");
  return {
    background: color,
    ink,
    label: contrast(label) >= 4.5 ? label : ink,
  };
}
const registry = {
  plate: (s) => ({
    x: 1200 - s.panelWidth,
    y: 0,
    width: s.panelWidth,
    height: 630,
  }),
  poster: () => null,
  inset: (s) => {
    const height = 630 - 2 * s.margin,
      width = Math.round((height * s.panelWidth) / 630);
    return {
      x: 1200 - s.margin - width,
      y: s.margin,
      width,
      height,
      radius: 24,
    };
  },
};
const cache = new Map();
document.fonts.addEventListener("loadingdone", () => cache.clear());
export function fit(title, s) {
  const key = [
    title.style.width,
    title.style.fontFamily,
    title.style.fontWeight,
    title.textContent,
  ].join("|");
  if (!cache.has(key)) {
    const probe = title.cloneNode(true);
    probe.style.cssText +=
      ";position:fixed;left:-20000px;top:0;visibility:hidden;";
    document.body.append(probe);
    let best;
    const limit =
      630 -
      s.margin -
      s.textBottom -
      Math.round(s.labelSize * s.labelLineHeight) -
      s.labelGap;
    for (
      let n = s.titleSize.max;
      n >= s.titleSize.min && (!best || n >= best.n * 0.9);
      n--
    ) {
      probe.style.fontSize = n + "px";
      const height = probe.getBoundingClientRect().height,
        lines = Math.max(1, Math.round(height / (n * s.lineHeight)));
      if (
        probe.scrollWidth > probe.clientWidth + 0.5 ||
        lines > s.maxLines ||
        height > limit + 0.5
      )
        continue;
      if (!best) best = { n, lines };
      else if (lines < best.lines) {
        best = { n, lines };
        break;
      }
    }
    probe.remove();
    cache.set(key, best?.n);
  }
  const size = cache.get(key);
  title.style.fontSize = (size ?? s.titleSize.min) + "px";
  return !!size;
}
function panel(root, image, box, background) {
  const { x, y, width, height, radius = 0 } = box;
  const holder = node(
    root,
    `position:absolute;left:${x}px;top:${y}px;width:${width}px;height:${height}px;border-radius:${radius}px;overflow:hidden;background:${background}`,
  );
  holder.dataset.ogPanel = "";
  const list = image.sheet ?? [image.src],
    cols = image.columns ?? 1,
    rows = Math.ceil(list.length / cols),
    cw = Math.floor(width / cols),
    ch = Math.floor(height / rows);
  list.forEach((src, i) => {
    const c = i % cols,
      r = Math.floor(i / cols),
      w = c === cols - 1 ? width - c * cw : cw,
      h = r === rows - 1 ? height - r * ch : ch;
    const pos = image.focus
      ? image.focus.x * 100 + "% " + image.focus.y * 100 + "%"
      : "center";
    const img = node(
      holder,
      `display:block;position:absolute;left:${c * cw}px;top:${r * ch}px;width:${w}px;height:${h}px;max-width:none;max-height:none;object-fit:cover;object-position:${pos};transform-origin:${pos};transform:scale(${image.zoom ?? 1})`,
      "img",
    );
    img.alt = "";
    img.draggable = false;
    img.src = sourceURL(src);
  });
  return holder;
}
export function frame(e, s) {
  const mode = layout(e),
    only = mode === "image-only";
  const box = only
    ? { x: 0, y: 0, width: 1200, height: 630 }
    : mode === "type-and-image" && e.image
      ? registry[s.template](s)
      : null;
  const colors = s.template === "poster" ? poster(s) : s.colors[e.theme];
  const root = node(
    null,
    `position:relative;display:flex;width:1200px;height:630px;overflow:hidden;font-family:"${s.font.family}";font-optical-sizing:auto;background:${colors.background}`,
  );
  root.dataset.ogFrame = "";
  let title,
    valid = true;
  if (!only) {
    const width = box?.x ?? 1200,
      right = box ? s.panelGap : s.margin;
    const text = node(
      root,
      `position:relative;display:flex;flex-direction:column;flex:none;width:${width}px;height:630px;padding:${s.margin}px ${right}px ${s.textBottom}px ${s.margin}px`,
    );
    node(
      text,
      `flex:none;font-weight:${s.font.labelWeight};font-size:${s.labelSize}px;line-height:${s.labelLineHeight};color:${colors.label};white-space:nowrap`,
    ).textContent = s.domain;
    node(text, "flex-grow:1");
    title = node(
      text,
      `flex:none;display:block;width:${width - right - s.margin}px;font-weight:${s.font.titleWeight};line-height:${s.lineHeight};color:${colors.ink};white-space:pre-wrap;overflow-wrap:normal;word-break:normal`,
    );
    title.dataset.ogTitle = "";
    title.textContent = e.title;
    valid = fit(title, s);
  }
  const holder = box && panel(root, e.image, box, s.colors.panel);
  return { root, title, valid, holder, box };
}
