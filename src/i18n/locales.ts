export const locales = ["en", "pt-BR"] as const;

export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = "en";

export const pageRoutes = ["home", "about", "projects", "blog"] as const;

export type PageRoute = (typeof pageRoutes)[number];

export function localePath(locale: Locale): string {
  return locale === defaultLocale ? "" : locale;
}

const pagePathByLocale: Record<PageRoute, Record<Locale, string>> = {
  home: { en: "", "pt-BR": "" },
  about: { en: "about", "pt-BR": "sobre" },
  projects: { en: "projects", "pt-BR": "projetos" },
  blog: { en: "blog", "pt-BR": "blog" },
};

export type ParsedLocation =
  | { locale: Locale; kind: "page"; route: PageRoute }
  | { locale: Locale; kind: "post"; slug: string }
  | { locale: Locale; kind: "unknown" };

export function isLocale(value: string | undefined): value is Locale {
  return locales.some((locale) => locale === value);
}

export function currentLocale(value: string | undefined): Locale {
  return isLocale(value) ? value : defaultLocale;
}

export function ogLocale(locale: Locale): string {
  switch (locale) {
    case "en":
      return "en_US";
    case "pt-BR":
      return "pt_BR";
    default: {
      const exhaustive: never = locale;
      return exhaustive;
    }
  }
}

function joinPath(...parts: string[]): string {
  const joined = parts.filter(Boolean).join("/");
  return joined ? `/${joined}/` : "/";
}

export function pagePath(locale: Locale, route: PageRoute): string {
  return joinPath(localePath(locale), pagePathByLocale[route][locale]);
}

export function blogPath(locale: Locale, slug: string): string {
  return `${pagePath(locale, "blog")}${slug}/`;
}

export function stripTrailingSlash(pathname: string): string {
  if (pathname.length > 1 && pathname.endsWith("/")) {
    return pathname.slice(0, -1);
  }
  return pathname;
}

export function parseLocation(pathname: string): ParsedLocation {
  const segments = pathname.split("/").filter(Boolean);
  const locale =
    locales.find((lang) => localePath(lang) === segments[0]) ?? defaultLocale;
  if (locale !== defaultLocale) segments.shift();
  const head = segments[0] ?? "";
  const route = pageRoutes.find(
    (key) => pagePathByLocale[key][locale] === head,
  );

  if (route === "blog" && segments.length > 1) {
    return { locale, kind: "post", slug: segments.slice(1).join("/") };
  }

  if (route) {
    return { locale, kind: "page", route };
  }

  return { locale, kind: "unknown" };
}
