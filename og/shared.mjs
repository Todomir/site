export const templates = {
  plate: { label: "Plate", uses: { theme: true, image: true, color: false } },
  poster: {
    label: "Poster",
    uses: { theme: false, image: false, color: true },
  },
  inset: { label: "Inset", uses: { theme: true, image: true, color: false } },
};
export const layout = (e) =>
  e.layout ?? (e.image ? "type-and-image" : "type-only");
export const fitsFrame = (w, h) =>
  w > 0 &&
  h > 0 &&
  w <= 2400 &&
  h <= 1260 &&
  Math.abs(((w / h) * 630) / 1200 - 1) <= 0.01;
export const canonical = (value) =>
  JSON.stringify(value, (_, v) =>
    v && typeof v === "object" && !Array.isArray(v)
      ? Object.fromEntries(
          Object.keys(v)
            .sort()
            .map((k) => [k, v[k]]),
        )
      : v,
  );
export function definition(entry, system) {
  const { title, theme, image, alt } = entry,
    mode = layout(entry);
  const drawn = {
    title,
    layout: mode,
    alt,
    image: mode === "type-only" ? null : image,
  };
  if (mode !== "image-only") {
    drawn.theme = theme;
    drawn.system = { ...system };
    if (!templates[system.template].uses.color) delete drawn.system.color;
  }
  let hash = 0x811c9dc5;
  const text = canonical(drawn);
  for (let i = 0; i < text.length; i++)
    hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193);
  return (hash >>> 0).toString(16).padStart(8, "0");
}
export const isMp4 = (bytes) =>
  /^....ftyp(isom|iso[2-6]|mp4[12]|avc1|M4V |mmp4|MSNV|dash)/s.test(
    String.fromCharCode(...bytes.subarray(0, 12)),
  );
