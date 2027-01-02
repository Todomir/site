// @ts-check
import { existsSync } from 'node:fs';
import { defineConfig, fontProviders } from 'astro/config';

import { defaultLocale, locales, localePath, parseLocation } from './src/i18n/locales.ts';
import linkPreviews from './og/server.mjs';
import tailwindcss from '@tailwindcss/vite';

import cloudflare from '@astrojs/cloudflare';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';

// https://astro.build/config
export default defineConfig({
  site: 'https://abn.ooo',
  devToolbar: { enabled: false },

  adapter: cloudflare({
    // Share images and the sitemap read files from the repository.
    prerenderEnvironment: 'node',
    // Every page is prerendered, so Sharp keeps doing the work at build time.
    imageService: 'compile',
  }),
  // Nothing here uses sessions, and leaving them on provisions a KV namespace.
  session: false,

  // `src/lib/page-store.ts` keeps the pages instead.
  prefetch: false,

  i18n: {
    defaultLocale,
    locales: locales.map(locale => locale === defaultLocale
      ? locale
      : { path: localePath(locale), codes: [locale] }),
    routing: {
      prefixDefaultLocale: false,
    },
  },

  // v7 defaults this to `jsx`, which strips spaces around inline markup
  // the way JSX does — so `at <a>Topsort</a>` and `tactile </span> front-end`
  // render as one word. `true` is the older HTML-aware minify: collapse
  // runs of whitespace, keep the one space that words need.
  compressHTML: true,

  image: {
    // Markdown images have no call site to hang `widths`/`sizes` off, so the
    // default layout is what gives them a srcset instead of one full-size file.
    layout: 'constrained',
  },

  markdown: {
    shikiConfig: {
      // Both passes are baked into the markup as custom properties, so the
      // block follows the scheme without a client-side rehighlight. Neither is
      // the "default": `defaultColor: false` keeps Shiki from writing an inline
      // `color`, which is what lets `prose` pick between the two with
      // `light-dark()` instead of overriding one with the other.
      themes: {
        light: 'github-light',
        dark: 'github-dark',
      },
      defaultColor: false,
      wrap: false,
    },
  },

  fonts: [
    {
      provider: fontProviders.local(),
      name: 'Kecal',
      cssVariable: '--font-kecal',
      // Drawn in `src/styles/font-fallbacks.css`. Astro's own fallback has one
      // size for every weight and only knows Arial.
      fallbacks: ['Kecal Arial', 'Kecal Roboto', 'sans-serif'],
      optimizedFallbacks: false,
      options: {
        variants: [
          {
            src: ['./src/assets/fonts/Kecal.woff2'],
            display: 'optional',
            weight: '400 700',
            style: 'normal',
          },
          // Kecal has no italic, so Recursive draws it at the same size.
          {
            src: ['./src/assets/fonts/Recursive-Italic.woff2'],
            weight: '400 500',
            style: 'italic',
          },
        ],
      },
    },
    {
      provider: fontProviders.local(),
      name: 'Recursive Mono',
      cssVariable: '--font-recursive-mono',
      fallbacks: ['Recursive Mono Menlo', 'Recursive Mono Consolas', 'monospace'],
      optimizedFallbacks: false,
      options: {
        variants: [
          {
            src: ['./src/assets/fonts/Recursive-Mono.woff2'],
            weight: 400,
            style: 'normal',
          },
        ],
      },
    },
  ],

  vite: {
    plugins: [tailwindcss(), linkPreviews()]
  },

  integrations: [
    mdx(),
    sitemap({
      // The router also emits redirects for slugs in the other language.
      filter(page) {
        const post = parseLocation(new URL(page).pathname);
        if (post.kind !== 'post') return true;
        return ['md', 'mdx'].some(ext =>
          existsSync(new URL(`./src/content/posts/${post.locale}/${post.slug}/index.${ext}`, import.meta.url))
        );
      },
    }),
  ],
});
