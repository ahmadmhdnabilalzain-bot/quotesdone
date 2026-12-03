// Renders the QuotesDone logo kit into brand/kit/ from one table of outputs.
//
// Run from the repository root:  node scripts/brand/make_kit.mjs
// The rasters and the PDFs are drawn by headless Chromium (the playwright package, with the pre-installed
// browser; nothing is downloaded). The SVGs are written as text. The logo SVGs embed Montserrat as base64
// in a @font-face, so they render with no font installed; the square background is one rectangle.
// The wordmark is set in Montserrat from public/fonts, embedded as base64 in each page, so every image
// matches the font the site uses.
// brand/kit/_bucket_root/ holds the files the brand storage bucket serves at its root (uploaded there, not
// under kit/). brand/kit/bucket_manifest.json maps every bucket path to its file, read from disk after the
// render.
//
// The brand (decided 3 Dec 2026): ink #10151c, paper #f4f6f8, black #0A0A0A, white #FFFFFF.
// The mark is two strokes (a ring open to the upper right, and a check that breaks out of it).
// The lockup is the mark, then the wordmark "QuotesDone" ("Quotes" 700, "Done" 300).

import { chromium } from 'playwright';
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT = join(ROOT, 'brand', 'kit');
const BUCKET_ROOT = '_bucket_root';
const FONT_FILE = join(ROOT, 'public', 'fonts', 'montserrat-latin.woff2');
const FONT_FAMILY = "'Montserrat QD'";

const INK = '#10151c';
const PAPER = '#f4f6f8';
const BLACK = '#0A0A0A';
const WHITE = '#FFFFFF';

// The mark, in its own viewBox (0 0 112 92), stroke 11. The ink box is measured in the browser.
const RING = 'M73.96 49.47 A28 28 0 1 1 64.37 26.87';
const CHECK = 'M37 48 L48 61 L86 22';
const STROKE = 11;

const CAP_HEIGHT = 0.7; // Montserrat cap height, em
const TRACKING = -0.026; // em
const LOCKUP_HEIGHT_RATIO = 1.6; // mark height / wordmark cap height
const LOCKUP_GAP = 0.3; // gap / mark width

// Draw specs. A tile is an ink square with the paper mark, 60% of its width, nudged 2% left.
const TILE = { type: 'square', ground: INK, ink: PAPER, markWidth: 0.6, shift: 0.02, radius: 0 };
const ROUNDED_TILE = { ...TILE, radius: 0.2 };
const MARK_ON_CLEAR = { type: 'square', ground: null, ink: INK, markWidth: 0.8, shift: 0, radius: 0 };
const MARK_WHITE_ON_CLEAR = { ...MARK_ON_CLEAR, ink: WHITE };
const LOCKUP = (ink, ground, fit, safe) => ({ type: 'lockup', ground, ink, fit, safe });
const LOCKUP_ON_CLEAR = (ink) => LOCKUP(ink, null, [0.8, 0.8]);
const COVER = LOCKUP(PAPER, INK, [0.5, 0.5]);
// The wordmark alone, sized to the canvas height by its measured ink (see fitWord).
const WORD = (ink) => ({ type: 'word', ground: null, ink });
const GROUND = (ground) => ({ type: 'ground', ground });

// Every file the kit contains: folder, name, kind (png, ico, svg or pdf), pixel size, the draw spec,
// and the one line that goes into WHERE_TO_USE.txt.
const ENTRIES = [
  // 01 Social avatars: ink tile, paper mark.
  ...[
    ['avatar_Universal_Master_1000x1000.png', 1000, 'Master file for any platform not listed'],
    ['avatar_LinkedIn_400x400.png', 400, 'LinkedIn profile picture'],
    ['avatar_Instagram_320x320.png', 320, 'Instagram profile picture'],
    ['avatar_Facebook_500x500.png', 500, 'Facebook profile picture'],
    ['avatar_X_Twitter_400x400.png', 400, 'X (Twitter) profile picture'],
    ['avatar_YouTube_800x800.png', 800, 'YouTube channel icon'],
    ['avatar_WhatsApp_640x640.png', 640, 'WhatsApp Business profile picture'],
    ['avatar_TikTok_200x200.png', 200, 'TikTok profile picture'],
    ['avatar_Threads_400x400.png', 400, 'Threads profile picture'],
    ['avatar_Pinterest_280x280.png', 280, 'Pinterest profile picture'],
    ['avatar_GoogleBusiness_250x250.png', 250, 'Google Business Profile logo'],
  ].map(([file, size, use]) => ({
    dir: '01_Social_Avatars', file, kind: 'png', w: size, h: size, draw: TILE, use,
  })),

  // 02 Social covers: ink ground, paper lockup, generous space. YouTube keeps the lockup in the
  // centred 1546 x 423 safe area.
  {
    dir: '02_Social_Covers', file: 'LinkedIn_Personal_Cover_1584x396.png', kind: 'png', w: 1584, h: 396,
    draw: COVER, use: 'LinkedIn personal header',
  },
  {
    dir: '02_Social_Covers', file: 'LinkedIn_Company_Cover_1128x191.png', kind: 'png', w: 1128, h: 191,
    draw: COVER, use: 'LinkedIn company page header',
  },
  {
    dir: '02_Social_Covers', file: 'Facebook_Cover_820x312.png', kind: 'png', w: 820, h: 312,
    draw: COVER, use: 'Facebook page cover',
  },
  {
    dir: '02_Social_Covers', file: 'X_Twitter_Header_1500x500.png', kind: 'png', w: 1500, h: 500,
    draw: COVER, use: 'X (Twitter) header',
  },
  {
    dir: '02_Social_Covers', file: 'YouTube_Channel_Art_2560x1440_safe1546x423.png', kind: 'png', w: 2560, h: 1440,
    draw: LOCKUP(PAPER, INK, [0.5, 0.5], [1546, 423]),
    use: 'YouTube channel art (keep text inside the centre 1546 x 423)',
  },

  // 03 Social post templates: ink ground, paper lockup.
  ...[
    ['Instagram_Square_Post_1080x1080.png', 1080, 1080, 'Instagram and LinkedIn square post'],
    ['Instagram_Portrait_1080x1350.png', 1080, 1350, 'Instagram portrait post'],
    ['Story_Reel_TikTok_1080x1920.png', 1080, 1920, 'Instagram story, Reel or TikTok cover'],
    ['Landscape_Post_1200x675.png', 1200, 675, 'X, LinkedIn or Facebook landscape post'],
  ].map(([file, w, h, use]) => ({
    dir: '03_Social_Post_Templates', file, kind: 'png', w, h, draw: LOCKUP(PAPER, INK, [0.6, 0.4]), use,
  })),

  // 04 Web and app icons.
  {
    dir: '04_Web_App_Icons', file: 'favicon.ico', kind: 'ico', w: 32, h: 32, draw: ROUNDED_TILE,
    use: 'Browser tab (32 px PNG in an ICO container)',
  },
  ...[16, 32, 48, 64].map((size) => ({
    dir: '04_Web_App_Icons', file: `favicon_${size}_${size}x${size}.png`, kind: 'png', w: size, h: size,
    draw: ROUNDED_TILE, use: `Browser tab, ${size} px`,
  })),
  {
    dir: '04_Web_App_Icons', file: 'AppleTouch_180_180x180.png', kind: 'png', w: 180, h: 180, draw: TILE,
    use: 'iPhone home screen (iOS rounds the corners)',
  },
  {
    dir: '04_Web_App_Icons', file: 'PWA_192_192x192.png', kind: 'png', w: 192, h: 192, draw: ROUNDED_TILE,
    use: 'Installable web app; the e-mail header logo',
  },
  {
    dir: '04_Web_App_Icons', file: 'PWA_maskable_512_512x512.png', kind: 'png', w: 512, h: 512, draw: TILE,
    use: 'Installable web app, maskable (mark in the centre 80%)',
  },
  {
    dir: '04_Web_App_Icons', file: 'AppStore_1024_1024x1024.png', kind: 'png', w: 1024, h: 1024, draw: TILE,
    use: 'App store listing icon (no transparency)',
  },
  {
    dir: '04_Web_App_Icons', file: 'mark_transparent_1024.png', kind: 'png', w: 1024, h: 1024,
    draw: MARK_ON_CLEAR, use: 'Mark alone, ink, no background',
  },
  {
    dir: '04_Web_App_Icons', file: 'icon_256_256x256.png', kind: 'png', w: 256, h: 256, draw: MARK_ON_CLEAR,
    use: 'Mark alone, ink, no background (small)',
  },

  // 05 Logo lockups.
  {
    dir: '05_Logo_Lockups', file: 'horizontal_OnLight_transparent.png', kind: 'png', w: 1859, h: 460,
    draw: LOCKUP_ON_CLEAR(INK), use: 'Default lockup on white or light grounds',
  },
  {
    dir: '05_Logo_Lockups', file: 'horizontal_OnDark_transparent.png', kind: 'png', w: 1859, h: 460,
    draw: LOCKUP_ON_CLEAR(PAPER), use: 'Lockup on ink, navy, photographs or any dark ground',
  },
  {
    dir: '05_Logo_Lockups', file: 'horizontal_Black_Mono_transparent.png', kind: 'png', w: 1859, h: 460,
    draw: LOCKUP_ON_CLEAR(BLACK), use: 'One colour: print, fax, engraving',
  },
  {
    dir: '05_Logo_Lockups', file: 'horizontal_White_Mono_transparent.png', kind: 'png', w: 1859, h: 460,
    draw: LOCKUP_ON_CLEAR(WHITE), use: 'One colour, white, for dark or photographic grounds',
  },
  {
    dir: '05_Logo_Lockups', file: 'horizontal_on_white.png', kind: 'png', w: 1859, h: 460,
    draw: LOCKUP(INK, WHITE, [0.8, 0.8]), use: 'Ready-made lockup on a white ground',
  },
  {
    dir: '05_Logo_Lockups', file: 'horizontal_on_navy.png', kind: 'png', w: 1859, h: 460,
    draw: LOCKUP(PAPER, INK, [0.8, 0.8]), use: 'Ready-made lockup on an ink ground (name kept from the old kit)',
  },
  {
    dir: '05_Logo_Lockups', file: 'horizontal_OnDark_trimmed.png', kind: 'png', w: 1612, h: 180,
    draw: WORD(PAPER), use: 'Wordmark alone, paper, left-aligned, 180 px high (size by height)',
  },
  {
    dir: '05_Logo_Lockups', file: 'horizontal_OnLight_trimmed.png', kind: 'png', w: 1612, h: 180,
    draw: WORD(INK), use: 'Wordmark alone, ink, left-aligned, 180 px high (size by height)',
  },
  {
    dir: '05_Logo_Lockups', file: 'mark_only_transparent_1200.png', kind: 'png', w: 1200, h: 1200,
    draw: MARK_ON_CLEAR, use: 'Mark alone, ink, on light grounds',
  },
  {
    dir: '05_Logo_Lockups', file: 'mark_white_transparent_1200.png', kind: 'png', w: 1200, h: 1200,
    draw: MARK_WHITE_ON_CLEAR, use: 'Mark alone, white, on dark or photographic grounds',
  },

  // 06 Print: the business card carries the logo only (no name, no contact details).
  {
    dir: '06_Print_Business_Card', file: 'business_card_FRONT_1125x675_300dpi_bleed.png', kind: 'png',
    w: 1125, h: 675, draw: LOCKUP(INK, WHITE, [0.6, 0.6]), use: 'Business card front (300 DPI, with bleed)',
  },
  {
    dir: '06_Print_Business_Card', file: 'business_card_BACK_1125x675_300dpi_bleed.png', kind: 'png',
    w: 1125, h: 675, draw: LOCKUP(PAPER, INK, [0.6, 0.6]), use: 'Business card back (300 DPI, with bleed)',
  },
  {
    dir: '06_Print_Business_Card', file: 'logo_horizontal_on_white_print.png', kind: 'png', w: 1859, h: 460,
    draw: LOCKUP(INK, WHITE, [0.8, 0.8]), use: 'Letterhead and invoices, on white',
  },
  {
    dir: '06_Print_Business_Card', file: 'logo_horizontal_transparent_print.png', kind: 'png', w: 1859, h: 460,
    draw: LOCKUP_ON_CLEAR(INK), use: 'Letterhead and invoices, transparent',
  },

  // 07 Trademark and licence artwork.
  {
    dir: '07_Trademark_and_License', file: 'BRAND_SQUARE_color_2000.png', kind: 'png', w: 2000, h: 2000,
    draw: TILE, use: 'Trade-licence and trademark square',
  },
  {
    dir: '07_Trademark_and_License', file: 'ORIGINAL_approved_master_800.png', kind: 'png', w: 800, h: 800,
    draw: TILE, use: 'Approved master, 800 px (paper on ink, as the avatar tile)',
  },
  {
    dir: '07_Trademark_and_License', file: 'LOCKUP_black_on_white.png', kind: 'png', w: 1859, h: 460,
    draw: LOCKUP(BLACK, WHITE, [0.8, 0.8]), use: 'Trademark filing, black and white',
  },
  {
    dir: '07_Trademark_and_License', file: 'LOCKUP_color_on_white.png', kind: 'png', w: 1859, h: 460,
    draw: LOCKUP(INK, WHITE, [0.8, 0.8]), use: 'Trademark filing, colour on white',
  },
  {
    dir: '07_Trademark_and_License', file: 'LOCKUP_color_transparent.png', kind: 'png', w: 1859, h: 460,
    draw: LOCKUP_ON_CLEAR(INK), use: 'Trademark filing, colour, transparent',
  },
  ...[
    ['MARK_black_on_white_2000.png', { ...MARK_ON_CLEAR, ground: WHITE, ink: BLACK }],
    ['MARK_color_on_white_2000.png', { ...MARK_ON_CLEAR, ground: WHITE, ink: INK }],
    ['MARK_black_transparent_2000.png', { ...MARK_ON_CLEAR, ink: BLACK }],
    ['MARK_color_transparent_2000.png', { ...MARK_ON_CLEAR, ink: INK }],
  ].map(([file, draw]) => ({
    dir: '07_Trademark_and_License', file, kind: 'png', w: 2000, h: 2000, draw, use: 'Trademark filing, mark alone',
  })),

  // 08 Vector source: the logo lockups as SVG (font embedded), the tile background, and PDFs with outlined text.
  {
    dir: '08_Vector_Source', file: 'mark_color.svg', kind: 'svg', w: 1859, h: 460,
    draw: LOCKUP_ON_CLEAR(INK), use: 'Logo lockup, colour, vector (font embedded)',
  },
  {
    dir: '08_Vector_Source', file: 'mark_black.svg', kind: 'svg', w: 1859, h: 460,
    draw: LOCKUP_ON_CLEAR(BLACK), use: 'Logo lockup, black, vector (font embedded)',
  },
  {
    dir: '08_Vector_Source', file: 'mark_white.svg', kind: 'svg', w: 1859, h: 460,
    draw: LOCKUP_ON_CLEAR(WHITE), use: 'Logo lockup, white, vector (font embedded)',
  },
  {
    dir: '08_Vector_Source', file: 'brand_square_bg.svg', kind: 'svg', w: 800, h: 800,
    draw: GROUND(INK), use: 'Ink square, vector (background only)',
  },
  {
    dir: '08_Vector_Source', file: 'mark_color.pdf', kind: 'pdf', w: 1000, h: 1000,
    draw: MARK_ON_CLEAR, use: 'Mark, colour, PDF (outlined)',
  },
  {
    dir: '08_Vector_Source', file: 'mark_black.pdf', kind: 'pdf', w: 1000, h: 1000,
    draw: { ...MARK_ON_CLEAR, ink: BLACK }, use: 'Mark, black, PDF (outlined)',
  },
  {
    dir: '08_Vector_Source', file: 'lockup_color.pdf', kind: 'pdf', w: 1859, h: 460,
    draw: LOCKUP_ON_CLEAR(INK), use: 'Lockup, colour, PDF (outlined text)',
  },
  {
    dir: '08_Vector_Source', file: 'lockup_black.pdf', kind: 'pdf', w: 1859, h: 460,
    draw: LOCKUP_ON_CLEAR(BLACK), use: 'Lockup, black, PDF (outlined text)',
  },

  // Bucket root: the files the e-mail and PDF code read by exact path. Each is uploaded to the bucket root.
  ...[
    ['apple-touch.png', 180, 180, TILE, 'Apple touch icon, square (iOS rounds the corners)'],
    ['favicon-16.png', 16, 16, ROUNDED_TILE, 'Browser tab, 16 px'],
    ['favicon-32.png', 32, 32, ROUNDED_TILE, 'Browser tab, 32 px'],
    ['favicon.ico', 32, 32, ROUNDED_TILE, 'Browser tab (32 px PNG in an ICO container)'],
    ['icon_192.png', 192, 192, TILE, 'App icon, 192 px, square'],
    ['qd_maskable_512.png', 512, 512, TILE, 'Maskable app icon, 512 px (mark in the centre 80%)'],
    ['qd_mark_256.png', 256, 256, ROUNDED_TILE, 'Mark on a rounded tile, 256 px'],
    ['wa_avatar_640_v2.png', 640, 640, TILE, 'WhatsApp avatar, version 2'],
    ['wa_avatar_640_v3.png', 640, 640, TILE, 'WhatsApp avatar, version 3'],
    ['logo.png', 1240, 280, LOCKUP(INK, WHITE, [0.8, 0.8]), 'Logo on white, opaque (e-mail and documents)'],
    ['qd_lockup_dark.png', 1859, 460, LOCKUP_ON_CLEAR(PAPER), 'Lockup in paper, transparent'],
    ['qd_lockup_light.png', 1859, 460, LOCKUP_ON_CLEAR(INK), 'Lockup in ink, transparent'],
    ['qd_mark.png', 2000, 2000, MARK_ON_CLEAR, 'Mark alone, ink, transparent'],
    ['qd_mark_white.png', 1200, 1200, MARK_WHITE_ON_CLEAR, 'Mark alone, white, transparent'],
  ].map(([file, w, h, draw, use]) => ({
    dir: BUCKET_ROOT, file, kind: file.endsWith('.ico') ? 'ico' : 'png', w, h, draw, use,
  })),
];

const r3 = (n) => +n.toFixed(3);

// The measured ink box of the mark (stroke included) and the width of the wordmark at 100 px.
async function measure(page) {
  return page.evaluate(
    async ({ ring, check, stroke, family }) => {
      await document.fonts.load(`700 100px ${family}`);
      await document.fonts.load(`300 100px ${family}`);
      const NS = 'http://www.w3.org/2000/svg';
      const svg = document.createElementNS(NS, 'svg');
      svg.setAttribute('width', '1000');
      svg.setAttribute('height', '1000');
      svg.innerHTML = `<path d="${ring}"/><path d="${check}"/>`
        + `<text x="0" y="200" font-family="${family}" font-size="100" letter-spacing="-2.6">`
        + '<tspan font-weight="700">Quotes</tspan><tspan font-weight="300">Done</tspan></text>';
      document.body.append(svg);
      const [a, b] = svg.querySelectorAll('path');
      const ra = a.getBBox();
      const rb = b.getBBox();
      const x0 = Math.min(ra.x, rb.x) - stroke / 2;
      const y0 = Math.min(ra.y, rb.y) - stroke / 2;
      const x1 = Math.max(ra.x + ra.width, rb.x + rb.width) + stroke / 2;
      const y1 = Math.max(ra.y + ra.height, rb.y + rb.height) + stroke / 2;
      const textWidth100 = svg.querySelector('text').getComputedTextLength();
      return { ink: { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }, textWidth100 };
    },
    { ring: RING, check: CHECK, stroke: STROKE, family: FONT_FAMILY },
  );
}

// Lockup geometry, in the mark's own units: the wordmark's cap height is the mark's height / 1.6.
function lockupMetrics(m) {
  const fontSize = m.ink.h / LOCKUP_HEIGHT_RATIO / CAP_HEIGHT;
  return {
    fontSize,
    gap: LOCKUP_GAP * m.ink.w,
    textWidth: (m.textWidth100 / 100) * fontSize,
  };
}

function strokes(colour) {
  return `<path d="${RING}" fill="none" stroke="${colour}" stroke-width="${STROKE}"/>`
    + `<path d="${CHECK}" fill="none" stroke="${colour}" stroke-width="${STROKE}"`
    + ' stroke-linecap="round" stroke-linejoin="round"/>';
}

// The wordmark: its left edge at x, its baseline at y, in the given size and colour.
function wordText(x, y, size, colour) {
  return `<text x="${r3(x)}" y="${r3(y)}" font-family="${FONT_FAMILY}" font-size="${r3(size)}"`
    + ` letter-spacing="${r3(TRACKING * size)}" fill="${colour}">`
    + '<tspan font-weight="700">Quotes</tspan><tspan font-weight="300">Done</tspan></text>';
}

// The mark, centred on (cx, cy), measuring `width` across its ink.
function markAt(m, cx, cy, width, colour) {
  const s = width / m.ink.w;
  const x = cx - width / 2;
  const y = cy - (m.ink.h * s) / 2;
  return `<g transform="translate(${r3(x)} ${r3(y)}) scale(${r3(s)}) translate(${r3(-m.ink.x)} ${r3(-m.ink.y)})">`
    + `${strokes(colour)}</g>`;
}

// The lockup (mark, gap, wordmark), centred on (cx, cy), scaled to fit the box fitW x fitH.
function lockupAt(m, cx, cy, fitW, fitH, colour) {
  const { fontSize, gap, textWidth } = lockupMetrics(m);
  const total = m.ink.w + gap + textWidth;
  const s = Math.min(fitW / total, fitH / m.ink.h);
  const x = cx - (total * s) / 2;
  const y = cy - (m.ink.h * s) / 2;
  const baseline = m.ink.h / 2 + (fontSize * CAP_HEIGHT) / 2;
  return `<g transform="translate(${r3(x)} ${r3(y)}) scale(${r3(s)})">`
    + `<g transform="translate(${r3(-m.ink.x)} ${r3(-m.ink.y)})">${strokes(colour)}</g>`
    + wordText(m.ink.w + gap, baseline, fontSize, colour) + '</g>';
}

function groundRect(colour, w, h, radius = 0) {
  return colour ? `<rect width="${w}" height="${h}" rx="${r3(radius * w)}" fill="${colour}"/>` : '';
}

function squareBody(m, w, h, d) {
  const cx = w / 2 - (d.shift ?? 0) * w;
  return groundRect(d.ground, w, h, d.radius) + markAt(m, cx, h / 2, d.markWidth * w, d.ink);
}

function lockupBody(m, w, h, d) {
  const [safeW, safeH] = d.safe ?? [w, h];
  const fitW = d.fit[0] * safeW;
  const fitH = d.fit[1] * safeH;
  return groundRect(d.ground, w, h) + lockupAt(m, w / 2, h / 2, fitW, fitH, d.ink);
}

// `fit` is the placement of a word-only file (see fitWord); every other file ignores it.
function drawBody(m, e, fit) {
  const { draw: d } = e;
  if (d.type === 'ground') return groundRect(d.ground, e.w, e.h);
  if (d.type === 'word') return wordText(fit.x, fit.y, fit.size, d.ink);
  return d.type === 'lockup' ? lockupBody(m, e.w, e.h, d) : squareBody(m, e.w, e.h, d);
}

const SVG_NS = 'xmlns="http://www.w3.org/2000/svg"';

// The @font-face that holds Montserrat, embedded so that no installed font is needed.
function fontFace(fontBase64) {
  return `@font-face { font-family: ${FONT_FAMILY}; font-weight: 100 900;`
    + ` src: url(data:font/woff2;base64,${fontBase64}) format("woff2"); }`;
}

// An SVG document. A lockup carries its own font; the background has no text and needs none.
function svgFile(m, e, fontBase64) {
  const style = e.draw.type === 'lockup' ? `<style>${fontFace(fontBase64)}</style>` : '';
  return `<svg ${SVG_NS} viewBox="0 0 ${e.w} ${e.h}" width="${e.w}" height="${e.h}">${style}${drawBody(m, e)}</svg>\n`;
}

// A page that holds one canvas of size w x h. The font is embedded, so no installed font is used.
function pageHtml(fontBase64, w, h, body) {
  return `<!doctype html><html><head><meta charset="utf-8"><style>
${fontFace(fontBase64)}
@page { size: ${w}px ${h}px; margin: 0; }
html, body { margin: 0; padding: 0; overflow: hidden; background: transparent; }
svg { display: block; }
</style></head><body><svg ${SVG_NS} width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg></body></html>`;
}

// Draws an SVG body on a w x h page and returns the PNG screenshot.
async function renderBody(page, fontBase64, w, h, body, transparent) {
  await page.setViewportSize({ width: w, height: h });
  await page.setContent(pageHtml(fontBase64, w, h, body));
  await page.evaluate(() => document.fonts.ready);
  return page.screenshot({ type: 'png', omitBackground: transparent, clip: { x: 0, y: 0, width: w, height: h } });
}

async function renderPng(page, fontBase64, m, e, fit) {
  return renderBody(page, fontBase64, e.w, e.h, drawBody(m, e, fit), !e.draw.ground);
}

async function renderPdf(page, fontBase64, m, e) {
  await page.setContent(pageHtml(fontBase64, e.w, e.h, drawBody(m, e)));
  await page.evaluate(() => document.fonts.ready);
  return page.pdf({ width: `${e.w}px`, height: `${e.h}px`, printBackground: true, pageRanges: '1' });
}

// The ink box of a PNG: the smallest rectangle holding every pixel that has any alpha. Exclusive ends.
async function inkBox(page, png, w, h) {
  return page.evaluate(
    async ({ data, w: width, h: height }) => {
      const img = new Image();
      img.src = `data:image/png;base64,${data}`;
      await img.decode();
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0);
      const px = ctx.getImageData(0, 0, width, height).data;
      const box = { x0: width, y0: height, x1: 0, y1: 0 };
      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          if (px[(y * width + x) * 4 + 3] === 0) continue;
          box.x0 = Math.min(box.x0, x);
          box.y0 = Math.min(box.y0, y);
          box.x1 = Math.max(box.x1, x + 1);
          box.y1 = Math.max(box.y1, y + 1);
        }
      }
      return box;
    },
    { data: png.toString('base64'), w, h },
  );
}

// The wordmark alone, sized so its ink is the canvas height less 1 px at each edge and never wider than the
// canvas, with its ink starting at x = 0. The size comes from a probe render's measured ink, not from font
// metrics, and the final render is measured again: it must start at x <= 2 with at most 4 px spare top and bottom.
async function fitWord(page, fontBase64, e) {
  const PROBE = 200;
  const PW = 2400;
  const PH = 400;
  const ox = 100;
  const oy = 300;
  const probe = await renderBody(page, fontBase64, PW, PH, wordText(ox, oy, PROBE, e.draw.ink), true);
  const b = await inkBox(page, probe, PW, PH);
  const k = Math.min((e.h - 2) / (b.y1 - b.y0), e.w / (b.x1 - b.x0)); // final px per probe px
  const fit = {
    size: PROBE * k,
    x: -(b.x0 - ox) * k,
    y: (e.h - (b.y1 - b.y0) * k) / 2 - (b.y0 - oy) * k,
  };
  const png = await renderBody(page, fontBase64, e.w, e.h, drawBody(null, e, fit), true);
  const f = await inkBox(page, png, e.w, e.h);
  if (f.x0 > 2 || f.y0 > 4 || e.h - f.y1 > 4 || f.x1 >= e.w) {
    throw new Error(`${e.file}: ink box ${JSON.stringify(f)} does not fit ${e.w}x${e.h} at x = 0`);
  }
  return fit;
}

// An ICO file that holds one PNG: a 6-byte header, one 16-byte directory entry, then the PNG.
function icoFile(png, size) {
  const header = Buffer.alloc(22);
  header.writeUInt16LE(1, 2); // type: icon
  header.writeUInt16LE(1, 4); // one image
  header[6] = size % 256; // width (0 would mean 256)
  header[7] = size % 256; // height
  header.writeUInt16LE(1, 10); // colour planes
  header.writeUInt16LE(32, 12); // bits per pixel
  header.writeUInt32LE(png.length, 14);
  header.writeUInt32LE(22, 18); // the PNG starts after the header
  return Buffer.concat([header, png]);
}

// The PNG header holds the width and height at bytes 16 to 23; a wrong size is a failed build.
function assertPngSize(png, e) {
  const w = png.readUInt32BE(16);
  const h = png.readUInt32BE(20);
  if (w !== e.w || h !== e.h) throw new Error(`${e.file}: rendered ${w}x${h}, expected ${e.w}x${e.h}`);
}

async function writeEntry(page, fontBase64, m, e) {
  const path = join(OUT, e.dir, e.file);
  await mkdir(dirname(path), { recursive: true });
  let bytes;
  if (e.kind === 'svg') {
    bytes = Buffer.from(svgFile(m, e, fontBase64));
  } else if (e.kind === 'pdf') {
    bytes = await renderPdf(page, fontBase64, m, e);
  } else {
    const fit = e.draw.type === 'word' ? await fitWord(page, fontBase64, e) : undefined;
    const png = await renderPng(page, fontBase64, m, e, fit);
    assertPngSize(png, e);
    bytes = e.kind === 'ico' ? icoFile(png, e.w) : png;
  }
  await writeFile(path, bytes);
  return { path, bytes: bytes.length };
}

function whereToUse() {
  const lines = ENTRIES.map((e) => `${e.dir}/${e.file}  ${e.w ?? 'vector'}${e.w ? ` x ${e.h}` : ''}  ${e.use}`);
  return ['QUOTESDONE LOGO KIT  ·  WHERE TO USE WHAT', '', ...lines, ''].join('\n');
}

// The bucket manifest: every file of the kit, read back from disk, under the path the bucket serves it at.
// A file under _bucket_root/ is served at the bucket root; every other file is served under kit/.
const NOT_IN_MANIFEST = new Set(['README.md', 'bucket_manifest.json']);
async function writeManifest() {
  const dirents = await readdir(OUT, { recursive: true, withFileTypes: true });
  const pairs = dirents
    .filter((d) => d.isFile())
    .map((d) => join(d.parentPath, d.name).slice(OUT.length + 1))
    .filter((rel) => !NOT_IN_MANIFEST.has(rel))
    .map((rel) => {
      const prefix = `${BUCKET_ROOT}/`;
      const key = rel.startsWith(prefix) ? rel.slice(prefix.length) : `kit/${rel}`;
      return [key, `brand/kit/${rel}`];
    })
    .sort(([a], [b]) => (a < b ? -1 : 1));
  await writeFile(join(OUT, 'bucket_manifest.json'), `${JSON.stringify(Object.fromEntries(pairs), null, 2)}\n`);
  return pairs.length;
}

async function main() {
  const fontBase64 = (await readFile(FONT_FILE)).toString('base64');
  // CHROMIUM_PATH picks a browser build other than the one the playwright package expects.
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  try {
    const page = await browser.newPage({ deviceScaleFactor: 1 });
    await page.setContent(pageHtml(fontBase64, 1, 1, ''));
    const m = await measure(page);
    for (const e of ENTRIES) {
      const { path, bytes } = await writeEntry(page, fontBase64, m, e);
      console.log(`${path.replace(`${ROOT}/`, '')}  ${bytes} bytes`);
    }
    await writeFile(join(OUT, 'WHERE_TO_USE.txt'), whereToUse());
    const keys = await writeManifest();
    console.log(`wrote ${ENTRIES.length} files, brand/kit/WHERE_TO_USE.txt and bucket_manifest.json (${keys} keys)`);
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
