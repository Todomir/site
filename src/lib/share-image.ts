import { existsSync, openSync, readSync, closeSync } from "node:fs";
import { entries } from "../../og-images.json";

type Media = {
  alt?: string;
  video?: {
    src: string;
    type: string;
    width: number;
    height: number;
    version?: string;
  };
};

export function shareImage(path: string, site: URL) {
  const normalized = path.replace(/\/$/, "") || "/";
  const entry = entries.find((item) => item.path === normalized);
  if (!entry?.version) return;

  const src = `/og/${entry.id}.png`;
  const file = `public${src}`;
  if (!existsSync(file)) return;

  const header = Buffer.alloc(24);
  const fd = openSync(file, "r");
  try {
    readSync(fd, header, 0, header.length, 0);
  } finally {
    closeSync(fd);
  }
  const { alt, video } = entry as Media;
  return {
    url: new URL(`${src}?v=${entry.version}`, site).href,
    width: header.readUInt32BE(16),
    height: header.readUInt32BE(20),
    alt: (alt ?? entry.title).replace(/\s+/g, " "),
    video:
      video && existsSync(video.src)
        ? {
            ...video,
            url: new URL(
              video.src.slice("public".length) +
                (video.version ? `?v=${video.version}` : ""),
              site,
            ).href,
          }
        : undefined,
  };
}
