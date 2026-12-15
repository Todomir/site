# Search and AI discovery for abn.ooo

Prioritize accurate translation links, crawlable articles and clear authorship. Treat training permission as a separate owner decision. The recommendations below apply to the English and Brazilian Portuguese versions of this site.

## Search metadata and discovery

1. Keep [the shared head component](../src/components/metadata.astro) as the source of page metadata. Give each page a concise localized title consistent with its visible heading and a distinct description that summarizes the content. Google can generate a different [title link](https://developers.google.com/search/docs/appearance/title-link) or select a [query-specific snippet](https://developers.google.com/search/docs/appearance/snippet) from the page.
2. Use one absolute, [self-referencing canonical](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls) per translation. Match the final URL’s case and trailing slash across internal links, canonical, sitemap and `og:url`. Pair `/about` with `/pt-BR/sobre` using the [route map](../src/i18n/locales.ts). On both pages list both absolute URLs under `hreflang="en"` and `hreflang="pt-BR"`. Keep English as the optional `x-default` fallback. [Google’s alternate-language rules](https://developers.google.com/search/docs/specialty/international/localized-versions) require reciprocal links.
3. Pair posts by shared content ID in [the post helpers](../src/lib/posts.ts). If a translation is missing, omit that alternate. The language switcher’s blog-index fallback is unrelated to the article. Inspect [Astro’s generated sitemap](../astro.config.mjs) for incorrect pairs where slugs differ. Prefer HTML alone for [language annotations](https://developers.google.com/search/docs/specialty/international/localized-versions) if the sitemap cannot reproduce them reliably. List only [canonical, indexable URLs](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap) in the sitemap and advertise its absolute URL in `/robots.txt`.
4. Keep a stable, square favicon for the hostname. The [head component](../src/components/metadata.astro) declares ICO sizes through 48 px plus SVG and an Apple touch icon. Add a 96×96 PNG as a regular `rel="icon"` candidate for Google. Its [favicon guidance](https://developers.google.com/search/docs/appearance/favicon-in-search) specifies an 8×8 minimum, recommends larger than 48×48 and lists PNG and ICO. Check Googlebot access to the homepage and Googlebot-Image access to the icon.
5. Provide an [RSS 2.0 feed](https://www.rssboard.org/rss-specification) per language with canonical links and localized descriptions. Publish [autodiscovery links](https://www.rssboard.org/rss-autodiscovery) in the HTML head so readers can find the matching feed.

## JSON-LD by page

Render JSON-LD from the same localized data as the visible content. Keep claims verifiable and images representative and crawlable. [Google’s structured data policies](https://developers.google.com/search/docs/appearance/structured-data/sd-policies) make clear that valid markup never guarantees a rich result.

| Page | Recommended markup and constraints |
| --- | --- |
| Root homepage | For [Google’s site name](https://developers.google.com/search/docs/appearance/site-names), put one `WebSite` with `name` set to `abn.ooo` and `url` set to `https://abn.ooo/` on the domain root. Google supports one site name per domain or subdomain. |
| About and Sobre | Use [ProfilePage](https://schema.org/ProfilePage) when the developer is the page’s primary subject. Set the required `mainEntity` to a named [Person](https://schema.org/Person). Reuse a stable ID such as `https://abn.ooo/#person` in both locales and include only verified identity links in `sameAs`. See [Google’s profile requirements](https://developers.google.com/search/docs/appearance/structured-data/profile-page). |
| Individual posts | Use [BlogPosting](https://schema.org/BlogPosting) with localized `headline`, `description`, `inLanguage`, canonical URL, relevant image and a named Person author linking to the localized profile. Map [post dates](../src/content.config.ts) to `datePublished` when a full date is known. Never invent a day for a year-only value or use build time for `dateModified`. Google’s [article properties](https://developers.google.com/search/docs/appearance/structured-data/article) are recommendations. |
| Blog and project indexes | Optional [CollectionPage](https://schema.org/CollectionPage) describes a collection. Reserve article markup for individual posts. No ranking benefit is assumed. |

## AI search, user requests and training

Keep important text and ordinary links in the initial HTML. Verify that hosting and CDN rules allow intended crawlers to fetch public pages. For [Google’s AI search features](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide), pages must be indexed and eligible for snippets. Avoid sitewide `nosnippet` if inclusion matters. [Robots.txt](https://developers.google.com/search/docs/crawling-indexing/robots/intro) controls crawling. For exclusion from Google’s index, let Google read `noindex`. Protect private content with authentication.

| Provider | Search and user requests | Training choice |
| --- | --- | --- |
| [OpenAI](https://developers.openai.com/api/docs/bots) | Allow `OAI-SearchBot` for ChatGPT search. User-triggered `ChatGPT-User` requests may bypass robots rules. | Disallow `GPTBot` if the owner wants to opt out of foundation-model training crawls while retaining search access. |
| [Anthropic](https://support.claude.com/en/articles/8896518-does-anthropic-crawl-data-from-the-web-and-how-can-site-owners-block-the-crawler) | Allow `Claude-SearchBot` for search and `Claude-User` for user-directed retrieval. | Disallow `ClaudeBot` to opt out of future training collection. |
| [Google](https://developers.google.com/crawling/docs/google-extended) | Keep Googlebot access for Search. `Google-Extended` has no effect on Search inclusion or ranking. | Blocking `Google-Extended` also restricts grounding in covered products outside Search. Consider that tradeoff before opting out. |

**Experimental.** Defer `/llms.txt` unless a specific consumer needs a curated index. The [proposal](https://llmstxt.org/) describes an agent-readable guide. [Google explicitly says Search ignores it](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide). The linked crawler docs establish no citation or ranking lift. If tested, generate both languages from canonical routes and measure successful retrieval separately from referrals.

**Release check.** Inspect built HTML and HTTP responses for both homepages, both About pages and a translated post pair. Follow every alternate, check for redirects and compare with the sitemap. Validate vocabulary in the [Schema Markup Validator](https://validator.schema.org/) and supported Google features in the [Rich Results Test](https://search.google.com/test/rich-results).
