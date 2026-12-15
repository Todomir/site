import { requireSite } from "@/lib/site";
import type { APIRoute } from "astro";

export const GET: APIRoute = ({ site: configuredSite }) => {
  const site = requireSite(configuredSite);
  const sitemap = new URL("/sitemap-index.xml", site);
  return new Response(`User-agent: *\nAllow: /\n\nSitemap: ${sitemap}\n`);
};
