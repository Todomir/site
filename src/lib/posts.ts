import { TaggedError } from "./tagged-error";
import { compareContentDates } from "./date";
import { getCollection, type CollectionEntry } from "astro:content";
import {
  blogPath,
  isLocale,
  locales,
  pagePath,
  parseLocation,
  type Locale,
} from "@/i18n";

export type Post = CollectionEntry<"posts">;

export type BlogPageProps =
  | { kind: "post"; post: Post }
  | { kind: "redirect"; localPostPath: string };

type BlogSlugPath = {
  params: { slug: string };
  props: BlogPageProps;
};

export class InvalidPostLocaleError extends TaggedError(
  "InvalidPostLocaleError",
)<{ postId: string }> {
  get message() {
    return `Post ${this.postId} is not under a locale folder`;
  }
}

export class MissingPostSlugError extends TaggedError("MissingPostSlugError")<{
  postId: string;
}> {
  get message() {
    return `Post ${this.postId} is missing a slug`;
  }
}

export function postLocale(post: Post): Locale {
  const [locale] = post.id.split("/");
  if (!isLocale(locale)) {
    throw new InvalidPostLocaleError({ postId: post.id });
  }
  return locale;
}

export function postSlug(post: Post): string {
  const [, ...rest] = post.id.split("/");
  const slug = rest.join("/");
  if (!slug) {
    throw new MissingPostSlugError({ postId: post.id });
  }
  return slug;
}

/** Drafts show up in development and stay out of production builds. */
function fetchPosts(): Promise<Post[]> {
  return getCollection("posts", ({ data }) => import.meta.env.DEV || !data.draft);
}

export async function fetchPostsForLocale(locale: Locale): Promise<Post[]> {
  return (await fetchPosts())
    .filter((post) => postLocale(post) === locale)
    .sort((a, b) => compareContentDates(a.data.date, b.data.date));
}

function translatedPost(
  posts: Post[],
  source: Post,
  locale: Locale,
): Post | undefined {
  return posts.find(
    (post) => post.data.id === source.data.id && postLocale(post) === locale,
  );
}

function pathByLocale(
  pathForLocale: (locale: Locale) => string,
): Record<Locale, string> {
  return Object.fromEntries(
    locales.map((locale) => [locale, pathForLocale(locale)]),
  ) as Record<Locale, string>;
}

function getLocaleHrefsFromPosts(
  pathname: string,
  posts: Post[],
): Record<Locale, string> {
  const location = parseLocation(pathname);

  switch (location.kind) {
    case "page":
      return pathByLocale((locale) => pagePath(locale, location.route));
    case "post": {
      const postAtPath = posts.find(
        (post) =>
          postLocale(post) === location.locale &&
          postSlug(post) === location.slug,
      );
      return pathByLocale((locale) => {
        const postInLocale = postAtPath
          ? translatedPost(posts, postAtPath, locale)
          : undefined;
        return postInLocale
          ? blogPath(locale, postSlug(postInLocale))
          : pagePath(locale, "blog");
      });
    }
    case "unknown":
      return pathByLocale((locale) => pagePath(locale, "home"));
    default: {
      const exhaustive: never = location;
      return exhaustive;
    }
  }
}

export async function fetchLocaleHrefs(
  pathname: string,
): Promise<Record<Locale, string>> {
  return getLocaleHrefsFromPosts(pathname, await fetchPosts());
}

export function getBlogStaticPaths(locale: Locale) {
  return async (): Promise<BlogSlugPath[]> => {
    const posts = await fetchPosts();
    const postsInLocale = posts.filter((post) => postLocale(post) === locale);
    const postsInOtherLocales = posts.filter(
      (post) => postLocale(post) !== locale,
    );

    const paths: BlogSlugPath[] = postsInLocale.map((post) => ({
      params: { slug: postSlug(post) },
      props: { kind: "post", post },
    }));

    for (const postInOtherLocale of postsInOtherLocales) {
      const postInThisLocale = translatedPost(
        postsInLocale,
        postInOtherLocale,
        locale,
      );
      if (!postInThisLocale) continue;

      const slugInOtherLocale = postSlug(postInOtherLocale);
      const slugInThisLocale = postSlug(postInThisLocale);
      if (slugInOtherLocale === slugInThisLocale) continue;

      paths.push({
        params: { slug: slugInOtherLocale },
        props: {
          kind: "redirect",
          localPostPath: blogPath(locale, slugInThisLocale),
        },
      });
    }

    return paths;
  };
}
