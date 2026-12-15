import { TaggedError } from "../src/lib/tagged-error.ts";
import { canonical, definition, templates, layout, isMp4 } from "./shared.mjs";
import { frame, fit, sourceURL } from "./templates.mjs";
import { capture, dataURL } from "./capture.mjs";

const PreviewApiError = TaggedError("PreviewApiError");
const InvalidVideoError = TaggedError("InvalidVideoError");
const UploadSizeError = TaggedError("UploadSizeError");
const UnsavedPreviewError = TaggedError("UnsavedPreviewError");

const $ = (s) => document.querySelector(s);
const nav = $("nav"),
  section = $("section"),
  save = $(".save"),
  note = $("header span");
function el(parent, tag, text = "", css = "") {
  const child = document.createElement(tag);
  child.className = css;
  child.textContent = text;
  parent.append(child);
  return child;
}
function button(parent, label, fn, css = "pill") {
  const b = el(parent, "button", label, css);
  b.onclick = fn;
  return b;
}
function aria(node, role, label) {
  node.setAttribute("role", role);
  node.setAttribute("aria-label", label);
  return node;
}
async function api(action, data) {
  const clip = data instanceof File;
  const res = await fetch(
    "/link-previews/" + action,
    data
      ? {
          method: "POST",
          headers: {
            "x-link-previews": "1",
            "Content-Type": clip ? "video/mp4" : "application/json",
          },
          body: clip ? data : JSON.stringify(data),
        }
      : {},
  );
  const json = await res.json();
  if (!res.ok)
    throw new PreviewApiError({
      action,
      status: res.status,
      message: json.error,
    });
  return json;
}
const { system, entries, sources, files } = await api("state");
const saved = new Map(entries.map((e) => [e.id, structuredClone(e)]));
const sheets = new Map(
  entries.filter((e) => e.image?.sheet).map((e) => [e.id, e.image]),
);
const messages = new Map(),
  past = [],
  future = [];
let view = location.hash.slice(1) || "All",
  progress = "",
  batchError = "",
  draft = { system, entries };
const active = () => draft.entries.find((e) => e.id === view);
const status = (e) => {
  const original = saved.get(e.id);
  if (!original && initial.get(e.id) === canonical(e)) return "Missing";
  if (!files[e.id]?.png || canonical(e) !== canonical(original)) return "Draft";
  if (e.savedHash !== definition(e, draft.system)) return "Stale";
  return "";
};
const initial = new Map();
async function sitemap(url, depth = 0) {
  const res = await fetch(url);
  if (!res.ok) return [];
  const xml = new DOMParser().parseFromString(
    await res.text(),
    "application/xml",
  );
  const paths = [...xml.querySelectorAll("loc")].map(
    (n) => decodeURI(new URL(n.textContent).pathname).replace(/\/$/, "") || "/",
  );
  if (!depth && xml.querySelector("sitemapindex"))
    return (await Promise.all(paths.map((path) => sitemap(path, 1)))).flat();
  return paths;
}
for (const path of new Set(
  await sitemap("/link-previews/sitemap.xml").catch(() => []),
)) {
  if (entries.some((e) => e.path === path)) continue;
  const [, folder, ...rest] = path.split("/");
  if (
    path.includes("/blog/") &&
    !(await fetch(path, { redirect: "manual" })
      .then((r) => r.ok)
      .catch(() => false))
  )
    continue;
  const stem = path.slice(1).toLowerCase().replaceAll("/", "-") || "home";
  let id = stem,
    i = 2;
  while (entries.some((e) => e.id === id)) id = stem + "-" + i++;
  const words = (v) =>
    v.replace(/(^|-)(.)/g, (_, sep, c) => (sep ? " " : "") + c.toUpperCase());
  const e = {
    id,
    path,
    group: rest.length ? words(folder) : "Pages",
    theme: "light",
    title: words(rest.at(-1) || folder || "home"),
    image: null,
    version: null,
    savedHash: null,
  };
  initial.set(id, canonical(e));
  entries.push(e);
}
await Promise.all([
  document.fonts.load('700 150px "Bakemono Text"'),
  document.fonts.load('500 24px "Bakemono Text"'),
]);
await document.fonts.ready;
function change(target, values, key = "", redraw = true) {
  if (
    Object.keys(values).every(
      (k) => canonical(values[k]) === canonical(target[k]),
    )
  )
    return;
  const last = past.at(-1),
    now = performance.now();
  if (!key || key !== last?.key || now - last.time > 1000)
    past.push({ draft: structuredClone(draft), view, key });
  past.at(-1).time = now;
  future.length = 0;
  Object.assign(target, values);
  if (redraw) render();
  else refresh();
}
function undo(from, to) {
  const editing = document.activeElement?.isContentEditable;
  const step = from.pop();
  if (!step) return;
  to.push({ draft, view });
  draft = step.draft;
  view = step.view;
  render();
  const title = $("[contenteditable]");
  if (editing && title) {
    title.focus();
    const selection = window.getSelection();
    selection.selectAllChildren(title);
    selection.collapseToEnd();
  }
}
window.addEventListener(
  "keydown",
  (ev) => {
    if (
      ev.altKey ||
      !(ev.ctrlKey || ev.metaKey) ||
      ev.target.matches("textarea,input:not([type=color])")
    )
      return;
    const key = ev.key.toLowerCase();
    if (key !== "z" && !(ev.ctrlKey && key === "y")) return;
    ev.preventDefault();
    if (ev.shiftKey || key === "y") undo(future, past);
    else undo(past, future);
  },
  true,
);
function stamp(id, fields) {
  for (const copy of [
    draft,
    ...past.map((s) => s.draft),
    ...future.map((s) => s.draft),
  ])
    Object.assign(
      copy.entries.find((e) => e.id === id),
      fields,
    );
}
function select(id) {
  view = id;
  $("main").scrollTop = 0;
  render();
}
function refresh() {
  const e = active();
  $("h1").textContent = e?.path ?? view;
  save.hidden = !progress && !(e ? status(e) : draft.entries.some(status));
  save.disabled = !!progress;
  save.textContent = progress || (e ? "Save" : "Save all");
  note.textContent = e ? (messages.get(e.id) ?? "") : batchError;
  for (const item of document.querySelectorAll("[data-status]")) {
    const label = status(
      draft.entries.find((e) => e.id === item.dataset.status),
    );
    item.querySelector("i")?.remove();
    if (label) aria(el(item, "i"), "img", label).title = label;
  }
}
save.onclick = async () => {
  const single = active(),
    queue = (single ? [single] : draft.entries).filter(status).map((e) => e.id);
  const failures = [];
  batchError = "";
  for (const [i, id] of queue.entries()) {
    progress = single ? "Saving…" : `Saving ${i + 1} of ${queue.length}…`;
    refresh();
    const entry = structuredClone(draft.entries.find((e) => e.id === id)),
      s = { ...draft.system };
    try {
      const png = await capture(entry, s);
      const result = await api("save", {
        entry,
        png,
        template: s.template,
        color: s.color,
      });
      const updated = result.entry;
      files[id] = { ...files[id], png: result.bytes };
      saved.set(id, updated);
      stamp(id, { version: updated.version, savedHash: updated.savedHash });
      messages.delete(id);
    } catch (err) {
      messages.set(id, err.message);
      failures.push(err.message);
    }
  }
  if (failures.length)
    batchError =
      failures.length +
      " of " +
      queue.length +
      " couldn’t be saved: " +
      failures[0];
  progress = "";
  refresh();
};
const resize = new ResizeObserver((items) => {
  for (const { target, contentRect } of items)
    target.firstChild.style.transform =
      "scale(" + contentRect.width / 1200 + ")";
});
function stage(parent, e, s) {
  const outer = el(parent, "div", "", "stage"),
    parts = frame(e, s);
  // Keep the high-resolution PNG for capture and reduced motion.
  if (parts.holder && e.image?.src === "og/sources/home-controls.png") {
    const img = parts.holder.querySelector("img");
    const picture = el(parts.holder, "picture");
    const source = el(picture, "source");
    source.media = "(prefers-reduced-motion: no-preference)";
    source.srcset = "/og/home-controls.webp";
    picture.append(img);
  }
  outer.append(parts.root);
  resize.observe(outer);
  return { ...parts, outer };
}
function card(e, s, label, action, current) {
  const fig = el(section, "figure");
  const { outer } = stage(fig, e, s);
  const caption = el(fig, "figcaption");
  el(caption, "span", label, "truncate");
  const hit = button(fig, "", action, "cover");
  hit.setAttribute(
    "aria-label",
    current === undefined
      ? "Edit " + label
      : current
        ? label + ", the current template"
        : "Use " + label + " for every page",
  );
  if (current === undefined) {
    if (e.video) el(caption, "span", "Video");
    caption.dataset.status = e.id;
  } else {
    hit.setAttribute("aria-pressed", current);
    if (current) outer.classList.add("current");
  }
  return caption;
}
function gallery() {
  const s = draft.system,
    e = draft.entries.find(
      (e) => layout(e) === "type-and-image" && e.image?.src,
    ) ??
      draft.entries[0] ?? {
        title: "Your page title",
        theme: "light",
        image: null,
      };
  for (const [template, { label, uses }] of Object.entries(templates)) {
    const current = s.template === template;
    const caption = card(
      e,
      { ...s, template },
      label,
      () => change(s, { template }),
      current,
    );
    if (uses.color) {
      const pill = el(caption, "label", "", "pill color"),
        dot = el(pill, "b"),
        hex = el(pill, "span", s.color.toUpperCase() + " ⌄"),
        input = el(pill, "input");
      dot.style.background = s.color;
      input.type = "color";
      input.value = s.color;
      input.setAttribute("aria-label", label + " background color");
      input.oninput = () => {
        change(s, { color: input.value }, "color", false);
        dot.style.background = input.value;
        hex.textContent = input.value.toUpperCase() + " ⌄";
        caption.previousElementSibling.firstChild.replaceWith(
          frame(e, { ...s, template }).root,
        );
        resize.unobserve(caption.previousElementSibling);
        resize.observe(caption.previousElementSibling);
      };
    }
    if (current) el(caption, "span", "Current");
  }
  const fig = el(section, "figure"),
    box = el(fig, "div", "", "prompt");
  box.append(
    "I want a new share image template for this site.\n\nWhat I want: ",
  );
  el(
    box,
    "mark",
    "[Describe it: where the title and image go, the colors, the type, anything else.]",
  );
  box.append(
    "\n\nRead the comment at the top of og/templates.mjs first. It explains how templates work and the rules to keep. Add mine there as a new template, and don't change the existing ones. It will appear in the Template gallery of the Link Previews tool.",
  );
  const prompt = box.textContent;
  box.append("\n\n");
  const copy = button(box, "Copy prompt", async () => {
    try {
      await navigator.clipboard.writeText(prompt);
    } catch {
      const field = el(box, "textarea", prompt);
      field.select();
      document.execCommand("copy");
      field.remove();
    }
    copy.textContent = "Copied";
    setTimeout(() => (copy.textContent = "Copy prompt"), 1600);
  });
  el(fig, "figcaption", "Make your own");
}
function segments(parent, name, options, value, onSelect) {
  const group = aria(el(parent, "div", "", "segments"), "radiogroup", name);
  const items = Object.entries(options);
  items.forEach(([key, label], i) => {
    const b = aria(
      button(
        group,
        label,
        () => {
          onSelect(key);
          document
            .querySelector(`[aria-label="${name}"] [aria-checked=true]`)
            ?.focus();
        },
        "",
      ),
      "radio",
      label,
    );
    b.tabIndex = key === value ? 0 : -1;
    b.setAttribute("aria-checked", key === value);
    b.onkeydown = (ev) => {
      const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[
        ev.key
      ];
      if (d) {
        ev.preventDefault();
        group.children[(i + d + items.length) % items.length].click();
      }
    };
  });
}
function crop(e, { holder, box }) {
  const img = holder.querySelector("img");
  aria(
    holder,
    "group",
    "Image crop. Drag or use the arrow keys to move the image.",
  );
  holder.tabIndex = 0;
  function move(start, dx, dy, key) {
    const scale =
      Math.max(box.width / img.naturalWidth, box.height / img.naturalHeight) *
      (e.image.zoom ?? 1);
    const shift = (v, d, slack) =>
      slack > 0.5
        ? Math.round(1000 * Math.min(1, Math.max(0, v - d / slack))) / 1000
        : v;
    const focus = {
      x: shift(start.x, dx, img.naturalWidth * scale - box.width),
      y: shift(start.y, dy, img.naturalHeight * scale - box.height),
    };
    change(e, { image: { ...e.image, focus } }, key + e.id, false);
    img.style.objectPosition = img.style.transformOrigin =
      focus.x * 100 + "% " + focus.y * 100 + "%";
  }
  holder.onpointerdown = (ev) => {
    if (ev.button !== 0) return;
    holder.focus();
    holder.setPointerCapture(ev.pointerId);
    const scale = holder.getBoundingClientRect().width / box.width,
      start = e.image.focus;
    holder.onpointermove = (p) =>
      move(
        start,
        (p.clientX - ev.clientX) / scale,
        (p.clientY - ev.clientY) / scale,
        "drag" + ev.timeStamp,
      );
    holder.onlostpointercapture = () => (holder.onpointermove = null);
  };
  holder.onkeydown = (ev) => {
    const delta = {
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
      ArrowUp: [0, -1],
      ArrowDown: [0, 1],
    }[ev.key];
    if (delta) {
      ev.preventDefault();
      const n = ev.shiftKey ? 50 : 10;
      move(e.image.focus, delta[0] * n, delta[1] * n, "nudge");
    }
  };
}
function fileInput(parent, accept, label, fn) {
  const input = el(parent, "input");
  input.hidden = true;
  input.type = "file";
  input.accept = accept;
  input.setAttribute("aria-label", label);
  input.onchange = () => {
    if (input.files[0]) fn(input.files[0]);
    input.value = "";
  };
  return input;
}
const single = (src) => ({ src, focus: { x: 0.5, y: 0.5 } });
function choose(e, image) {
  const mode =
    layout(e) === "type-only"
      ? templates[draft.system.template].uses.image
        ? "type-and-image"
        : "image-only"
      : layout(e);
  change(e, { image, layout: mode });
}
function picker(parent, e, upload) {
  const src = e.image?.src ?? e.image?.sheet?.[0],
    name = e.image?.sheet
      ? "Sheet of " + e.image.sheet.length
      : (src?.split("/").pop() ?? "Choose image");
  const b = button(parent, "", open, "pill picker");
  if (src) el(b, "img").src = sourceURL(src);
  el(b, "span", name, "truncate");
  b.append("⌄");
  b.setAttribute("aria-label", "Image source: " + name);
  b.setAttribute("aria-haspopup", "listbox");
  b.setAttribute("aria-expanded", "false");
  function open() {
    const popup = el(parent, "div", "", "popup");
    b.setAttribute("aria-expanded", "true");
    const controller = new AbortController();
    function close(focus = true) {
      controller.abort();
      popup.remove();
      b.setAttribute("aria-expanded", "false");
      if (focus) b.focus();
    }
    document.addEventListener(
      "pointerdown",
      (ev) => {
        if (!popup.contains(ev.target)) close(false);
      },
      { signal: controller.signal },
    );
    document.addEventListener(
      "keydown",
      (ev) => {
        if (ev.key === "Escape") close();
      },
      { signal: controller.signal },
    );
    const list = aria(el(popup, "div"), "listbox", "Image source");
    function option(label, image, selected) {
      const opt = aria(
        button(
          list,
          "",
          () => {
            close();
            if (!selected) choose(e, image);
            $(".picker")?.focus();
          },
          "",
        ),
        "option",
        label,
      );
      opt.setAttribute("aria-selected", selected);
      const thumb = el(opt, "img");
      thumb.loading = "lazy";
      thumb.src = sourceURL(image.src ?? image.sheet[0]);
      opt.append(label);
    }
    const sheet = sheets.get(e.id);
    if (sheet)
      option("Sheet of " + sheet.sheet.length, sheet, !!e.image?.sheet);
    for (const item of sources)
      option(item.label, single(item.src), item.src === e.image?.src);
    const input = fileInput(
      popup,
      "image/png,image/jpeg,image/webp",
      "Image file",
      (file) => {
        close();
        upload(file);
      },
    );
    button(popup, "Upload", () => input.click());
    el(popup, "span", " PNG, JPEG or WebP, up to 10 MB", "note");
    const rect = b.getBoundingClientRect();
    popup.style.left =
      Math.max(8, Math.min(rect.left, innerWidth - popup.offsetWidth - 12)) +
      "px";
    popup.style.top = Math.max(8, rect.top - popup.offsetHeight - 8) + "px";
    (list.querySelector("[aria-selected=true]") ?? list.firstChild)?.focus();
  }
}
const size = (n) => (n / 1e6).toFixed(n < 1e5 ? 2 : 1) + " MB";
async function sendVideo(id, file) {
  if (!file) return api("video", { id, remove: true });
  if (file.size > 8 * 1024 ** 2)
    throw new UploadSizeError({
      bytes: file.size,
      message:
        "Videos can be up to 8.4 MB. This one is " + size(file.size) + ".",
    });
  if (!isMp4(new Uint8Array(await file.slice(0, 12).arrayBuffer())))
    throw new InvalidVideoError({
      message:
        "That isn’t an MP4 video. Export it as MP4 (H.264) and try again.",
    });
  const video = document.createElement("video");
  video.muted = true;
  video.preload = "metadata";
  video.src = URL.createObjectURL(file);
  try {
    await new Promise((resolve, reject) => {
      video.onloadedmetadata = resolve;
      video.onerror = () =>
        reject(
          new InvalidVideoError({
            message: "This browser can’t read that video.",
            cause: video.error,
          }),
        );
    });
    if (!video.videoWidth)
      throw new InvalidVideoError({ message: "This video has no picture." });
    return await api(
      "video?id=" +
        id +
        "&width=" +
        video.videoWidth +
        "&height=" +
        video.videoHeight,
      file,
    );
  } finally {
    URL.revokeObjectURL(video.src);
  }
}
function page(e) {
  const s = draft.system,
    { uses } = templates[s.template];
  const work = el(section, "div", "", "workspace"),
    parts = stage(work, e, s);
  const { outer, title, holder } = parts;
  const controls = el(work, "div", "", "controls"),
    alert = aria(el(work, "div", "", "note"), "alert", "Title fit");
  const check = (valid) => {
    alert.hidden = valid;
    alert.textContent = valid
      ? ""
      : "The title doesn’t fit, even at 40px. Shorten it or break it differently.";
  };
  check(parts.valid);
  if (title) {
    title.contentEditable = "plaintext-only";
    aria(title, "textbox", "Title");
    title.setAttribute("aria-multiline", true);
    title.spellcheck = false;
    title.onkeydown = (ev) => {
      if (ev.key === "Enter") {
        ev.preventDefault();
        document.execCommand("insertText", false, "\n");
      }
    };
    title.onpaste = (ev) => {
      ev.preventDefault();
      document.execCommand(
        "insertText",
        false,
        ev.clipboardData
          .getData("text/plain")
          .replace(/\r\n?/g, "\n")
          .replaceAll("\u00a0", " "),
      );
    };
    title.ondrop = (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
    };
    title.oninput = () => {
      const text = title.innerText
        .replaceAll("\u00a0", " ")
        .replace(/\r\n?/g, "\n");
      if (e.title.split("\n").length !== text.split("\n").length && past.length)
        past.at(-1).key = "";
      change(e, { title: text }, "title" + e.id, false);
      check(fit(title, s));
    };
  }
  if (holder && e.image.src) crop(e, parts);
  const mode = layout(e),
    visible = mode === "type-and-image" && !uses.image ? "type-only" : mode;
  if (uses.theme && mode !== "image-only")
    segments(
      controls,
      "Theme",
      { light: "Light", dark: "Dark" },
      e.theme,
      (theme) => change(e, { theme }),
    );
  segments(
    controls,
    "Layout",
    {
      "type-only": "Text",
      ...(uses.image ? { "type-and-image": "Text & Image" } : {}),
      "image-only": "Image",
    },
    visible,
    (layout) => {
      const image =
        e.image ??
        sheets.get(e.id) ??
        (sources.length ? single(sources[0].src) : null);
      if (layout !== "type-only" && !image) {
        picker(controls, e, upload);
        $(".picker").click();
        return;
      }
      change(e, { layout, image });
    },
  );
  let busy = false;
  async function upload(file) {
    if (busy) return;
    busy = true;
    const video =
      !file ||
      file.type.startsWith("video/") ||
      /\.(mp4|m4v|mov|webm)$/i.test(file.name);
    messages.set(e.id, video ? "Updating video…" : "Uploading…");
    refresh();
    try {
      if (video) {
        if (!saved.has(e.id))
          throw new UnsavedPreviewError({
            id: e.id,
            message: "Save this page’s image before adding a video.",
          });
        const result = await sendVideo(e.id, file);
        files[e.id].video = result.bytes ?? 0;
        saved.get(e.id).video = result.video;
        stamp(e.id, { video: result.video });
        messages.set(
          e.id,
          result.kept
            ? "Video removed. The file is still at " + result.kept + "."
            : "",
        );
        if (view === e.id) render();
      } else {
        if (file.size > 10 * 1024 ** 2)
          throw new UploadSizeError({
            bytes: file.size,
            message: "Images can be up to 10 MB.",
          });
        const { source } = await api("upload", {
          name: file.name,
          data: await dataURL(file),
        });
        sources.push(source);
        sources.sort((a, b) => a.label.localeCompare(b.label));
        messages.delete(e.id);
        choose(
          draft.entries.find((item) => item.id === e.id),
          single(source.src),
        );
      }
    } catch (err) {
      messages.set(e.id, err.message);
    } finally {
      busy = false;
      refresh();
    }
  }
  outer.ondragover = (ev) => {
    ev.preventDefault();
    outer.classList.add("drag");
  };
  outer.ondragleave = () => outer.classList.remove("drag");
  outer.ondrop = (ev) => {
    ev.preventDefault();
    outer.classList.remove("drag");
    if (ev.dataTransfer.files.length) upload(ev.dataTransfer.files[0]);
  };
  if (visible !== "type-only") picker(controls, e, upload);
  if (saved.has(e.id)) {
    const input = fileInput(controls, "video/mp4", "Video file", upload);
    button(controls, e.video ? "Replace video" : "Add video", () =>
      input.click(),
    );
    if (e.video) {
      button(controls, "Remove video", () => upload(null));
      const clip = el(work, "div", "", "clip"),
        v = el(clip, "video"),
        info = el(clip, "div");
      v.muted = v.loop = v.playsInline = true;
      v.autoplay = !matchMedia("(prefers-reduced-motion: reduce)").matches;
      v.controls = !v.autoplay;
      v.setAttribute("aria-label", "Video preview");
      v.src = e.video.src.slice(6) + "?v=" + e.video.version;
      const bytes = files[e.id].video,
        total = bytes + files[e.id].png;
      el(
        info,
        "div",
        (bytes ? size(bytes) : "File missing: " + e.video.src) +
          ", " +
          e.video.width +
          "×" +
          e.video.height,
      );
      el(info, "div", "Plays in Messages. Other apps show the image.");
      if (total > 1e7)
        el(
          info,
          "div",
          "The saved image and this video come to " +
            size(total) +
            ", over the 10 MB Messages loads for one link.",
        ).role = "alert";
    }
  }
}
function render() {
  if (!active() && view !== "Template") view = "All";
  history.replaceState(
    null,
    "",
    location.pathname + (view === "All" ? "" : "#" + view),
  );
  resize.disconnect();
  const top = nav.scrollTop;
  nav.replaceChildren();
  section.replaceChildren();
  function row(id, label) {
    const b = button(nav, "", () => select(id), "");
    b.setAttribute("aria-label", label);
    el(b, "span", label, "truncate");
    if (view === id) b.setAttribute("aria-current", "page");
    return b;
  }
  row("All", "All");
  row("Template", "Template");
  const groups = Object.groupBy(draft.entries, (e) => e.group);
  for (const [group, list] of Object.entries(groups)) {
    if (Object.keys(groups).length > 1) el(nav, "h2", group);
    for (const e of list) row(e.id, e.path).dataset.status = e.id;
  }
  nav.scrollTop = top;
  section.className = "";
  if (view === "Template") {
    section.className = "gallery";
    gallery();
  } else if (active()) page(active());
  else {
    section.className = "grid";
    for (const e of Object.values(groups).flat())
      card(e, draft.system, e.path, () => select(e.id));
  }
  refresh();
}
render();
