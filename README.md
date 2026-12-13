# Full Plate website

The Full Plate marketing site: plain HTML, CSS and JavaScript, served as a Cloudflare Worker with static assets, plus a small Worker script for the waitlist form. There's no build step.

This is its own project. It doesn't share code, settings or a database with the Full Plate app itself.

## What's in here

```
public/                  everything Cloudflare serves
  index.html             Home
  product.html           Product (/product)
  pricing.html           Pricing (/pricing)
  about.html             About & security (/about)
  waitlist.html          Join the waitlist form (/waitlist; /demo redirects here)
  privacy.html           Privacy notice (/privacy)
  404.html               Page not found
  assets/css/site.css    All styles (brand tokens at the top)
  assets/js/site.js      Mobile menu and form sending
  assets/fonts/          Chillax (self-hosted, ITF Free Font License 2.0)
  assets/logos/          Logos from the v4 logo pack
  _headers               Security headers and caching
src/worker.js            Sends /api/* to the form handler; everything else is served from public/
src/demo.js              Sends waitlist sign-ups by email (POST /api/demo)
wrangler.toml            Cloudflare Worker settings
```

Cloudflare serves `product.html` at `/product` automatically, so links use clean URLs.

## How it goes live
The Cloudflare project **full-plate-website** (Workers & Pages) is connected to this GitHub repository. Every push to `main` builds and deploys by itself (deploy command `npx wrangler deploy`, no build command). Check progress under the project's **Deployments** tab.

### Add your domain
Workers & Pages > full-plate-website > **Settings > Domains & Routes** > add the domain once it's chosen (for example fullplate.co.uk).

## Set up the waitlist form

The form emails each waitlist sign-up to you using Resend (free for low volumes).

1. Sign up at resend.com and verify the website's domain (it gives you DNS records to add in Cloudflare).
2. Create an API key.
3. In Workers & Pages > full-plate-website: **Settings > Variables and secrets**, add:
   - `RESEND_API_KEY` (type: secret), the key from step 2
   - `DEMO_TO_EMAIL`, where enquiries go (several addresses can be separated by commas)
   - `DEMO_FROM_EMAIL`, for example `Full Plate <demo@fullplate.co.uk>` (must be on the verified domain)
4. Send a test sign-up from /waitlist. (`keep_vars = true` in wrangler.toml means deploys never wipe these settings.)

Until those are set, the form shows "Our form isn't set up yet" instead of losing the enquiry quietly.
The form has a hidden honeypot field to stop simple spam bots. If spam becomes a problem, add Cloudflare Turnstile.

## Check before launch
- **Domain:** not chosen yet. Add it under Custom domains and update `DEMO_FROM_EMAIL`.
- **Trademark:** get a professional clearance search done before launch, as the brand guidelines say.
- **Coming soon labels:** announcements and "Your brand’s AI assistant" are marked "Coming soon" on the product page. Remove each `<span class="soon">` label when it ships.
- **Wording that I assumed (please confirm):** "Prices exclude VAT", "no per-user fees / unlimited team members", free setup for founding customers, help moving off current apps, and replying "within one working day".
- **£660+ comparison:** described as an estimate from published list prices, December 2026. Keep the workings in case anyone asks.
- **Privacy notice:** a short plain-English draft. Add the registered company name and a contact address once the new company is formed, and have it checked.
- **Security page:** only claims what's in place (separate client data with row-level security, Supabase and Cloudflare, staff PINs). Add Cyber Essentials Plus or ISO 27001 only once achieved.

## Editing
- Text: edit the HTML files directly. The header and footer are repeated in each page, so change all seven if you change the menu.
- Colours and type follow brand guidelines v4: pink and magenta only in the hero disc and logo, Butter only for the main call to action, status colours only inside product mockups.

## Caching
Style and script links carry a version (`site.css?v=…`, `site.js?v=…`). After changing `site.css` or `site.js`, update the version in every page so browsers fetch the new file at once:
```
python3 -c "import re,hashlib,pathlib;c=hashlib.sha1(open('public/assets/css/site.css','rb').read()).hexdigest()[:8];j=hashlib.sha1(open('public/assets/js/site.js','rb').read()).hexdigest()[:8];[f.write_text(re.sub(r'site\.js(\?v=\w+)?','site.js?v='+j,re.sub(r'site\.css(\?v=\w+)?','site.css?v='+c,f.read_text()))) for f in pathlib.Path('public').glob('*.html')]"
```

## Product section pages and the shared header and footer

The six product pages (`public/product/*.html`), the Product menu, the footer and the "Every feature at a glance" grid on `/product` are generated:

1. Edit wording in `tools/sections_content.py` (only list features that are in the app; mark others `True` for Coming soon).
2. Run `python3 tools/build_pages.py`. It rebuilds the section pages, puts the same header and footer on every page, and refreshes the `?v=` cache-busting hashes.

The ROI calculator is `public/roi-calculator.html`; its maths is at the bottom of `public/assets/js/site.js`.
