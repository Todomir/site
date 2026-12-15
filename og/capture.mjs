import { TaggedError } from "../src/lib/tagged-error.ts";
import { frame, sourceURL } from "./templates.mjs";
import { fitsFrame, layout } from "./shared.mjs";

const PreviewAssetError = TaggedError("PreviewAssetError");
const PreviewCaptureError = TaggedError("PreviewCaptureError");

export function dataURL(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}
async function fetchBlob(url) {
  const response = await fetch(url, { cache: "no-store" });
  if (!response.ok)
    throw new PreviewAssetError({
      url,
      status: response.status,
      message: `Could not load ${url}.`,
    });
  return response.blob();
}
let fonts;
async function inlineFonts(family) {
  const rules = [];
  for (const sheet of document.styleSheets) {
    let css;
    try {
      css = sheet.cssRules;
    } catch {
      continue;
    }
    for (const rule of css) {
      if (
        !(rule instanceof CSSFontFaceRule) ||
        rule.style.fontFamily.replace(/["']/g, "") !== family ||
        rule.style.fontStyle === "italic"
      )
        continue;
      const path = rule.style
        .getPropertyValue("src")
        .match(/url\(["']?([^"')]+)/)?.[1];
      if (!path)
        throw new PreviewAssetError({
          family,
          message: `Could not find the ${family} font on this page.`,
        });
      const src = await dataURL(
        await fetchBlob(new URL(path, sheet.href || document.baseURI)),
      );
      rules.push(
        `@font-face{font-family:"${family}";font-style:normal;font-weight:${rule.style.fontWeight};src:url(${src}) format("woff2")}`,
      );
    }
  }
  return rules.join("");
}
function canvas(width, height) {
  const el = document.createElement("canvas");
  el.width = width;
  el.height = height;
  return el.getContext("2d");
}
export async function capture(e, s) {
  if (layout(e) === "image-only" && e.image.src && (e.image.zoom ?? 1) === 1) {
    const blob = await fetchBlob(sourceURL(e.image.src)),
      bitmap = await createImageBitmap(blob);
    try {
      if (fitsFrame(bitmap.width, bitmap.height)) {
        if (
          new DataView(await blob.slice(0, 8).arrayBuffer()).getBigUint64(0) ===
          0x89504e470d0a1a0an
        )
          return dataURL(blob);
        const ctx = canvas(bitmap.width, bitmap.height);
        ctx.drawImage(bitmap, 0, 0);
        return ctx.canvas.toDataURL();
      }
    } finally {
      bitmap.close();
    }
  }
  const { root, valid } = frame(e, s);
  if (!valid)
    throw new PreviewCaptureError({
      id: e.id,
      message:
        "The title doesn’t fit, even at 40px. Shorten it or break it differently, then save.",
    });
  const host = document.createElement("div");
  host.inert = true;
  host.setAttribute("aria-hidden", "true");
  host.style.cssText =
    "position:fixed;left:-20000px;top:0;width:1200px;height:630px;pointer-events:none";
  host.append(root);
  document.body.append(host);
  try {
    await Promise.all(
      [...root.querySelectorAll("img")].map(async (img) => {
        await img.decode().catch((cause) => {
          throw new PreviewAssetError({
            url: img.src,
            cause,
            message: `Could not load ${img.src}.`,
          });
        });
        img.src = await dataURL(await fetchBlob(img.currentSrc || img.src));
      }),
    );
    fonts ??= inlineFonts(s.font.family).catch((err) => {
      fonts = null;
      throw err;
    });
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="2400" height="1260" viewBox="0 0 1200 630"><foreignObject width="1200" height="630"><div xmlns="http://www.w3.org/1999/xhtml"><style>${await fonts}</style>${new XMLSerializer().serializeToString(root)}</div></foreignObject></svg>`;
    const img = new Image();
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
    await img.decode();
    const ctx = canvas(2400, 1260);
    ctx.drawImage(img, 0, 0);
    await new Promise(requestAnimationFrame);
    ctx.clearRect(0, 0, 2400, 1260);
    ctx.drawImage(img, 0, 0);
    const png = ctx.canvas.toDataURL(),
      header = Uint8Array.from(atob(png.slice(22, 54)), (c) => c.charCodeAt(0)),
      view = new DataView(header.buffer);
    if (
      view.getUint32(12) !== 0x49484452 ||
      view.getUint32(16) !== 2400 ||
      view.getUint32(20) !== 1260
    )
      throw new PreviewCaptureError({
        id: e.id,
        message: "The capture must be 2400×1260.",
      });
    return png;
  } finally {
    host.remove();
  }
}
