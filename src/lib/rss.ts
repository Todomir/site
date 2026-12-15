import { requireSite } from "./site";
import type { APIRoute } from "astro";
import { blogPath, pagePath, ui, type Locale } from "@/i18n";
import { fetchPostsForLocale, postSlug } from "./posts";

function xml(text: string) {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

export function blogFeed(locale: Locale): APIRoute {
  return async ({ site: configuredSite }) => {
    const site = requireSite(configuredSite);
    const blog = ui(locale).blog;
    const posts = await fetchPostsForLocale(locale);
    const items = posts.map((post) => {
      const { title, description, date } = post.data;
      const link = xml(new URL(blogPath(locale, postSlug(post)), site).href);
      return `<item>
        <title>${xml(title)}</title>
        <link>${link}</link>
        <guid>${link}</guid>
        <description>${xml(description)}</description>
        ${date.length === 10 ? `<pubDate>${new Date(date).toUTCString()}</pubDate>` : ""}
      </item>`;
    });
    const feed = `<?xml version="1.0" encoding="UTF-8"?>
    <rss version="2.0">
      <channel>
        <title>${xml(blog.title)}</title>
        <link>${new URL(pagePath(locale, "blog"), site).href}</link>
        <description>${xml(blog.metaDescription)}</description>
        <language>${locale}</language>
        ${items.join("\n")}
      </channel>
    </rss>`;
    return new Response(feed, {
      headers: { "Content-Type": "application/rss+xml; charset=utf-8" },
    });
  };
}
