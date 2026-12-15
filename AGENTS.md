## Share images

Every public page has a static share image.

- Keep `og-images.json` in sync with both locales. Add each public page with a stable lowercase path-based ID, its case-sensitive path, title, group and artwork copied into `og/sources/`. Skip redirects and error pages. Keep the ID when moving a page and remove the entry when deleting it.
- Open http://localhost:4321/link-previews during development. Check the crop and save after adding a page or changing its title or artwork. Confirm `public/og/<id>.png` exists before reporting completion.
- Use the shared layout in `src/layout/base.astro`, which renders `src/components/metadata.astro`. Its helper in `src/lib/metadata.ts` calls `shareImage(path, site)` for Open Graph and Twitter metadata.
