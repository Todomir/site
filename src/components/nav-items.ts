import type { Locale, PageRoute } from "@/i18n";
import { pagePath, ui } from "@/i18n";

export type NavItem = {
  id: PageRoute;
  href: string;
  label: string;
  /** Inner markup for a 24x24 icon. Fill comes from the wrapper. */
  icon: string;
};

const navIcons: Record<PageRoute, string> = {
  home: `<path d="M2.75 9.5Q2.75 8.75 3.5 8.2L10.25 3.375Q12 2.125 13.75 3.375L20.5 8.2Q21.25 8.75 21.25 9.5Q21.25 10.5 20 10.75V17.5A3.5 3.5 0 0 1 16.5 21H15.5Q14.5 21 14.5 20V15A2.5 2.5 0 0 0 9.5 15V20Q9.5 21 8.5 21H7.5A3.5 3.5 0 0 1 4 17.5V10.75Q2.75 10.5 2.75 9.5Z"/>`,
  about: `<circle cx="12" cy="6.5" r="4.875"/><path d="M12 13.25C6.75 13.25 2.75 16.25 2.75 19.5Q2.75 22 5.75 22H18.25Q21.25 22 21.25 19.5C21.25 16.25 17.25 13.25 12 13.25Z"/>`,
  projects: `<path d="M2.25 7A3 3 0 0 1 5.25 4H8.5Q9.75 4 10.5 5L10.875 5.5Q11.625 6.5 12.875 6.5H18.75Q20.75 6.5 21.5 8.5H6.5A1 1 0 0 0 6.5 10.5H20.75Q21.75 10.5 21.75 11.5V17A3 3 0 0 1 18.75 20H5.25A3 3 0 0 1 2.25 17Z"/>`,
  blog: `<path d="M11.75 5.75Q15.125 9.125 18.5 12L10 20.5Q9.5 21 8.5 21.125L3.75 21.75Q2 22 2.25 20.25L2.875 15.5Q3 14.5 3.5 14ZM13.25 4.25L13.75 3.75A4.596 4.596 0 0 1 20.25 10.25L19.75 10.75Z"/>`,
};

const navOrder: PageRoute[] = ["home", "about", "projects", "blog"];

export function navItemsFor(locale: Locale): NavItem[] {
  const labels = ui(locale).chrome.nav;
  return navOrder.map((id) => ({
    id,
    href: pagePath(locale, id),
    label: labels[id],
    icon: navIcons[id],
  }));
}
