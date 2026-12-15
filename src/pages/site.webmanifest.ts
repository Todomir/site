import type { APIRoute } from "astro";
import { dimensions, manifestSizes } from "@/lib/icons";
import { author, requireSite } from "@/lib/site";

export const GET: APIRoute = ({ site: configuredSite }) => {
  const site = requireSite(configuredSite);
  const manifest = {
    name: `${author} — ${site.hostname}`,
    short_name: site.hostname,
    display: "browser",
    icons: manifestSizes.map((size) => ({
      src: `/icon-${size}.png`,
      sizes: dimensions(size),
      type: "image/png",
    })),
  };
  return new Response(JSON.stringify(manifest), {
    headers: { "Content-Type": "application/manifest+json" },
  });
};
