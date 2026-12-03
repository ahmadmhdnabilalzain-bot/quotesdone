// Renders the QuotesDone brand kit into brand/kit/ from one table of outputs.
//
// Run from the repository root:  node scripts/brand/make_kit.mjs
//
// The brand (3 Dec 2026): the logo is the wordmark alone. The ring-and-check symbol is retired.
//   Colours: ink #10151c and paper #f4f6f8; one-colour versions in black #0A0A0A and white #FFFFFF.
//   Wordmark: "QuotesDone", "Quotes" in Montserrat 700 and "Done" in 300, tracking -0.026em.
//   Monogram: the capital Q in Montserrat 700, for squares too small to read the word.
//
// Rasters and PDFs are drawn by headless Chromium through the playwright package in node_modules.
// Montserrat is read from public/fonts and embedded in each page, so no installed font is used.
// The only vector files are PDFs, whose glyphs Chromium outlines. No SVG is written: an SVG with live
// text needs the font installed on the reader's machine, and outlining it needs a converter we do not ship.
//
// CHROMIUM_PATH (optional) names a Chromium binary to use instead of the one playwright expects.
// Leave it unset when the playwright package has its own browser installed.

import { chromium } from 'playwright';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, extname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT = join(ROOT, 'brand', 'kit');
const FONT_FILE = join(ROOT, 'public', 'fonts', 'montserrat-latin.woff2');
const FONT_FAMILY = "'Montserrat QD'";
const SVG_NS = 'xmlns="http://www.w3.org/2000/svg"';

const INK = '#10151c';
const PAPER = '#f4f6f8';
const BLACK = '#0A0A0A';
const WHITE = '#FFFFFF';

const TRACKING = -0.026; // em, the letter-spacing of the wordmark
const MONOGRAM_SIZE = 0.72; // the Q's font size, as a share of the square
const MONOGRAM_LIFT = 0.02; // how far the Q is nudged up, as a share of the square
const ROUND = 0.2; // corner radius of a rounded square, as a share of its width

// Draw specs. A monogram is the Q on a square. A wordmark is the word, fitted into a box of
// `fit` (width and height shares of the canvas, or of `safe` when given) and centred on the canvas.
const monogram = (ink, ground = null, radius = 0) => ({ kind: 'monogram', ink, ground, radius });
const wordmark = (ink, ground = null, fit = [0.8, 0.8], safe = null) => ({ kind: 'wordmark', ink, ground, fit, safe });

const AVATAR = monogram(PAPER, INK);
const ROUNDED_AVATAR = monogram(PAPER, INK, ROUND);

const entry = (dir, file, w, h, draw, use) => ({ dir, file, w, h, draw, use });
const square = (dir, file, n, draw, use) => entry(dir, file, n, n, draw, use);
const lockup = (dir, file, draw, use) => entry(dir, file, 1859, 460, draw, use);

// Avatars: the Q on an ink square, one file per platform.
const AVATAR_FILES = [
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
];

const ENTRIES = [
  // 01 Social avatars.
  ...AVATAR_FILES.map(([file, n, use]) => square('01_Social_Avatars', file, n, AVATAR, use)),

  // 02 Social covers: ink ground, paper wordmark, generous empty space.
  entry('02_Social_Covers', 'LinkedIn_Personal_Cover_1584x396.png', 1584, 396, wordmark(PAPER, INK, [0.5, 0.5]),
    'LinkedIn personal header'),
  entry('02_Social_Covers', 'LinkedIn_Company_Cover_1128x191.png', 1128, 191, wordmark(PAPER, INK, [0.5, 0.5]),
    'LinkedIn company page header'),
  entry('02_Social_Covers', 'Facebook_Cover_820x312.png', 820, 312, wordmark(PAPER, INK, [0.5, 0.5]),
    'Facebook page cover'),
  entry('02_Social_Covers', 'X_Twitter_Header_1500x500.png', 1500, 500, wordmark(PAPER, INK, [0.5, 0.5]),
    'X (Twitter) header'),
  entry('02_Social_Covers', 'YouTube_Channel_Art_2560x1440_safe1546x423.png', 2560, 1440,
    wordmark(PAPER, INK, [0.8, 0.8], [1546, 423]),
    'YouTube channel art (the wordmark stays in the centred 1546 x 423)'),

  // 03 Social post templates: ink ground, paper wordmark.
  entry('03_Social_Post_Templates', 'Instagram_Square_Post_1080x1080.png', 1080, 1080, wordmark(PAPER, INK, [0.6, 0.4]),
    'Instagram and LinkedIn square post'),
  entry('03_Social_Post_Templates', 'Instagram_Portrait_1080x1350.png', 1080, 1350, wordmark(PAPER, INK, [0.6, 0.4]),
    'Instagram portrait post'),
  entry('03_Social_Post_Templates', 'Story_Reel_TikTok_1080x1920.png', 1080, 1920, wordmark(PAPER, INK, [0.6, 0.4]),
    'Instagram story, Reel or TikTok cover'),
  entry('03_Social_Post_Templates', 'Landscape_Post_1200x675.png', 1200, 675, wordmark(PAPER, INK, [0.6, 0.4]),
    'X, LinkedIn or Facebook landscape post'),

  // 04 Web and app icons: the monogram.
  entry('04_Web_App_Icons', 'favicon.ico', 32, 32, ROUNDED_AVATAR, 'Browser tab (32 px PNG in an ICO container)'),
  ...[16, 32, 48, 64].map((n) => square('04_Web_App_Icons', `favicon_${n}_${n}x${n}.png`, n, ROUNDED_AVATAR,
    `Browser tab, ${n} px`)),
  square('04_Web_App_Icons', 'AppleTouch_180_180x180.png', 180, AVATAR, 'iPhone home screen (iOS rounds the corners)'),
  square('04_Web_App_Icons', 'PWA_192_192x192.png', 192, ROUNDED_AVATAR, 'Installable web app; the e-mail header logo'),
  square('04_Web_App_Icons', 'PWA_maskable_512_512x512.png', 512, AVATAR,
    'Installable web app, maskable (the Q stays in the centre 80%)'),
  square('04_Web_App_Icons', 'AppStore_1024_1024x1024.png', 1024, AVATAR, 'App store listing icon (no transparency)'),
  square('04_Web_App_Icons', 'mark_transparent_1024.png', 1024, monogram(INK), 'Monogram Q, ink, no background'),
  square('04_Web_App_Icons', 'icon_256_256x256.png', 256, monogram(INK), 'Monogram Q, ink, no background (small)'),

  // 05 Logo lockups: the wordmark alone, centred.
  lockup('05_Logo_Lockups', 'horizontal_OnLight_transparent.png', wordmark(INK),
    'Default wordmark on white or light grounds'),
  lockup('05_Logo_Lockups', 'horizontal_OnDark_transparent.png', wordmark(PAPER),
    'Wordmark on ink, navy, photographs or any dark ground'),
  lockup('05_Logo_Lockups', 'horizontal_Black_Mono_transparent.png', wordmark(BLACK),
    'One colour: print, fax, engraving'),
  lockup('05_Logo_Lockups', 'horizontal_White_Mono_transparent.png', wordmark(WHITE),
    'One colour, white, for dark or photographic grounds'),
  lockup('05_Logo_Lockups', 'horizontal_on_white.png', wordmark(INK, WHITE), 'Ready-made wordmark on a white ground'),
  lockup('05_Logo_Lockups', 'horizontal_on_navy.png', wordmark(PAPER, INK),
    'Ready-made wordmark on an ink ground (name kept from the old kit)'),
  square('05_Logo_Lockups', 'mark_only_transparent_1200.png', 1200, monogram(INK), 'Monogram Q, ink, on light grounds'),
  square('05_Logo_Lockups', 'mark_white_transparent_1200.png', 1200, monogram(WHITE),
    'Monogram Q, white, on dark or photographic grounds'),

  // 06 Print: the business card carries the wordmark only (no name, no contact details).
  entry('06_Print_Business_Card', 'business_card_front_1125x675.png', 1125, 675, wordmark(INK, WHITE, [0.6, 0.6]),
    'Business card front (300 DPI, with bleed)'),
  entry('06_Print_Business_Card', 'business_card_back_1125x675.png', 1125, 675, wordmark(PAPER, INK, [0.6, 0.6]),
    'Business card back (300 DPI, with bleed)'),
  lockup('06_Print_Business_Card', 'logo_horizontal_on_white_print.png', wordmark(INK, WHITE),
    'Letterhead and invoices, on white'),
  lockup('06_Print_Business_Card', 'logo_horizontal_transparent_print.png', wordmark(INK),
    'Letterhead and invoices, transparent'),

  // 07 Trademark and licence artwork.
  square('07_Trademark_and_License', 'BRAND_SQUARE_color_2000.png', 2000, AVATAR, 'Trade-licence and trademark square'),
  lockup('07_Trademark_and_License', 'LOCKUP_black_on_white.png', wordmark(BLACK, WHITE),
    'Trademark filing, black and white'),
  lockup('07_Trademark_and_License', 'LOCKUP_color_on_white.png', wordmark(INK, WHITE),
    'Trademark filing, colour on white'),
  lockup('07_Trademark_and_License', 'LOCKUP_color_transparent.png', wordmark(INK),
    'Trademark filing, colour, transparent'),
  square('07_Trademark_and_License', 'MARK_black_on_white_2000.png', 2000, monogram(BLACK, WHITE),
    'Trademark filing, monogram Q, black on white'),
  square('07_Trademark_and_License', 'MARK_color_on_white_2000.png', 2000, monogram(INK, WHITE),
    'Trademark filing, monogram Q, colour on white'),
  square('07_Trademark_and_License', 'MARK_black_transparent_2000.png', 2000, monogram(BLACK),
    'Trademark filing, monogram Q, black, transparent'),
  square('07_Trademark_and_License', 'MARK_color_transparent_2000.png', 2000, monogram(INK),
    'Trademark filing, monogram Q, colour, transparent'),

  // 08 Vector source: PDFs only, with outlined glyphs.
  lockup('08_Vector_Source', 'lockup_color.pdf', wordmark(INK), 'Wordmark, colour, PDF (outlined text)'),
  lockup('08_Vector_Source', 'lockup_black.pdf', wordmark(BLACK), 'Wordmark, black, PDF (outlined text)'),
  square('08_Vector_Source', 'mark_color.pdf', 1000, monogram(INK), 'Monogram Q, colour, PDF (outlined)'),
  square('08_Vector_Source', 'mark_black.pdf', 1000, monogram(BLACK), 'Monogram Q, black, PDF (outlined)'),

  // Storage-root files that code reads by fixed name (see README.md, "Storage paths").
  lockup('', 'qd_lockup_dark.png', wordmark(INK),
    'Storage root: ink wordmark for light pages (letterhead.html, pdf_native fallback)'),
  square('', 'icon_192.png', 192, ROUNDED_AVATAR, 'Storage root: monogram icon 192 px (code_email.ts logo)'),
];

const r3 = (n) => +n.toFixed(3);

// Ink metrics in em, read from Chromium's canvas at 100 px. Ink, not advance: the Q has a tail and
// Quotes overhangs its box, so a centre taken from advances sits visibly off.
async function measureInk(page) {
  return page.evaluate(async (family) => {
    await document.fonts.load(`700 100px ${family}`);
    await document.fonts.load(`300 100px ${family}`);
    const ctx = document.createElement('canvas').getContext('2d');
    const metrics = (weight, text, spacing) => {
      ctx.font = `${weight} 100px ${family}`;
      ctx.letterSpacing = `${spacing}px`;
      return ctx.measureText(text);
    };
    const quotes = metrics(700, 'Quotes', -2.6);
    const done = metrics(300, 'Done', -2.6);
    const q = metrics(700, 'Q', 0);
    const cap = metrics(700, 'H', 0).actualBoundingBoxAscent;
    const left = -quotes.actualBoundingBoxLeft;
    const right = quotes.width + done.actualBoundingBoxRight;
    return {
      word: { left: left / 100, width: (right - left) / 100 },
      q: { left: -q.actualBoundingBoxLeft / 100, width: (q.actualBoundingBoxLeft + q.actualBoundingBoxRight) / 100 },
      cap: cap / 100,
    };
  }, FONT_FAMILY);
}

// The wordmark: its ink box fits inside fitW x fitH (font size from the tighter of the two), and the
// cap height is centred on cy. Returned as SVG text, so no font is needed beyond the embedded one.
function wordmarkSvg(ink, cx, cy, fitW, fitH, colour) {
  const fs = Math.min(fitW / ink.word.width, fitH / ink.cap);
  const x = cx - (ink.word.width * fs) / 2 - ink.word.left * fs;
  const y = cy + (ink.cap * fs) / 2;
  return `<text x="${r3(x)}" y="${r3(y)}" font-family="${FONT_FAMILY}" font-size="${r3(fs)}"`
    + ` letter-spacing="${r3(TRACKING * fs)}" fill="${colour}">`
    + '<tspan font-weight="700">Quotes</tspan><tspan font-weight="300">Done</tspan></text>';
}

// The Q: a font size of 72% of the square, its ink centred across, its cap height centred down and
// then lifted 2% of the square so it reads as centred to the eye.
function monogramSvg(ink, size, colour) {
  const fs = MONOGRAM_SIZE * size;
  const x = size / 2 - (ink.q.width * fs) / 2 - ink.q.left * fs;
  const y = size / 2 + (ink.cap * fs) / 2 - MONOGRAM_LIFT * size;
  return `<text x="${r3(x)}" y="${r3(y)}" font-family="${FONT_FAMILY}" font-size="${r3(fs)}" font-weight="700"`
    + ` fill="${colour}">Q</text>`;
}

function groundRect(colour, w, h, radius = 0) {
  return colour ? `<rect width="${w}" height="${h}" rx="${r3(radius * w)}" fill="${colour}"/>` : '';
}

function drawBody(ink, e) {
  const { draw, w, h } = e;
  if (draw.kind === 'wordmark') {
    const [areaW, areaH] = draw.safe ?? [w, h];
    return groundRect(draw.ground, w, h)
      + wordmarkSvg(ink, w / 2, h / 2, draw.fit[0] * areaW, draw.fit[1] * areaH, draw.ink);
  }
  return groundRect(draw.ground, w, h, draw.radius) + monogramSvg(ink, w, draw.ink);
}

// A page that holds one canvas of size w x h. The font is embedded, so no installed font is used.
function pageHtml(fontBase64, w, h, body) {
  return `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face { font-family: ${FONT_FAMILY}; font-weight: 100 900;
  src: url(data:font/woff2;base64,${fontBase64}) format("woff2"); }
@page { size: ${w}px ${h}px; margin: 0; }
html, body { margin: 0; padding: 0; overflow: hidden; background: transparent; }
svg { display: block; }
</style></head><body><svg ${SVG_NS} width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg></body></html>`;
}

async function renderPng(page, fontBase64, ink, e) {
  await page.setViewportSize({ width: e.w, height: e.h });
  await page.setContent(pageHtml(fontBase64, e.w, e.h, drawBody(ink, e)));
  await page.evaluate(() => document.fonts.ready);
  return page.screenshot({
    type: 'png',
    omitBackground: !e.draw.ground,
    clip: { x: 0, y: 0, width: e.w, height: e.h },
  });
}

async function renderPdf(page, fontBase64, ink, e) {
  await page.setContent(pageHtml(fontBase64, e.w, e.h, drawBody(ink, e)));
  await page.evaluate(() => document.fonts.ready);
  return page.pdf({ width: `${e.w}px`, height: `${e.h}px`, printBackground: true, pageRanges: '1' });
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

async function renderBytes(page, fontBase64, ink, e) {
  const ext = extname(e.file);
  if (ext === '.pdf') return renderPdf(page, fontBase64, ink, e);
  const png = await renderPng(page, fontBase64, ink, e);
  assertPngSize(png, e);
  return ext === '.ico' ? icoFile(png, e.w) : png;
}

async function writeEntry(page, fontBase64, ink, e) {
  const path = join(OUT, e.dir, e.file);
  await mkdir(dirname(path), { recursive: true });
  const bytes = await renderBytes(page, fontBase64, ink, e);
  await writeFile(path, bytes);
  return { path, bytes: bytes.length };
}

function whereToUse() {
  const lines = ENTRIES.map((e) => {
    const dir = e.dir ? `${e.dir}/` : '';
    const size = extname(e.file) === '.pdf' ? 'vector' : `${e.w} x ${e.h}`;
    return `${dir}${e.file}  ${size}  ${e.use}`;
  });
  return ['QUOTESDONE LOGO KIT  ·  WHERE TO USE WHAT', '', ...lines, ''].join('\n');
}

async function main() {
  const fontBase64 = (await readFile(FONT_FILE)).toString('base64');
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  try {
    const page = await browser.newPage({ deviceScaleFactor: 1 });
    await page.setContent(pageHtml(fontBase64, 1, 1, ''));
    const ink = await measureInk(page);
    for (const e of ENTRIES) {
      const { path, bytes } = await writeEntry(page, fontBase64, ink, e);
      console.log(`${relative(ROOT, path)}  ${bytes} bytes`);
    }
    await writeFile(join(OUT, 'WHERE_TO_USE.txt'), whereToUse());
    console.log(`wrote ${ENTRIES.length} files and brand/kit/WHERE_TO_USE.txt`);
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
