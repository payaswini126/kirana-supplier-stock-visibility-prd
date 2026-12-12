"""Render docs/PRD.md into the static page site/prd/index.html (no build step needed on Vercel).

Usage: python3 analysis/build_prd_page.py   (needs the `markdown` package)
"""
import re
from pathlib import Path

import markdown

ROOT = Path(__file__).resolve().parent.parent
URL = "https://kirana-supplier-stock-visibility-prd.vercel.app/prd/"
TITLE = "StockSeen PRD: Supplier Stock Visibility for Kiranas"
DESC = ("Full product requirements document: evidence, user research, personas, JTBD, RICE and MoSCoW, "
        "North Star SQL, roadmap and risks. By Payaswini N.")
FONTS = "https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=JetBrains+Mono:wght@400;600;700&family=Space+Grotesk:wght@400;500;600;700&display=swap"
AUTHOR = ('"author":{"@type":"Person","name":"Payaswini N","url":"https://payaswini-portfolio-seven.vercel.app/",'
          '"sameAs":["https://github.com/payaswini126"]}')

md = (ROOT / "docs" / "PRD.md").read_text()
html = markdown.markdown(md, extensions=["tables", "fenced_code", "toc"])
# external links open safely; relative repo paths point at GitHub
html = re.sub(r'href="(https?://[^"]+)"', r'href="\1" rel="noopener"', html)
h2s = re.findall(r'<h2 id="([^"]+)">(.*?)</h2>', html)
toc = '<nav class="toc" aria-label="Contents"><strong>Contents</strong><ul>' + "".join(
    f'<li><a href="#{i}">{re.sub("<[^>]+>", "", t)}</a></li>' for i, t in h2s) + "</ul></nav>"
html = html.replace("<hr />", toc, 1)

page = f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<!-- seo:start -->
<title>{TITLE}</title>
<meta name="description" content="{DESC}" />
<link rel="canonical" href="{URL}" />
<meta name="robots" content="index, follow, max-image-preview:large" />
<meta name="author" content="Payaswini N" />
<meta name="theme-color" content="#F6F5F1" />
<link rel="icon" href="/favicon.svg" type="image/svg+xml" />
<link rel="icon" href="/favicon-32.png" sizes="32x32" type="image/png" />
<link rel="apple-touch-icon" href="/apple-touch-icon.png" />
<meta property="og:type" content="article" />
<meta property="og:site_name" content="StockSeen" />
<meta property="og:locale" content="en_IN" />
<meta property="og:title" content="{TITLE}" />
<meta property="og:description" content="{DESC}" />
<meta property="og:url" content="{URL}" />
<meta property="og:image" content="https://kirana-supplier-stock-visibility-prd.vercel.app/og-image.png" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />
<meta property="og:image:alt" content="StockSeen PRD by Payaswini N" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content="{TITLE}" />
<meta name="twitter:description" content="{DESC}" />
<meta name="twitter:image" content="https://kirana-supplier-stock-visibility-prd.vercel.app/og-image.png" />
<meta name="twitter:image:alt" content="StockSeen PRD by Payaswini N" />
<script type="application/ld+json">{{"@context":"https://schema.org","@graph":[
 {{"@type":"WebSite","@id":"https://kirana-supplier-stock-visibility-prd.vercel.app/#website","name":"StockSeen","url":"https://kirana-supplier-stock-visibility-prd.vercel.app/","inLanguage":"en",{AUTHOR}}},
 {{"@type":"CreativeWork","name":"{TITLE}","url":"{URL}","genre":"Product Manager case study","description":"{DESC}","keywords":"PRD, product manager, kirana, stock visibility, RICE, North Star metric","inLanguage":"en","dateCreated":"2026-12-12",{AUTHOR}}}]}}</script>
<!-- seo:end -->
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link rel="preload" as="style" href="{FONTS}" />
<link href="{FONTS}" rel="stylesheet" />
<link rel="stylesheet" href="/assets/css/style.css" />
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<nav class="nav small" aria-label="Main">
  <a class="brand" href="/" aria-label="StockSeen home"><span class="brand-dot" aria-hidden="true"></span>StockSeen</a>
  <ul class="nav-links"><li><a href="/#research">Research</a></li><li><a href="/#prioritise">Prioritise</a></li><li><a href="/#metrics">Metrics</a></li><li><a href="/prototype/">Prototype</a></li></ul>
  <a class="nav-cta" href="/prototype/">Try prototype</a>
</nav>
<main id="main" class="doc">
<span class="tag">PRD · v1.0 · 12 Dec 2026</span>
{html}
</main>
<footer><div class="wrap"><span>Built by <a href="https://payaswini-portfolio-seven.vercel.app/">Payaswini N</a> · Product Manager case study · Dec 2026</span><span><a href="/">Showcase</a> · <a href="/prototype/">Prototype</a> · <a href="https://github.com/payaswini126/kirana-supplier-stock-visibility-prd" rel="noopener">Source on GitHub</a></span></div></footer>
</body>
</html>
"""
(ROOT / "site" / "prd" / "index.html").write_text(page)
print("wrote site/prd/index.html with", len(h2s), "sections")
