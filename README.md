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

### Reading the inquiry counts

The footer’s optional usage control enables a daily report of page views and booking clicks on the production company hostname. The receiver stores UTC date, a fixed event name, an approved public path, a broad source category and a count. It receives no visitor ID, query string, IP, referrer or lead data. Without an explicit opt-in no page view or booking click is recorded. GPC, DNT, inaccessible storage and a saved decline suppress counts.

The footer has an additional, default-off Google Analytics option. GA4 property 570253568 (G-T0B1PVRBKN) requires both checkboxes. Prior consent to daily totals alone never enables Google. The tag loads only on the two production origins and paths in `knownPage`. It skips visits where the URL or referrer contains a query string, including campaign links. The separate first-party totals and attribution rules are unchanged. It uses browser cookies, so GA4 represents only this consenting subset. For a Realtime check, open the production homepage in a clean browser, expand Usage preferences, select both options and check for a single page view. Turning off either option must disable GA4, including in other tabs.

The contact form separately lets people include their first genuine edit and confirmed delivery in Cloudflare function counts. Both require the form’s count option and respect browser privacy settings. With the footer opt-in, they also contribute to the daily report. First edit and receipt are independent network events. Form delivery never waits for a measurement response. Replay of an already accepted keyed submission does not count as another delivery. JavaScript-disabled forms remain usable.

The company Pages functions use the existing partner credentials server to server. The personal site’s admin Leads tab shows the last 30 UTC days of company events. Apply the receiver migration before enabling the company client. Coverage starts after both releases. Counts will understate usage when people decline, scripts are blocked or networks fail. A blank report leaves traffic unknown. Use the inquiry scorecard separately to review real qualified inquiries and held meetings.

Site copy follows the Imagination Applied Brand Guide (v2.2, December 6, 2026), which is
authoritative over older website copy. Language in the publication follows that
package's own `RELEASE_NOTES.md`, including its binding "Language to avoid" list.

## Company chat

The header opens a company guide to published work, research and services. Its default answers come from `site/functions/_lib/company-chat.ts` through the same-origin `/api/chat` Pages Function. Keep those answers in sync with the public pages.

Visitors can select **Use public JoshP.GPT (AI)** inside the dialog. The choice starts unchecked. With permission, the Pages Function can send the new question and up to six recent messages from that public AI conversation to Josh’s public service and its AI provider. The browser renders the source of each answer and labels a local fallback. Local fallback exchanges stay out of subsequent AI requests. The public route has no access to Josh’s private assistant and does not identify visitors against the CRM.

The browser keeps chat text and the AI choice only in page memory. Switching modes clears the visible transcript, the unsent draft and the history offered to the next request. Clearing, leaving the page, or closing a public AI conversation also turns the choice off. The contact and scheduling links carry no chat text.

With usage permission, the existing daily totals include one open, first answer and first link click per chat. A consultation link from chat uses the company’s general offer and the `company_chat` placement only after opt-in. The footer preference, GPC and DNT controls remain in effect. A click does not establish a lead or a booked meeting. The shared receiver reports bookings only after a provider record arrives.

## Licence

Analysis code and publication assets: MIT, per
`publications/adoption-without-confidence/LICENSE`.
