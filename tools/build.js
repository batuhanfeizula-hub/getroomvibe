/* =========================================================
   GetRoomVibe — tiny static site builder
   Reads src/pages/*.html and wraps them with the shared
   header/footer partials. Writes plain HTML files to the
   project root. Run with:  node tools/build.js
   ========================================================= */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const PAGES_DIR = path.join(ROOT, 'src', 'pages');
const PARTIALS_DIR = path.join(ROOT, 'src', 'partials');
// Bump this string when assets change to bust browser caches.
const VERSION = 'v6';

const headerTpl = fs.readFileSync(path.join(PARTIALS_DIR, 'header.html'), 'utf8');
const footerTpl = fs.readFileSync(path.join(PARTIALS_DIR, 'footer.html'), 'utf8');

function pageHead(meta) {
  const url = 'https://getroomvibe.com/' + (meta.file === 'index.html' ? '' : meta.file);
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${meta.title}</title>
  <meta name="description" content="${meta.desc}">
  <meta name="theme-color" content="#070709">
  <meta name="author" content="GetRoomVibe">
  <link rel="canonical" href="${url}">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="GetRoomVibe">
  <meta property="og:title" content="${meta.title}">
  <meta property="og:description" content="${meta.desc}">
  <meta property="og:url" content="${url}">
  <meta property="og:image" content="https://getroomvibe.com/assets/img/hero-poster.jpg">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="icon" href="assets/favicon.svg" type="image/svg+xml">
  <link rel="manifest" href="manifest.webmanifest">
  <link rel="apple-touch-icon" href="assets/icons/apple-touch-icon.png">
  <meta name="mobile-web-app-capable" content="yes">
  <meta name="apple-mobile-web-app-capable" content="yes">
  <meta name="apple-mobile-web-app-title" content="GetRoomVibe">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400;1,500&family=Manrope:wght@400;500;600;700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="css/style.css?v=${VERSION}">
  ${meta.head || ''}
</head>
<body data-page="${meta.key}">
`;
}

function activeHeader(html, key) {
  // Desktop nav
  const navRe = new RegExp(`<a class="nav-link" href="([^"]+)" data-nav="${key}">`, 'g');
  html = html.replace(navRe, `<a class="nav-link is-active" href="$1" data-nav="${key}" aria-current="page">`);
  // Mobile nav
  const mRe = new RegExp(`<a class="m-link" href="([^"]+)" data-mnav="${key}">`, 'g');
  html = html.replace(mRe, `<a class="m-link" href="$1" data-mnav="${key}" aria-current="page">`);
  return html;
}

function build() {
  const files = fs.readdirSync(PAGES_DIR).filter((f) => f.endsWith('.html'));
  let count = 0;

  files.forEach((name) => {
    const raw = fs.readFileSync(path.join(PAGES_DIR, name), 'utf8');
    const m = raw.match(/^<!--META\s*([\s\S]*?)-->/);
    if (!m) { console.warn('Skipping (no META block):', name); return; }
    const meta = JSON.parse(m[1]);
    const body = raw.slice(m[0].length).trim();
    const header = activeHeader(headerTpl, meta.key);
    const scripts = (meta.scripts || '').replace(/\.js"/g, '.js?v=' + VERSION + '"');
    const html = [
      pageHead(meta),
      header,
      '<main id="main">',
      body,
      '</main>',
      footerTpl,
      `<script src="js/main.js?v=${VERSION}" defer></script>`,
      scripts,
      '</body>',
      '</html>',
      ''
    ].join('\n');

    fs.writeFileSync(path.join(ROOT, meta.file), html);
    console.log('built', meta.file, '<-', name);
    count++;
  });

  console.log(`\nDone. ${count} pages written.`);
}

build();
