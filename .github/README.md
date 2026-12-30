# Kenton Global Group website, V3

A static site for GitHub Pages: plain HTML, one CSS file, one small JS file and self-hosted fonts. No build step.

## Pages

| Page | Path |
|---|---|
| Home (website sizes, marketing tabs, management, consulting) | `index.html` |
| Websites and website management | `web-development/` |
| Digital Marketing | `digital-marketing/` |
| Service pages (linked from the text and footer, not the menu) | `website-management/`, `google-business-profile/`, `google-ads/` |
| Pricing and price builder | `pricing/` |
| About, Contact | `about/`, `contact/` |
| Thanks, Privacy, Terms, 404 | `thanks/`, `privacy/`, `terms/`, `404.html` |

`ai-automation/`, `digital-transformation/`, `forward-engineering/` and `ventures/` are now small redirect pages, so old links and search results still land somewhere useful. `voice/` holds the phone fallback files and is unchanged.

## Changing a price

Prices are written into the HTML on `index.html`, `web-development/`, `digital-marketing/`, `pricing/` and the three service pages, including page descriptions and schema. The price builder and the contact form use the `PRICES` block in `assets/js/site.js`. Change both. Search the folder for the old number to find every place, including page descriptions and the schema on the homepage.

When you change `site.css` or `site.js`, bump the `?v=` string on every page (currently `v3d`).

## Hero and animation

The homepage hero is the Roebling Bridge dusk photo (`assets/img/hero-roebling-dusk.webp`, with a 1200px version for smaller screens). The one animation is in the website sizes list: each size's pages lay themselves out from a stack when the row scrolls into view. It is CSS in `site.css`, started by `site.js`, and stays still for visitors who prefer reduced motion.

## Forms and analytics

- **Contact form:** posts to the lead server set in `LEAD_API` in `assets/js/site.js`, unchanged from V2. If that server can't be reached, the visitor is told the message didn't go through and is given the email and phone number.
- **Prefill:** links such as `/contact/?site=five&care=basic&add=gbp.google` fill in the topic and message. `upgrade=1` adds the one-page upgrade note and `topic=consulting` selects consulting.
- **Google Analytics 4:** `G-3QBPQLQYBP`, on every full page. Events: `phone_call_click` (phone link tapped), `directions_click` (Google Maps directions link tapped; no page has one yet), `generate_lead` (only when the lead server confirms a message) and `lead_form_error` (a message failed to send). Visiting `/thanks/` no longer counts as a lead.

## Images

Photos are free stock from Pexels and Unsplash. Pages use the `.webp` copies; the `.jpg` originals are kept as masters. The marketing illustrations are hand-drawn SVG with a made-up "Your Business", labeled as examples.

## What each page is written to be found for

These are judgment calls from the services and area. No search-volume data was used.

| Page | Main phrase |
|---|---|
| Home | web design Northern Kentucky, Cincinnati |
| `web-development/` | small business website packages, website cost |
| `website-management/` | website management, website maintenance |
| `digital-marketing/` | digital marketing Northern Kentucky, Cincinnati |
| `google-business-profile/` | Google Business Profile management |
| `google-ads/` | Google Ads management |
| `pricing/` | website and digital marketing prices |
| `about/` | web design Covington KY, Kenton Global Group |

When a page's content changes, update its `lastmod` in `sitemap.xml`.

## Still open

- [ ] Legal review of Privacy and Terms (both stay `noindex` until then).
- [ ] Resubmit `sitemap.xml` in Google Search Console after publishing.
- [ ] Add social links and hours once confirmed.
