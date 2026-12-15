import { TaggedError } from "./tagged-error";

export const author = "Abner Rodrigues";

export class MissingSiteUrlError extends TaggedError("MissingSiteUrlError") {
  get message() {
    return "Set Astro's site URL to generate absolute metadata.";
  }
}

export function requireSite(site: URL | undefined): URL {
  if (!site) throw new MissingSiteUrlError();
  return site;
}
