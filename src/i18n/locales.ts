export const locales = ["en", "pt-BR"] as const;

export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = "en";

export const pageRoutes = ["home", "about", "projects", "blog"] as const;

export type PageRoute = (typeof pageRoutes)[number];

const localePath: Record<Locale, string> = {
  en: "",
  "pt-BR": "pt-BR",
};

const pagePathByLocale: Record<PageRoute, Record<Locale, string>> = {
  home: { en: "", "pt-BR": "" },
  about: { en: "about", "pt-BR": "sobre" },
  projects: { en: "projects", "pt-BR": "projetos" },
  blog: { en: "blog", "pt-BR": "blog" },
};

const routeByPath: Record<Locale, Record<string, PageRoute>> = {
  en: { "": "home", about: "about", projects: "projects", blog: "blog" },
  "pt-BR": { "": "home", sobre: "about", projetos: "projects", blog: "blog" },
};

export type ParsedLocation =
  | { locale: Locale; kind: "page"; route: PageRoute }
  | { locale: Locale; kind: "post"; slug: string }
  | { locale: Locale; kind: "unknown" };

export function isLocale(value: string | undefined): value is Locale {
  return value === "en" || value === "pt-BR";
}

export function currentLocale(value: string | undefined): Locale {
  return isLocale(value) ? value : defaultLocale;
}

export function otherLocale(locale: Locale): Locale {
  switch (locale) {
    case "en":
      return "pt-BR";
    case "pt-BR":
      return "en";
    default: {
      const exhaustive: never = locale;
      return exhaustive;
    }
  }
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

export function htmlLang(locale: Locale): string {
  return locale;
}

function prefix(locale: Locale): string {
  const path = localePath[locale];
  return path ? `/${path}` : "";
}

function joinPath(...parts: string[]): string {
  const joined = parts.filter(Boolean).join("/");
  return joined ? `/${joined}` : "/";
}

export function pagePath(locale: Locale, route: PageRoute): string {
  return joinPath(prefix(locale).slice(1), pagePathByLocale[route][locale]);
}

export function blogPath(locale: Locale, slug: string): string {
  return `${pagePath(locale, "blog")}/${slug}`;
}

export function stripTrailingSlash(pathname: string): string {
  if (pathname.length > 1 && pathname.endsWith("/")) {
    return pathname.slice(0, -1);
  }
  return pathname;
}

export function parseLocation(pathname: string): ParsedLocation {
  const path = stripTrailingSlash(pathname);
  let locale: Locale = defaultLocale;
  let rest = path;

  const ptPrefix = prefix("pt-BR");
  if (path === ptPrefix || path.startsWith(`${ptPrefix}/`)) {
    locale = "pt-BR";
    rest = path.slice(ptPrefix.length) || "/";
  }

  const segments = rest.replace(/^\//, "").split("/").filter(Boolean);
  const head = segments[0] ?? "";
  const route = routeByPath[locale][head];

  if (route === "blog" && segments.length > 1) {
    return { locale, kind: "post", slug: segments.slice(1).join("/") };
  }

  if (route) {
    return { locale, kind: "page", route };
  }

  return { locale, kind: "unknown" };
}
