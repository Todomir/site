import { TaggedError } from "../src/lib/tagged-error.ts";
import {
  readFile,
  writeFile,
  rename,
  link,
  unlink,
  mkdir,
  readdir,
  stat,
} from "node:fs/promises";
import { randomUUID, createHash } from "node:crypto";
import { templates, layout, definition, fitsFrame, isMp4 } from "./shared.mjs";

const manifest = "og-images.json",
  folder = "og/sources",
  MB = 1024 ** 2;
const filename = /^[a-z0-9-]+\.(png|jpe?g|webp)$/;
const validId = (id) =>
  typeof id === "string" &&
  id.length <= 64 &&
  /^[a-z0-9]+(-[a-z0-9]+)*$/.test(id);
const source = (label) => ({ label, folder, src: folder + "/" + label });
const version = (bytes) =>
  createHash("sha256").update(bytes).digest("hex").slice(0, 12);
const size = (file) =>
  stat(file)
    .then((s) => (s.isFile() ? s.size : 0))
    .catch(() => 0);
const load = async () => JSON.parse(await readFile(manifest, "utf8"));
const PreviewRequestError = TaggedError("PreviewRequestError");
function check(ok, message, status = 400) {
  if (!ok) throw new PreviewRequestError({ message, status });
}
async function atomic(file, data) {
  const temp = file + "." + randomUUID() + ".tmp";
  await writeFile(temp, data, { flag: "wx" });
  await rename(temp, file);
}
function guard(req, write, video) {
  const h = req.headers,
    host = h.host;
  const local = (ip) =>
    ["::1", "127.0.0.1", "::ffff:127.0.0.1"].includes(ip.trim());
  check(
    /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host) &&
      req.url.startsWith("/") &&
      !req.socket.encrypted &&
      local(req.socket.remoteAddress) &&
      !("forwarded" in h) &&
      (!("x-forwarded-host" in h) || h["x-forwarded-host"] === host) &&
      ["x-forwarded-for", "x-real-ip"].every(
        (k) => !(k in h) || h[k].split(",").every(local),
      ),
    "Local requests only.",
    403,
  );
  if (!write) return;
  check(req.method === "POST", "POST only.", 403);
  check(
    h.origin === "http://" + host &&
      h["sec-fetch-site"] === "same-origin" &&
      h["x-link-previews"] === "1",
    "Use the Link Previews tool.",
    403,
  );
  check(
    video || h["content-type"]?.split(";")[0] === "application/json",
    "Send JSON.",
    403,
  );
}
async function body(req, action, video) {
  const [limit, error] = video
    ? [8 * MB, "Videos can be up to 8.4 MB."]
    : action === "video"
      ? [4096, "Invalid removal."]
      : action === "upload"
        ? [Math.ceil((10 * MB * 4) / 3) + 65536, "Images can be up to 10 MB."]
        : [10 * MB, "The image is too large to save."];
  let length = 0;
  const chunks = [];
  check(!(Number(req.headers["content-length"]) > limit), error, 413);
  for await (const chunk of req.iterator({ destroyOnReturn: false })) {
    length += chunk.length;
    check(length <= limit, error, 413);
    chunks.push(chunk);
  }
  check(length, "Nothing was sent.");
  const data = Buffer.concat(chunks);
  if (video) return data;
  try {
    return JSON.parse(data);
  } catch {
    check(false, "Send JSON.");
  }
}
function imageType(bytes) {
  const signature = bytes.subarray(0, 12).toString("hex");
  if (signature.startsWith("89504e470d0a1a0a")) return "png";
  if (signature.startsWith("ffd8ff")) return "jpg";
  if (/^52494646.{8}57454250/.test(signature)) return "webp";
}
async function upload({ name, data }) {
  check(
    typeof name === "string" &&
      name.length <= 200 &&
      typeof data === "string" &&
      /^data:[^,]*;base64,/.test(data),
    "Choose an image file.",
  );
  const bytes = Buffer.from(data.split(",")[1], "base64"),
    ext = imageType(bytes);
  check(bytes.length <= 10 * MB, "Images can be up to 10 MB.", 413);
  check(ext, "Upload a PNG, JPEG or WebP image.", 415);
  const stem =
    name
      .replace(/\.[^.]*$/, "")
      .normalize("NFKD")
      .replace(/\p{M}/gu, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .slice(0, 60)
      .replace(/^-|-$/g, "") || "image";
  const temp = folder + "/." + randomUUID();
  await writeFile(temp, bytes, { flag: "wx" });
  try {
    for (let i = 1; i <= 999; i++) {
      const item = source(stem + (i === 1 ? "" : "-" + i) + "." + ext);
      try {
        await link(temp, item.src);
        return { source: item };
      } catch (e) {
        if (e.code !== "EEXIST") throw e;
      }
    }
    check(false, "Too many files with this name.", 409);
  } finally {
    await unlink(temp);
  }
}
async function validateImage(image) {
  if (image === null) return null;
  const verify = async (src) => {
    check(
      typeof src === "string" &&
        src.length <= 300 &&
        src.startsWith(folder + "/") &&
        filename.test(src.slice(folder.length + 1)) &&
        (await size(src)),
      "Use an image from the picker.",
    );
  };
  if (Array.isArray(image?.sheet)) {
    const { sheet, columns } = image;
    check(
      sheet.length >= 1 &&
        sheet.length <= 12 &&
        Number.isInteger(columns) &&
        columns >= 1 &&
        columns <= 6,
      "Invalid sheet.",
    );
    await Promise.all(sheet.map(verify));
    return { sheet, columns };
  }
  await verify(image?.src);
  const { src, focus, zoom = 1 } = image;
  check(
    [focus?.x, focus?.y].every((v) => Number.isFinite(v) && v >= 0 && v <= 1) &&
      Number.isFinite(zoom) &&
      zoom >= 1 &&
      zoom <= 4,
    "Invalid crop.",
  );
  return {
    src,
    focus: { x: focus.x, y: focus.y },
    ...(zoom === 1 ? {} : { zoom }),
  };
}
async function save({ entries, system }, { entry: e, png, template, color }) {
  check(validId(e?.id), "Choose a page.");
  const { id, path, title, alt, group, theme } = e;
  check(
    typeof path === "string" &&
      path.length <= 200 &&
      /^\/(?:pt-BR(?:\/|$))?(?:[a-z0-9-]+(?:\/[a-z0-9-]+)*)?$/.test(path) &&
      (path === "/" || !path.endsWith("/")),
    "Use a page path without a query or hash.",
  );
  check(
    typeof title === "string" && title.trim() && title.length <= 200,
    "Add a title.",
  );
  check(
    alt === undefined ||
      (typeof alt === "string" && alt.trim() && alt.length <= 420),
    "The alt text must be 1 to 420 characters.",
  );
  check(
    typeof group === "string" &&
      group.trim() &&
      group.length <= 40 &&
      ["light", "dark"].includes(theme),
    "Invalid group or theme.",
  );
  check(
    typeof template === "string" && Object.hasOwn(templates, template),
    "Choose a template: plate, poster, inset.",
  );
  check(
    color === undefined ||
      (typeof color === "string" && /^#[\da-f]{6}$/i.test(color)),
    "The color must be a six-digit hex, such as #000000.",
  );
  const image = await validateImage(e.image),
    mode = layout(e);
  check(
    ["type-only", "type-and-image", "image-only"].includes(mode),
    "Choose a layout: type-only, type-and-image, image-only.",
  );
  check(image || mode === "type-only", "Choose an image for this layout.");
  check(
    typeof png === "string" && png.startsWith("data:image/png;base64,"),
    "Send a PNG.",
  );
  const bytes = Buffer.from(png.slice(22), "base64");
  check(
    imageType(bytes) === "png" &&
      bytes.length >= 24 &&
      bytes.toString("ascii", 12, 16) === "IHDR",
    "Send a PNG.",
  );
  const w = bytes.readUInt32BE(16),
    h = bytes.readUInt32BE(20);
  if (mode === "image-only" && image.src && !image.zoom)
    check(
      fitsFrame(w, h),
      "The PNG must have the frame’s shape (1200:630, within 1%) and be at most 2400×1260.",
    );
  else check(w === 2400 && h === 1260, "The PNG must be exactly 2400×1260.");
  check(
    !entries.some((item) => item.path === path && item.id !== id),
    "Another page already uses " + path + ".",
    409,
  );
  system.template = template;
  if (color) system.color = color.toLowerCase();
  const index = entries.findIndex((item) => item.id === id);
  const entry = {
    id,
    path,
    title,
    alt,
    group,
    theme,
    image,
    layout: mode,
    version: version(bytes),
    video: entries[index]?.video,
  };
  entry.savedHash = definition(entry, system);
  entries[index < 0 ? entries.length : index] = entry;
  const file = "public/og/" + id + ".png";
  await atomic(file, bytes);
  return { entry, file, bytes: bytes.length };
}
async function video({ entries }, data, params) {
  const adding = Buffer.isBuffer(data),
    id = adding ? params.get("id") : data.id;
  check(
    adding || data.remove === true,
    "Send a video, or { id, remove: true }.",
  );
  check(validId(id), "Choose a page.");
  const e = entries.find((item) => item.id === id);
  check(e, "No page has the id " + id + ".", 404);
  if (!adding) {
    const kept = e.video?.src;
    delete e.video;
    return { kept };
  }
  const width = Number(params.get("width")),
    height = Number(params.get("height"));
  for (const [key, value] of Object.entries({ width, height }))
    check(
      Number.isInteger(value) && value >= 1 && value <= 8192,
      "Send the video’s " + key + " in pixels.",
    );
  check(isMp4(data), "That isn’t an MP4 video.", 415);
  const src = "public/og/" + id + ".mp4";
  check(
    !entries.some((other) => other !== e && other.video?.src === src),
    "Another page already uses " + src + ".",
    409,
  );
  await atomic(src, data);
  e.video = { src, type: "video/mp4", width, height, version: version(data) };
  return { video: e.video, bytes: data.length };
}
let queue = Promise.resolve();
function mutate(action, data, params) {
  const job = queue.then(async () => {
    const state = await load();
    await mkdir("public/og", { recursive: true });
    const result = await (action === "save" ? save : video)(
      state,
      data,
      params,
    );
    await atomic(manifest, JSON.stringify(state, null, 2) + "\n");
    return result;
  });
  queue = job.catch(() => {});
  return job;
}
async function state() {
  const manifest = await load();
  const files = {};
  for (const e of manifest.entries)
    files[e.id] = {
      png: await size("public/og/" + e.id + ".png"),
      video: e.video ? await size(e.video.src) : 0,
    };
  return {
    ...manifest,
    files,
    sources: (await readdir(folder))
      .filter((f) => filename.test(f))
      .sort()
      .map(source),
  };
}
export default function linkPreviews() {
  return {
    name: "link-previews",
    apply: /** @type {const} */ ("serve"),
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (!req.url?.startsWith("/link-previews")) return next();
        const { pathname, searchParams } = new URL(req.url, "http://localhost");
        if (!/^\/link-previews(?:\/|$)/.test(pathname)) return next();
        const action = pathname.split("/").slice(2).join("/");
        const send = (value, type = "application/json") => {
          res.setHeader("Content-Type", type);
          res.end(type === "application/json" ? JSON.stringify(value) : value);
        };
        res.setHeader("Cache-Control", "no-store");
        res.setHeader("X-Robots-Tag", "noindex");
        try {
          check(
            server.config.command === "serve" && !server.config.isProduction,
            "Development only.",
            403,
          );
          const write = ["save", "upload", "video"].includes(action),
            clip =
              action === "video" && req.headers["content-type"] === "video/mp4";
          guard(req, write, clip);
          if (write) {
            const data = await body(req, action, clip);
            check(data && typeof data === "object", "Send JSON.");
            return send(
              await (action === "upload"
                ? upload(data)
                : mutate(action, data, searchParams)),
            );
          }
          if (action === "state") return send(await state());
          if (action === "source") {
            const name = searchParams.get("file");
            check(
              filename.test(name) && (await size(folder + "/" + name)),
              "Image missing.",
              404,
            );
            return send(
              await readFile(folder + "/" + name),
              "image/" + name.split(".").pop().replace("jpg", "jpeg"),
            );
          }
          if (action === "sitemap.xml")
            return send(
              await readFile(
                ".cloudflare/output/v1/workers/default/assets/sitemap-0.xml",
              ).catch(() => "<urlset/>"),
              "application/xml",
            );
          if (!action)
            return send(
              await readFile("og/index.html"),
              "text/html; charset=utf-8",
            );
          next();
        } catch (e) {
          if (e instanceof PreviewRequestError) {
            res.statusCode = e.status;
            return send({ error: e.message });
          }
          res.statusCode = 500;
          server.config.logger.error(String(e));
          send({
            error:
              "The change could not be saved. Your draft is still here. Try again.",
          });
        }
      });
    },
  };
}
