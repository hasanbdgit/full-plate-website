# Full Plate website

The Full Plate marketing site: plain HTML, CSS and JavaScript, plus one Cloudflare Pages Function for the "Book a demo" form. There's no build step.

This is its own project. It doesn't share code, settings or a database with the BURGER-DROP app (app.burger-drop.com).

## What's in here

```
public/                  everything Cloudflare serves
  index.html             Home
  product.html           Product (/product)
  pricing.html           Pricing (/pricing)
  about.html             About & security (/about)
  demo.html              Book a demo form (/demo)
  privacy.html           Privacy notice (/privacy)
  404.html               Page not found
  assets/css/site.css    All styles (brand tokens at the top)
  assets/js/site.js      Mobile menu and form sending
  assets/fonts/          Chillax (self-hosted, ITF Free Font License 2.0)
  assets/logos/          Logos from the v4 logo pack
  _headers               Security headers and caching
functions/api/demo.js    Sends demo requests by email (POST /api/demo)
wrangler.toml            Cloudflare Pages settings
```

Cloudflare Pages serves `product.html` at `/product` automatically, so links use clean URLs.

## Put it live

### Option A: from GitHub (recommended)
1. Put this folder in a new GitHub repository (for example `full-plate-website`).
2. In Cloudflare: **Workers & Pages > Create > Pages > Connect to Git**, and pick the repository.
3. Build settings: framework **None**, build command **empty**, output directory **public**.
4. Deploy. Every push to `main` then goes live by itself.

### Option B: upload from your computer
```
npx wrangler login
npx wrangler pages deploy public --project-name full-plate-website
```

### Add your domain
Pages project > **Custom domains** > add the domain once it's chosen (for example fullplate.co.uk).

## Set up the demo form

The form emails each enquiry to you using Resend (free for low volumes).

1. Sign up at resend.com and verify the website's domain (it gives you DNS records to add in Cloudflare).
2. Create an API key.
3. In the Pages project: **Settings > Variables and secrets**, add:
   - `RESEND_API_KEY` (type: secret), the key from step 2
   - `DEMO_TO_EMAIL`, where enquiries go (several addresses can be separated by commas)
   - `DEMO_FROM_EMAIL`, for example `Full Plate <demo@fullplate.co.uk>` (must be on the verified domain)
4. Redeploy, then send a test enquiry from /demo.

Until those are set, the form shows "Our form isn't set up yet" instead of losing the enquiry quietly.
The form has a hidden honeypot field to stop simple spam bots. If spam becomes a problem, add Cloudflare Turnstile.

## Check before launch
- **Domain:** not chosen yet. Add it under Custom domains and update `DEMO_FROM_EMAIL`.
- **Trademark:** get a professional clearance search done before launch, as the brand guidelines say.
- **Coming soon labels:** rotas, labelling, stock, payroll export and the Claude/ChatGPT connector are marked "Coming soon". Remove the label (`<span class="soon">`) from each one as it ships.
- **Wording that I assumed (please confirm):** "Prices exclude VAT", "no per-user fees / unlimited team members", the pilot including manager training, help moving off current apps, and replying "within one working day".
- **£660+ comparison:** described as an estimate from published list prices, December 2026. Keep the workings in case anyone asks.
- **Privacy notice:** a short plain-English draft. Add the registered company name and a contact address once the new company is formed, and have it checked.
- **Security page:** only claims what's in place (separate client data with row-level security, Supabase and Cloudflare, staff PINs). Cyber Essentials Plus and ISO 27001 are shown as "Planned". Update when they're achieved.

## Editing
- Text: edit the HTML files directly. The header and footer are repeated in each page, so change all seven if you change the menu.
- Colours and type follow brand guidelines v4: pink and magenta only in the hero disc and logo, Butter only for the main call to action, status colours only inside product mockups.
