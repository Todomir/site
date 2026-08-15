import { getCollection, type CollectionEntry } from "astro:content";
import type { GetStaticPaths } from "astro";
import {
  blogPath,
  isLocale,
  locales,
  pagePath,
  parseLocation,
  type Locale,
} from "../i18n";

export function postLocale(post: CollectionEntry<"posts">): Locale {
  const [locale] = post.id.split("/");
  if (!isLocale(locale)) {
    throw new Error(`Post ${post.id} is not under a locale folder`);
  }
  return locale;
}

export function postSlug(post: CollectionEntry<"posts">): string {
  const [, ...rest] = post.id.split("/");
  const slug = rest.join("/");
  if (!slug) {
    throw new Error(`Post ${post.id} is missing a slug`);
  }
  return slug;
}

export async function postsForLocale(
  locale: Locale,
): Promise<CollectionEntry<"posts">[]> {
  return (await getCollection("posts")).filter(
    (post) => postLocale(post) === locale,
  );
}

export function localeHrefsFromPosts(
  pathname: string,
  posts: CollectionEntry<"posts">[],
): Record<Locale, string> {
  const parsed = parseLocation(pathname);

  switch (parsed.kind) {
    case "page":
      return Object.fromEntries(
        locales.map((locale) => [locale, pagePath(locale, parsed.route)]),
      ) as Record<Locale, string>;
    case "post": {
      const current = posts.find(
        (post) =>
          postLocale(post) === parsed.locale && postSlug(post) === parsed.slug,
      );
      return Object.fromEntries(
        locales.map((locale) => {
          const pair = current
            ? posts.find(
                (post) =>
                  post.data.id === current.data.id && postLocale(post) === locale,
              )
            : undefined;
          return [
            locale,
            pair ? blogPath(locale, postSlug(pair)) : pagePath(locale, "blog"),
          ];
        }),
      ) as Record<Locale, string>;
    }
    case "unknown":
      return Object.fromEntries(
        locales.map((locale) => [locale, pagePath(locale, "home")]),
      ) as Record<Locale, string>;
    default: {
      const exhaustive: never = parsed;
      return exhaustive;
    }
  }
}

export async function localeHrefs(
  pathname: string,
): Promise<Record<Locale, string>> {
  return localeHrefsFromPosts(pathname, await getCollection("posts"));
}

type BlogPostProps =
  | { post: CollectionEntry<"posts">; redirectTo?: undefined }
  | { post?: undefined; redirectTo: string };

export function getBlogStaticPaths(
  locale: Locale,
): GetStaticPaths {
  return async () => {
    const posts = await getCollection("posts");
    const forLocale = posts.filter((post) => postLocale(post) === locale);
    const others = posts.filter((post) => postLocale(post) !== locale);

    const paths: {
      params: { slug: string };
      props: BlogPostProps;
    }[] = forLocale.map((post) => ({
      params: { slug: postSlug(post) },
      props: { post },
    }));

    for (const other of others) {
      const pair = forLocale.find((post) => post.data.id === other.data.id);
      if (!pair) continue;

      const foreignSlug = postSlug(other);
      const localSlug = postSlug(pair);
      if (foreignSlug === localSlug) continue;

      paths.push({
        params: { slug: foreignSlug },
        props: { redirectTo: blogPath(locale, localSlug) },
      });
    }

    return paths;
  };
}
