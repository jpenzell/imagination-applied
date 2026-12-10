# Imagination Applied

Source for [imaginationapplied.ai](https://imaginationapplied.ai) and for the research
published under the Open Research Series.

This repository holds the site, the frozen 2025 research package, and public assets for the 2026 revision. Current analysis code and verification evidence are maintained in [ai-adoption-paradox](https://github.com/jpenzell/ai-adoption-paradox).

```
site/                                    Astro site and Cloudflare Pages Functions
publications/adoption-without-confidence/       Frozen 2025 package, v3.1.0
publications/adoption-without-confidence-2026/  2026 revision public assets, v3.2.0
```

## The research

`publications/adoption-without-confidence/` is a verbatim copy of the
`Adoption_Without_Confidence_2026_Open_Publication_Release_v3.1.0` package. It is not
edited here — not reformatted, not re-run, not "improved." Its integrity is checkable:

```bash
cd publications/adoption-without-confidence && shasum -a 256 -c MANIFEST.sha256
```

That must report 58 files OK. The build never writes into this directory;
`site/scripts/prebuild.mjs` copies artifacts out of it and stages them for the site.

**Stack Overflow survey data are not redistributed here.** The analysis code and the
file checksums are. `publications/adoption-without-confidence/data/README_data.md`
documents how to obtain the official CSVs and verify that what you downloaded matches
what was analyzed.

The 2026 revision is staged separately from `publications/adoption-without-confidence-2026/`. Original download URLs and the 2025 citation remain available as historical material. The old DOI identifies only v3.1.0; the current revision is not assigned that DOI.

## The site

Astro, built as static HTML and deployed to Cloudflare Pages.

```bash
cd site
npm install
npm run dev      # http://localhost:4321
npm test         # site regression tests
npm run build    # -> site/dist
```

### The one hard requirement

Every page ships its own `<title>`, `<meta name="description">`, `<link rel="canonical">`
and Open Graph tags **in the raw HTML, before any JavaScript runs**. Social platforms and
chat apps read the raw bytes; a client-rendered page unfurls every URL as its homepage.
That failure is the reason this site is static.

`src/layouts/Base.astro` is the only place head metadata is produced, and it throws at
build time if a page omits a title or description — there is no silent site-wide
fallback on purpose.

To verify against a deployment:

```bash
for p in / /about/ /publications/adoption-without-confidence/; do
  curl -s "https://imaginationapplied.ai$p" | grep -i -e '<title' -e 'og:title' -e canonical
done
```

Three different, correct results. Not three copies of the homepage.

### Contact and book waitlist

Both forms send inquiries to the lead system on joshpenzell.com through Cloudflare
Pages Functions. Set `PARTNER_SECRET` in the Pages environment to match
`IA_PARTNER_SECRET` on the receiving app. Keep the values in the deployment
secret stores. `LEADS_ENDPOINT` optionally overrides the production partner
endpoint, and `CONTACT_FALLBACK` sets the email address displayed on failure.
Use a separate receiving endpoint and matching secret for staging submissions.

Site copy follows the Imagination Applied Brand Guide (v2.2, December 6, 2026), which is
authoritative over older website copy. Language in the publication follows that
package's own `RELEASE_NOTES.md`, including its binding "Language to avoid" list.

## Licence

Analysis code and publication assets: MIT, per
`publications/adoption-without-confidence/LICENSE`.
