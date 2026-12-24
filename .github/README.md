# Kenton Global Group website, V3

A static site for GitHub Pages: plain HTML, one CSS file, one small JS file and self-hosted fonts. No build step.

## Pages

| Page | Path |
|---|---|
| Home (website sizes, marketing tabs, management, consulting) | `index.html` |
| Websites and website management | `web-development/` |
| Digital Marketing | `digital-marketing/` |
| Pricing and price builder | `pricing/` |
| About, Contact | `about/`, `contact/` |
| Thanks, Privacy, Terms, 404 | `thanks/`, `privacy/`, `terms/`, `404.html` |

`ai-automation/`, `digital-transformation/`, `forward-engineering/` and `ventures/` are now small redirect pages, so old links and search results still land somewhere useful. `voice/` holds the phone fallback files and is unchanged.

## Changing a price

Prices are written into the HTML on `index.html`, `web-development/`, `digital-marketing/` and `pricing/`. The price builder and the contact form use the `PRICES` block in `assets/js/site.js`. Change both. Search the folder for the old number to find every place, including page descriptions and the schema on the homepage.

When you change `site.css` or `site.js`, bump the `?v=` string on every page (currently `v3b`).

## Hero and animation

The homepage hero is the Roebling Bridge dusk photo (`assets/img/hero-roebling-dusk.webp`, with a 1200px version for smaller screens). The one animation is in the website sizes list: each size's pages lay themselves out from a stack when the row scrolls into view. It is CSS in `site.css`, started by `site.js`, and stays still for visitors who prefer reduced motion.

## Forms and analytics

- **Contact form:** posts to the lead server set in `LEAD_API` in `assets/js/site.js`, unchanged from V2. If that server can't be reached, the visitor is told the message didn't go through and is given the email and phone number.
- **Prefill:** links such as `/contact/?site=five&care=basic&add=gbp.google` fill in the topic and message.
- **Google Analytics 4:** `G-3QBPQLQYBP`, on every full page. Events: `phone_call_click` and `generate_lead`.

## Images

Photos are free stock from Pexels and Unsplash. The marketing illustrations are hand-drawn SVG with a made-up "Your Business", labeled as examples.

## Still open

- [ ] Legal review of Privacy and Terms (both stay `noindex` until then).
- [ ] Resubmit `sitemap.xml` in Google Search Console after publishing.
- [ ] Add social links and hours once confirmed.
