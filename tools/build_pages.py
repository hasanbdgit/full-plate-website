#!/usr/bin/env python3
"""Builds the product section pages and keeps the header and footer the same on every page.

Run from the repo root:  python3 tools/build_pages.py
- writes public/product/<slug>.html from tools/sections_content.py
- replaces <header> and <footer> on every public/*.html and public/product/*.html
- refreshes the ?v= cache-busting hashes on site.css and site.js
"""
import hashlib, html, pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
PUB = ROOT / 'public'
sys.path.insert(0, str(ROOT / 'tools'))
from sections_content import SECTIONS  # noqa: E402

BY_SLUG = {s['slug']: s for s in SECTIONS}
TICK = '<svg width="12" height="12" viewBox="0 0 20 20" aria-hidden="true"><path d="M5 10.5l3 3 7-7.5" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>'
CHEV = '<svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 4.5l3.5 3.5 3.5-3.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>'


def esc(s):
    return html.escape(s, quote=False)


def icon(paths, size=24):
    return f'<svg width="{size}" height="{size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{paths}</svg>'


# ---------- shared header and footer ----------
def header(current):
    """current: 'product', 'roi', 'pricing', 'about' or ''"""
    cur = lambda k: ' aria-current="page"' if current == k else ''
    drop = ['<a class="ov" href="/product"><b>Overview</b><span>Every feature at a glance</span></a>']
    for s in SECTIONS:
        drop.append(f'<a href="/product/{s["slug"]}"><b>{esc(s["name"])}</b><span>{esc(s["menu"])}</span></a>')
    msub = ''.join(f'<a href="/product/{s["slug"]}">{esc(s["name"])}</a>' for s in SECTIONS)
    return f'''<header class="site-header" id="top">
  <div class="wrap nav">
    <a class="brand" href="/" aria-label="Full Plate home"><img src="/assets/logos/full-plate-horizontal-colour.svg" alt="Full Plate" width="200" height="39"></a>
    <nav aria-label="Main"><ul class="nav-links">
      <li class="has-menu"><button class="nav-drop" type="button" aria-expanded="false" aria-controls="menu-product"{' data-current="page"' if current == 'product' else ''}>Product{CHEV}</button>
        <div class="drop" id="menu-product">{''.join(drop)}</div></li>
      <li><a href="/roi-calculator"{cur('roi')}>ROI calculator</a></li><li><a href="/pricing"{cur('pricing')}>Pricing</a></li><li><a href="/about"{cur('about')}>About &amp; security</a></li></ul></nav>
    <div class="nav-cta">
      <a class="btn btn-primary btn-sm" href="/waitlist">Join the waitlist</a>
      <button class="menu-btn" type="button" aria-expanded="false" aria-controls="mobile-menu" aria-label="Open menu">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>
      </button>
    </div>
  </div>
  <div class="mobile-menu" id="mobile-menu"><a href="/product">Product overview</a><div class="m-sub">{msub}</div><a href="/roi-calculator">ROI calculator</a><a href="/pricing">Pricing</a><a href="/about">About &amp; security</a><a class="btn btn-primary" href="/waitlist">Join the waitlist</a></div>
</header>'''


def footer():
    prod = ''.join(f'<li><a href="/product/{s["slug"]}">{esc(s["name"])}</a></li>' for s in SECTIONS)
    return f'''<footer class="site-footer">
  <div class="wrap">
    <div class="foot-grid">
      <div>
        <img src="/assets/logos/full-plate-horizontal-reverse.svg" alt="Full Plate" width="200" height="39">
        <p>Everything on one plate. The all-in-one operations app for independents and multi-site groups.</p>
      </div>
      <div><h4>Product</h4><ul><li><a href="/product">Overview</a></li>{prod}</ul></div>
      <div><h4>Company</h4><ul><li><a href="/about">About</a></li><li><a href="/about#security">Security</a></li><li><a href="/privacy">Privacy</a></li></ul></div>
      <div><h4>Get early access</h4><ul><li><a href="/waitlist">Join the waitlist</a></li><li><a href="/roi-calculator">ROI calculator</a></li><li><a href="/pricing">Pricing</a></li><li><a href="/pricing#founding">Founding price</a></li></ul></div>
    </div>
    <div class="foot-base"><span>&copy; <span data-year>2026</span> Full Plate. All rights reserved.</span><span>Built by an operator, for operators.</span></div>
  </div>
</footer>'''


def subnav(current):
    items = [f'<a href="/product"{" aria-current=\"page\"" if current == "overview" else ""}>Overview</a>']
    for s in SECTIONS:
        a = ' aria-current="page"' if current == s['slug'] else ''
        items.append(f'<a href="/product/{s["slug"]}"{a}>{esc(s["name"])}</a>')
    return f'<nav class="subnav" aria-label="Product sections">{"".join(items)}</nav>'


# ---------- app mockups ----------
def load_panes():
    src = (PUB / 'product.html').read_text()
    block = src.split('<div class="panes">', 1)[1]
    panes = {}
    for m in re.finditer(r'<div class="pane(?: on)?" data-pane="(\w+)">', block):
        start = m.start()
        # each pane ends where the next pane starts, or at the end of the panes block
        nxt = re.search(r'\n\s*<div class="pane(?: on)?" data-pane="', block[m.end():])
        end = m.end() + nxt.start() if nxt else block.index('\n        </div></div>')
        panes[m.group(1)] = block[start:end].rstrip()
    wl = re.search(r'<div class="wl-pair">.*?\n</div>', src, re.S).group(0)
    return panes, wl


STOCK_PANE = '''<div class="pane" data-pane="stock">
            <div class="ab-head"><div><h4>Stock · Shoreditch</h4><small>Week to Sun 13 Dec</small></div><div class="ab-btns"><span class="chip on">Waste</span><span class="chip">Counts</span><span class="chip">Orders</span><span class="btn btn-ghost">+ Log waste</span></div></div>
            <div class="ab-kpis"><div class="ab-kpi"><div class="k">Stock value</div><div class="v ">£4,860</div><small>counted Sun 6 Dec</small></div><div class="ab-kpi"><div class="k">Waste this week</div><div class="v warn">£182</div><small>1.5% of sales</small></div><div class="ab-kpi"><div class="k">Next count</div><div class="v ">Sun</div></div><div class="ab-kpi"><div class="k">Orders to send</div><div class="v ">2</div></div></div>
            <div class="ab-table t5"><div class="ab-tr th"><span>Item</span><span>Qty</span><span>Reason</span><span>Cost</span><span>Logged by</span></div><div class="ab-tr"><span>Brioche buns<small>Bakery</small></span><span>12</span><span>Out of date</span><span>£6.24</span><span>Sam · 09:12</span></div><div class="ab-tr"><span>Garlic mayo<small>Sauces</small></span><span>1 tub</span><span>Out of date</span><span>£4.10</span><span>Aisha · 10:05</span></div><div class="ab-tr"><span>Beef patties<small>Protein</small></span><span>6</span><span>Dropped</span><span>£7.80</span><span>Jordan · 13:40</span></div><div class="ab-tr"><span>Fries<small>Frozen</small></span><span>2 kg</span><span>Returned</span><span>£3.20</span><span>Sam · 19:22</span></div></div>
          </div>'''

MENU = [('checks', 'Today'), (None, 'History'), ('rota', 'Rota'), ('training', 'Training'), ('labels', 'Labels'), ('stock', 'Stock'),
        ('dashboard', 'Dashboard'), ('pulse', 'Team pulse'), (None, 'SOPs'), (None, 'Audits'), (None, 'Actions'), (None, 'Reports'), (None, 'Team')]


def mockup(names, panes, wl):
    if names == ['brand']:
        return wl
    btns = []
    # the screens you can switch to come first, so they're visible on a phone
    order = [m for n in names for m in MENU if m[0] == n] + [m for m in MENU if m[0] not in names]
    for key, label in order:
        if key in names:
            on = key == names[0]
            btns.append(f'<button type="button" data-pane="{key}"{" class=\"on\"" if on else ""} aria-pressed="{"true" if on else "false"}">{label}</button>')
        else:
            btns.append(f'<a>{label}</a>')
    body = []
    for i, n in enumerate(names):
        p = panes[n].replace('<div class="pane on"', '<div class="pane"', 1)
        if i == 0:
            p = p.replace('<div class="pane"', '<div class="pane on"', 1)
        body.append(p)
    labels = ' and '.join(dict(MENU)[n] for n in names)
    hint = '<p class="muted small mt-s" style="text-align:center">Use the menu to switch screens.</p>' if len(names) > 1 else ''
    return f'''<div class="product-browser" role="region" aria-label="Example Full Plate screens: {labels}">
      <div class="browser-bar" aria-hidden="true"><i></i><i></i><i></i></div>
      <div class="ab">
        <div class="ab-top"><div class="ab-bar"><img src="/assets/logos/full-plate-horizontal-reverse.svg" alt=""><div class="ab-right"><span class="ab-site">Shoreditch ▾</span><span class="ab-user"><b>SM</b>Sam</span></div></div>
          <nav class="ab-menu">{''.join(btns)}</nav></div>
        <div class="ab-main"><div class="panes">
          {chr(10).join(body)}
        </div></div>
      </div>
    </div>{hint}'''


# ---------- pages ----------
def head(title, desc, path):
    return f'''<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{esc(title)} · Full Plate</title>
<meta name="description" content="{html.escape(desc)}">
<meta name="theme-color" content="#2B1650">
<link rel="canonical" href="https://fullplate.uk{path}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Full Plate">
<meta property="og:title" content="{html.escape(title)} · Full Plate">
<meta property="og:description" content="{html.escape(desc)}">
<meta property="og:image" content="/og-image.png">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">
<link rel="preload" href="/assets/fonts/Chillax-Variable.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap">
<link rel="stylesheet" href="/assets/css/site.css">
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
'''


def cta_band(cta_shapes):
    return f'''<section class="cta-band"><div class="wrap"><div class="cta-box">
  {cta_shapes}
  <h2>Get in before we open.</h2>
  <p>Full Plate opens to a small group of founding customers first. Join the waitlist to lock in the founding price: £149 a site for your first 6 months, with free setup.</p>
  <div class="btn-row"><a class="btn btn-butter" href="/waitlist">Join the waitlist</a><a class="btn btn-ghost-dark" href="/roi-calculator">Work out your savings</a></div>
</div></div></section>'''


def section_page(s, panes, wl, shapes):
    outcomes = ''.join(f'<div class="fcard"><h3>{esc(t)}</h3><p>{esc(d)}</p></div>' for t, d in s['outcomes'])
    deep = []
    for f in s['features']:
        fid, title, desc, ticks = f[:4]
        soon = len(f) > 4 and f[4]
        tag = '<span class="soon">Coming soon</span>' if soon else ''
        lis = ''.join(f'<li>{esc(t)}</li>' for t in ticks)
        deep.append(f'<article class="deep" id="{fid}"><h3>{esc(title)}{tag}</h3><p>{esc(desc)}</p><ul class="ticks">{lis}</ul></article>')
    links = ''.join(
        f'<a class="link-card" href="/product/{k}"><span class="tile-icon sm">{icon(BY_SLUG[k]["icon"], 20)}</span><b>{esc(BY_SLUG[k]["name"])}</b><span>{esc(why)}</span><i aria-hidden="true">→</i></a>'
        for k, why in s['links'])
    faq = ''.join(f'<details><summary>{esc(q)}</summary><p>{esc(a)}</p></details>' for q, a in s['faq'])
    soon_note = '<p class="legend">Features marked “Coming soon” are in development. Ask us for dates when you join the waitlist.</p>' if any(len(f) > 4 and f[4] for f in s['features']) else ''
    path = f'/product/{s["slug"]}'
    return head(s['title'], s['desc'], path) + header('product') + f'''
<main id="main">

<section class="page-head sec-head"><div class="wrap">
  {subnav(s['slug'])}
  <div class="sec-intro">
    <span class="tile-icon">{icon(s['icon'])}</span>
    <span class="stat-badge">{esc(s['stat'])}</span>
  </div>
  <h1>{esc(s['h1'])}</h1>
  <p class="lead">{esc(s['lead'])}</p>
  <p class="promise"><b>Full Plate:</b> {esc(s['promise'])}</p>
  <div class="btn-row mt-m"><a class="btn btn-primary" href="/waitlist">Join the waitlist</a><a class="btn btn-ghost" href="/roi-calculator">Work out your savings</a></div>
</div></section>

<section class="sec-shot"><div class="wrap">
  {mockup(s['panes'], panes, wl)}
</div></section>

<section class="bg-white"><div class="wrap">
  <div class="section-head"><span class="eyebrow">What you get</span><h2>{esc(s['out_h2'])}</h2></div>
  <div class="feature-cards">{outcomes}</div>
</div></section>

<section><div class="wrap">
  <div class="section-head"><span class="eyebrow">Inside {esc(s['name'])}</span><h2>Every feature, in detail.</h2></div>
  <div class="deep-grid">{''.join(deep)}</div>
  {soon_note}
</div></section>

<section class="bg-white"><div class="wrap">
  <div class="section-head"><span class="eyebrow">One plate</span><h2>Works with the rest of Full Plate.</h2><p class="lead">Everything shares one login and one set of data, so each part makes the others better.</p></div>
  <div class="link-grid">{links}</div>
</div></section>

<section><div class="wrap">
  <div class="section-head center"><span class="eyebrow">Questions</span><h2>{esc(s['name'])}: your questions answered.</h2></div>
  <div class="faq">{faq}</div>
</div></section>

{cta_band(shapes)}

</main>
''' + footer() + '''
<script src="/assets/js/site.js" defer></script>
</body>
</html>
'''


def main():
    panes, wl = load_panes()
    panes['stock'] = STOCK_PANE
    src = (PUB / 'product.html').read_text()
    shapes = re.search(r'<svg class="shapes".*?</svg>', src, re.S).group(0)
    # overview page: subnav, learn-more links and the at-a-glance grid (between markers)
    ov = (PUB / 'product.html').read_text()
    ov = re.sub(r'<!-- subnav -->.*?<!-- /subnav -->', lambda m: '<!-- subnav -->' + subnav('overview') + '<!-- /subnav -->', ov, flags=re.S)
    for sl in BY_SLUG:
        ov = re.sub(r'<!-- more:%s -->(<a class="more-link".*?</a>)?' % sl,
                    lambda m, sl=sl: '<!-- more:%s --><a class="more-link" href="/product/%s">Learn more about %s <span aria-hidden="true">→</span></a>' % (sl, sl, esc(BY_SLUG[sl]['name'].lower() if sl != 'brand' else 'your brand and AI')), ov)
    cols = []
    for s in SECTIONS:
        items = []
        for f in s['features']:
            soon = '<span class="soon">Coming soon</span>' if len(f) > 4 and f[4] else ''
            items.append(f'<li><a href="/product/{s["slug"]}#{f[0]}">{esc(f[1])}{soon}</a></li>')
        cols.append(f'<div class="glance-col"><h3><a href="/product/{s["slug"]}">{esc(s["name"])}</a></h3><ul>{"".join(items)}</ul></div>')
    ov = re.sub(r'<!-- glance -->.*?<!-- /glance -->', lambda m: '<!-- glance --><div class="glance">' + ''.join(cols) + '</div><p class="legend">Everything is live today except features marked “Coming soon”.</p><!-- /glance -->', ov, flags=re.S)
    (PUB / 'product.html').write_text(ov)

    (PUB / 'product').mkdir(exist_ok=True)
    for s in SECTIONS:
        (PUB / 'product' / f'{s["slug"]}.html').write_text(section_page(s, panes, wl, shapes))

    current = {'product.html': 'product', 'roi-calculator.html': 'roi', 'pricing.html': 'pricing', 'about.html': 'about'}
    files = list(PUB.glob('*.html')) + list((PUB / 'product').glob('*.html'))
    for f in files:
        t = f.read_text()
        cur = 'product' if f.parent.name == 'product' else current.get(f.name, '')
        t = re.sub(r'<header class="site-header".*?</header>', lambda m: header(cur), t, count=1, flags=re.S)
        t = re.sub(r'<footer class="site-footer">.*?</footer>', lambda m: footer(), t, count=1, flags=re.S)
        f.write_text(t)

    # cache busting
    c = hashlib.sha1((PUB / 'assets/css/site.css').read_bytes()).hexdigest()[:8]
    j = hashlib.sha1((PUB / 'assets/js/site.js').read_bytes()).hexdigest()[:8]
    for f in files:
        t = f.read_text()
        t = re.sub(r'site\.css(\?v=\w+)?', 'site.css?v=' + c, t)
        t = re.sub(r'site\.js(\?v=\w+)?', 'site.js?v=' + j, t)
        f.write_text(t)
    print('built', len(SECTIONS), 'section pages; updated', len(files), 'files')


if __name__ == '__main__':
    main()
