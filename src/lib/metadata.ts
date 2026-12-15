import { getImage } from "astro:assets";
import { author } from "./site";
import portrait from "@/assets/images/me.jpg";
import { getCollection } from "astro:content";
import {
  blogPath,
  locales,
  pagePath,
  parseLocation,
  ui,
  type Locale,
} from "@/i18n";
import { compareContentDates } from "./date";
import { fetchPostsForLocale, postSlug, type Post } from "./posts";
import { shareImage } from "./share-image";

export type PageMetadata = {
  title: string;
  description: string;
  post?: Post;
  noindex?: boolean;
};

export type LocalizedMetadata = PageMetadata & {
  locale: Locale;
  localeHrefs: Record<Locale, string>;
};

export async function metadataFor(site: URL, props: LocalizedMetadata) {
  const { title, description, locale, localeHrefs, post } = props;
  const absolute = (path: string) => new URL(path, site).href;
  const path = localeHrefs[locale];
  const canonical = absolute(path);
  let image = shareImage(path, site);
  if (!image && post) {
    const { src, alt } = post.data.thumbnail;
    const width = Math.min(
      1200,
      src.width,
      Math.floor((src.height * 1200) / 630),
    );
    const height = Math.round((width * 630) / 1200);
    const preview = await getImage({
      src,
      width,
      height,
      fit: "cover",
      format: "png",
    });
    image = {
      url: absolute(preview.src),
      width,
      height,
      alt,
      video: undefined,
    };
  }
  const profile = absolute(pagePath(locale, "about"));
  const location = parseLocation(path);
  const route = location.kind === "page" ? location.route : "post";
  // Only advertise translations that actually exist.
  const alternates = locales
    .filter((lang) => !post || parseLocation(localeHrefs[lang]).kind === "post")
    .map((lang) => ({ lang, href: absolute(localeHrefs[lang]) }));

  const currentJob = (await getCollection("work"))
    .filter(({ data }) => !data.end)
    .sort((a, b) => compareContentDates(a.data.start, b.data.start))[0]?.data;
  const person = {
    "@type": "Person",
    "@id": absolute("/#person"),
    name: author,
    url: profile,
    image:
      route === "about"
        ? absolute(
            (await getImage({ src: portrait, width: 512, format: "webp" })).src,
          )
        : undefined,
    jobTitle: currentJob?.role[locale],
    worksFor: currentJob && {
      "@type": "Organization",
      name: currentJob.company,
      url: currentJob.url,
    },
  };
  const website = {
    "@type": "WebSite",
    "@id": absolute("/#website"),
    url: site.href,
    name: site.hostname,
    inLanguage: locales,
    publisher: { "@id": person["@id"] },
  };
  const pageId = canonical + "#webpage";
  const published = post?.data.date.length === 10 ? post.data.date : undefined;
  const graph: object[] = [website, person];
  let mainEntity;
  if (post) {
    mainEntity = { "@id": canonical + "#article" };
    graph.push({
      ...mainEntity,
      "@type": "BlogPosting",
      mainEntityOfPage: { "@id": pageId },
      url: canonical,
      headline: title,
      description,
      inLanguage: locale,
      author: { "@id": person["@id"] },
      datePublished: published,
      image: absolute(
        (await getImage({ src: post.data.thumbnail.src, format: "webp" })).src,
      ),
      keywords: post.data.tags,
    });
  } else if (route === "about" || route === "home") {
    mainEntity = { "@id": person["@id"] };
  } else if (route === "blog" || route === "projects") {
    const items =
      route === "blog"
        ? (await fetchPostsForLocale(locale)).map((entry) => ({
            "@type": "WebPage",
            name: entry.data.title,
            url: absolute(blogPath(locale, postSlug(entry))),
          }))
        : (await getCollection("projects"))
            .sort((a, b) => compareContentDates(a.data.date, b.data.date))
            .map(({ data }) => ({
              "@type": "CreativeWork",
              name: data.title[locale],
              description: data.description[locale],
              url: data.url,
            }));
    mainEntity = {
      "@type": "ItemList",
      itemListElement: items.map((item, index) => ({
        "@type": "ListItem",
        position: index + 1,
        item,
      })),
    };
  }

  const crumbs = [
    {
      name: ui(locale).chrome.nav.home,
      item: absolute(pagePath(locale, "home")),
    },
  ];
  if (post)
    crumbs.push({
      name: ui(locale).chrome.nav.blog,
      item: absolute(pagePath(locale, "blog")),
    });
  if (route !== "home")
    crumbs.push({
      name: route === "post" ? title : ui(locale).chrome.nav[route],
      item: canonical,
    });
  graph.push({
    "@type":
      route === "about"
        ? "ProfilePage"
        : route === "blog" || route === "projects"
          ? "CollectionPage"
          : "WebPage",
    "@id": pageId,
    name: title,
    url: canonical,
    description,
    inLanguage: locale,
    isPartOf: { "@id": website["@id"] },
    mainEntity,
    primaryImageOfPage: image && {
      "@type": "ImageObject",
      url: image.url,
      width: image.width,
      height: image.height,
    },
    breadcrumb:
      crumbs.length > 1
        ? {
            "@type": "BreadcrumbList",
            itemListElement: crumbs.map((crumb, index) => ({
              "@type": "ListItem",
              position: index + 1,
              ...crumb,
            })),
          }
        : undefined,
  });
  const json = JSON.stringify({
    "@context": "https://schema.org",
    "@graph": graph,
  }).replaceAll("<", "\\u003c");
  return { canonical, alternates, image, profile, published, json };
}
