// Renders the QuotesDone brand kit into brand/kit/ from one table of outputs.
//
// Run from the repository root:  node scripts/brand/make_kit.mjs
//
// The brand (3 Dec 2026): the logo is the full word "QuotesDone" everywhere, squares included.
// The ring-and-check symbol is retired, and so is the Q monogram.
//   Colours: ink #10151c and paper #f4f6f8; one-colour versions in black #0A0A0A and white #FFFFFF.
//   Wordmark: "QuotesDone", "Quotes" in Montserrat 700 and "Done" in 300, tracking -0.026em.
//   On a square the word is one line, centred, about 78% of the square's width.
//
// Rasters and PDFs are drawn by headless Chromium through the playwright package in node_modules.
// Montserrat is read from public/fonts and embedded in each page, so no installed font is used.
// SVGs are written as text. The wordmark lockups (mark_color, mark_black, mark_white; 1859 x 460) embed
// Montserrat as base64 in a <style> @font-face, so they render with no font installed. brand_square_bg.svg
// is one ink rectangle. PDFs outline their glyphs through Chromium's page.pdf().
// brand/kit/_bucket_root/ holds the files the brand bucket serves at its root: they are uploaded to the
// bucket root, not under kit/. brand/kit/bucket_manifest.json maps every bucket path to its file; it is
// written last, from the files on disk.
//
// CHROMIUM_PATH (optional) names a Chromium binary to use instead of the one playwright expects.
// Leave it unset when the playwright package has its own browser installed.

import { chromium } from 'playwright';
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, extname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT = join(ROOT, 'brand', 'kit');
const BUCKET_ROOT = '_bucket_root';
const FONT_FILE = join(ROOT, 'public', 'fonts', 'montserrat-latin.woff2');
const FONT_FAMILY = "'Montserrat QD'";
const SVG_NS = 'xmlns="http://www.w3.org/2000/svg"';

const INK = '#10151c';
const PAPER = '#f4f6f8';
const BLACK = '#0A0A0A';
const WHITE = '#FFFFFF';

const TRACKING = -0.026; // em, the letter-spacing of the wordmark
const SQUARE_WORD_WIDTH = 0.78; // the word's width on a square, as a share of the square's width
const ROUND = 0.2; // corner radius of a rounded square, as a share of its width

// Draw specs. A wordmark is the word, fitted into a box of `fit` (width and height shares of the canvas,
// or of `safe` when given), centred on the canvas, on `ground` (null is transparent), with corners `radius`.
// A `trim` spec is the word alone, left-aligned and sized to the canvas height (see fitWord).
const wordmark = (ink, ground = null, fit = [0.8, 0.8], safe = null, radius = 0) => ({
  ink, ground, fit, safe, radius,
});
const SQUARE_WORD = (ink, ground = null) => wordmark(ink, ground, [SQUARE_WORD_WIDTH, 1]);
const TILE = SQUARE_WORD(PAPER, INK);
const ROUNDED_TILE = wordmark(PAPER, INK, [SQUARE_WORD_WIDTH, 1], null, ROUND);
const TRIMMED = (ink) => ({ ...wordmark(ink), trim: true });
const GROUND = (ground) => wordmark(null, ground);

const entry = (dir, file, w, h, draw, use) => ({ dir, file, w, h, draw, use });
const square = (dir, file, n, draw, use) => entry(dir, file, n, n, draw, use);
const lockup = (dir, file, draw, use) => entry(dir, file, 1859, 460, draw, use);

// Avatars: the word on an ink square, one file per platform.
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
  ...AVATAR_FILES.map(([file, n, use]) => square('01_Social_Avatars', file, n, TILE, use)),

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
  entry('03_Social_Post_Templates', 'Instagram_Square_Post_1080x1080.png', 1080, 1080,
    wordmark(PAPER, INK, [0.6, 0.4]), 'Instagram and LinkedIn square post'),
  entry('03_Social_Post_Templates', 'Instagram_Portrait_1080x1350.png', 1080, 1350,
    wordmark(PAPER, INK, [0.6, 0.4]), 'Instagram portrait post'),
  entry('03_Social_Post_Templates', 'Story_Reel_TikTok_1080x1920.png', 1080, 1920,
    wordmark(PAPER, INK, [0.6, 0.4]), 'Instagram story, Reel or TikTok cover'),
  entry('03_Social_Post_Templates', 'Landscape_Post_1200x675.png', 1200, 675,
    wordmark(PAPER, INK, [0.6, 0.4]), 'X, LinkedIn or Facebook landscape post'),

  // 04 Web and app icons: the word on a square.
  entry('04_Web_App_Icons', 'favicon.ico', 32, 32, ROUNDED_TILE, 'Browser tab (32 px PNG in an ICO container)'),
  ...[16, 32, 48, 64].map((n) => square('04_Web_App_Icons', `favicon_${n}_${n}x${n}.png`, n, ROUNDED_TILE,
    `Browser tab, ${n} px`)),
  square('04_Web_App_Icons', 'AppleTouch_180_180x180.png', 180, TILE, 'iPhone home screen (iOS rounds the corners)'),
  square('04_Web_App_Icons', 'PWA_192_192x192.png', 192, ROUNDED_TILE, 'Installable web app; the e-mail header logo'),
  square('04_Web_App_Icons', 'PWA_maskable_512_512x512.png', 512, TILE,
    'Installable web app, maskable (the wordmark stays in the centre 80%)'),
  square('04_Web_App_Icons', 'AppStore_1024_1024x1024.png', 1024, TILE, 'App store listing icon (no transparency)'),
  square('04_Web_App_Icons', 'mark_transparent_1024.png', 1024, SQUARE_WORD(INK),
    'Wordmark on a square, ink, no background'),
  square('04_Web_App_Icons', 'icon_256_256x256.png', 256, SQUARE_WORD(INK),
    'Wordmark on a square, ink, no background (small)'),

  // 05 Logo lockups: the wordmark alone, centred; the trimmed pair is the word alone, left-aligned.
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
  entry('05_Logo_Lockups', 'horizontal_OnDark_trimmed.png', 1612, 180, TRIMMED(PAPER),
    'Word alone, paper, left-aligned, ink 178 px high on a 1612 x 180 canvas (size by height)'),
  entry('05_Logo_Lockups', 'horizontal_OnLight_trimmed.png', 1612, 180, TRIMMED(INK),
    'Word alone, ink, left-aligned, ink 178 px high on a 1612 x 180 canvas (size by height)'),
  square('05_Logo_Lockups', 'mark_only_transparent_1200.png', 1200, SQUARE_WORD(INK),
    'Wordmark on a square, ink, on light grounds'),
  square('05_Logo_Lockups', 'mark_white_transparent_1200.png', 1200, SQUARE_WORD(WHITE),
    'Wordmark on a square, white, on dark or photographic grounds'),

  // 06 Print: the business card carries the wordmark only (no name, no contact details).
  entry('06_Print_Business_Card', 'business_card_FRONT_1125x675_300dpi_bleed.png', 1125, 675,
    wordmark(INK, WHITE, [0.6, 0.6]), 'Business card front (300 DPI, with bleed)'),
  entry('06_Print_Business_Card', 'business_card_BACK_1125x675_300dpi_bleed.png', 1125, 675,
    wordmark(PAPER, INK, [0.6, 0.6]), 'Business card back (300 DPI, with bleed)'),
  lockup('06_Print_Business_Card', 'logo_horizontal_on_white_print.png', wordmark(INK, WHITE),
    'Letterhead and invoices, on white'),
  lockup('06_Print_Business_Card', 'logo_horizontal_transparent_print.png', wordmark(INK),
    'Letterhead and invoices, transparent'),

  // 07 Trademark and licence artwork.
  square('07_Trademark_and_License', 'BRAND_SQUARE_color_2000.png', 2000, TILE, 'Trade-licence and trademark square'),
  square('07_Trademark_and_License', 'ORIGINAL_approved_master_800.png', 800, TILE,
    'Approved master, 800 px: the word in paper on ink, as the avatar tile'),
  lockup('07_Trademark_and_License', 'LOCKUP_black_on_white.png', wordmark(BLACK, WHITE),
    'Trademark filing, black and white'),
  lockup('07_Trademark_and_License', 'LOCKUP_color_on_white.png', wordmark(INK, WHITE),
    'Trademark filing, colour on white'),
  lockup('07_Trademark_and_License', 'LOCKUP_color_transparent.png', wordmark(INK),
    'Trademark filing, colour, transparent'),
  square('07_Trademark_and_License', 'MARK_black_on_white_2000.png', 2000, SQUARE_WORD(BLACK, WHITE),
    'Trademark filing, wordmark on a square, black on white'),
  square('07_Trademark_and_License', 'MARK_color_on_white_2000.png', 2000, SQUARE_WORD(INK, WHITE),
    'Trademark filing, wordmark on a square, colour on white'),
  square('07_Trademark_and_License', 'MARK_black_transparent_2000.png', 2000, SQUARE_WORD(BLACK),
    'Trademark filing, wordmark on a square, black, transparent'),
  square('07_Trademark_and_License', 'MARK_color_transparent_2000.png', 2000, SQUARE_WORD(INK),
    'Trademark filing, wordmark on a square, colour, transparent'),

  // 08 Vector source: wordmark SVGs (font embedded), the ink square, and PDFs with outlined glyphs.
  lockup('08_Vector_Source', 'mark_color.svg', wordmark(INK), 'Wordmark lockup, colour, vector (font embedded)'),
  lockup('08_Vector_Source', 'mark_black.svg', wordmark(BLACK), 'Wordmark lockup, black, vector (font embedded)'),
  lockup('08_Vector_Source', 'mark_white.svg', wordmark(WHITE), 'Wordmark lockup, white, vector (font embedded)'),
  entry('08_Vector_Source', 'brand_square_bg.svg', 800, 800, GROUND(INK), 'Ink square, vector (background only)'),
  lockup('08_Vector_Source', 'lockup_color.pdf', wordmark(INK), 'Wordmark, colour, PDF (outlined text)'),
  lockup('08_Vector_Source', 'lockup_black.pdf', wordmark(BLACK), 'Wordmark, black, PDF (outlined text)'),
  square('08_Vector_Source', 'mark_color.pdf', 1000, SQUARE_WORD(INK), 'Wordmark on a square, colour, PDF (outlined)'),
  square('08_Vector_Source', 'mark_black.pdf', 1000, SQUARE_WORD(BLACK), 'Wordmark on a square, black, PDF (outlined)'),

  // Bucket root: the files the brand bucket serves at its root, read by exact path (see README.md).
  square(BUCKET_ROOT, 'apple-touch.png', 180, TILE, 'Apple touch icon, the word on an ink square (iOS rounds it)'),
  square(BUCKET_ROOT, 'favicon-16.png', 16, ROUNDED_TILE, 'Browser tab, 16 px'),
  square(BUCKET_ROOT, 'favicon-32.png', 32, ROUNDED_TILE, 'Browser tab, 32 px'),
  entry(BUCKET_ROOT, 'favicon.ico', 32, 32, ROUNDED_TILE, 'Browser tab (32 px PNG in an ICO container)'),
  square(BUCKET_ROOT, 'icon_192.png', 192, TILE, 'App icon, the word on a square, 192 px (code_email.ts logo)'),
  square(BUCKET_ROOT, 'qd_maskable_512.png', 512, TILE, 'Maskable app icon, the word on a square, 512 px'),
  square(BUCKET_ROOT, 'qd_mark_256.png', 256, ROUNDED_TILE, 'The word on a rounded ink tile, 256 px'),
  square(BUCKET_ROOT, 'wa_avatar_640_v2.png', 640, TILE, 'WhatsApp avatar, version 2 (opaque)'),
  square(BUCKET_ROOT, 'wa_avatar_640_v3.png', 640, TILE, 'WhatsApp avatar, version 3 (opaque)'),
  entry(BUCKET_ROOT, 'logo.png', 1240, 280, wordmark(INK, WHITE), 'Ink wordmark centred on white, opaque'),
  lockup(BUCKET_ROOT, 'qd_lockup_dark.png', wordmark(PAPER),
    'Paper wordmark, transparent: for dark grounds (pdf_native fallback in the navy band)'),
  lockup(BUCKET_ROOT, 'qd_lockup_light.png', wordmark(INK), 'Ink wordmark, transparent: for light grounds'),
  square(BUCKET_ROOT, 'qd_mark.png', 2000, SQUARE_WORD(INK), 'The word on a square, ink, transparent'),
  square(BUCKET_ROOT, 'qd_mark_white.png', 1200, SQUARE_WORD(WHITE), 'The word on a square, white, transparent'),
];

const r3 = (n) => +n.toFixed(3);

// Ink metrics in em, read from Chromium's canvas at 100 px. Ink, not advance: Quotes overhangs its box,
// so a centre taken from advances sits visibly off.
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
    const cap = metrics(700, 'H', 0).actualBoundingBoxAscent;
    const left = -quotes.actualBoundingBoxLeft;
    const right = quotes.width + done.actualBoundingBoxRight;
    return { word: { left: left / 100, width: (right - left) / 100 }, cap: cap / 100 };
  }, FONT_FAMILY);
}

// The wordmark as SVG text, its left edge at x and its baseline at y.
function wordText(x, y, size, colour) {
  return `<text x="${r3(x)}" y="${r3(y)}" font-family="${FONT_FAMILY}" font-size="${r3(size)}"`
    + ` letter-spacing="${r3(TRACKING * size)}" fill="${colour}">`
    + '<tspan font-weight="700">Quotes</tspan><tspan font-weight="300">Done</tspan></text>';
}

// The wordmark: its ink box fits inside fitW x fitH (font size from the tighter of the two), and the
// cap height is centred on cy. Returned as SVG text, so no font is needed beyond the embedded one.
function wordmarkSvg(ink, cx, cy, fitW, fitH, colour) {
  const fs = Math.min(fitW / ink.word.width, fitH / ink.cap);
  const x = cx - (ink.word.width * fs) / 2 - ink.word.left * fs;
  const y = cy + (ink.cap * fs) / 2;
  return wordText(x, y, fs, colour);
}

function groundRect(colour, w, h, radius = 0) {
  return colour ? `<rect width="${w}" height="${h}" rx="${r3(radius * w)}" fill="${colour}"/>` : '';
}

// `placed` is the position of a trimmed wordmark (see fitWord); every other file centres the word in its box.
// A ground with no word (the square background) is a plain rectangle.
function drawBody(ink, e, placed) {
  const { draw, w, h } = e;
  if (draw.trim) return wordText(placed.x, placed.y, placed.size, draw.ink);
  const [areaW, areaH] = draw.safe ?? [w, h];
  return groundRect(draw.ground, w, h, draw.radius)
    + (draw.ink ? wordmarkSvg(ink, w / 2, h / 2, draw.fit[0] * areaW, draw.fit[1] * areaH, draw.ink) : '');
}

// The @font-face that embeds Montserrat, so no installed font is needed to show the wordmark.
function fontFace(fontBase64) {
  return `@font-face { font-family: ${FONT_FAMILY}; font-weight: 100 900;`
    + ` src: url(data:font/woff2;base64,${fontBase64}) format("woff2"); }`;
}

// An SVG document. A file that carries the word brings its own font; the ground needs none.
function svgFile(ink, e, fontBase64) {
  const style = e.draw.ink ? `<style>${fontFace(fontBase64)}</style>` : '';
  const size = `viewBox="0 0 ${e.w} ${e.h}" width="${e.w}" height="${e.h}"`;
  return `<svg ${SVG_NS} ${size}>${style}${drawBody(ink, e)}</svg>\n`;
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

async function renderPng(page, fontBase64, ink, e, placed) {
  return renderBody(page, fontBase64, e.w, e.h, drawBody(ink, e, placed), !e.draw.ground || e.draw.radius > 0);
}

async function renderPdf(page, fontBase64, ink, e) {
  await page.setContent(pageHtml(fontBase64, e.w, e.h, drawBody(ink, e)));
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

// The trimmed wordmark: its ink is the canvas height less 1 px at each edge, starts at x = 0, and is no wider
// than the canvas. The size comes from a probe render's measured ink, and the final render is measured again:
// it must start at x <= 2, with at most 4 px spare at the top and at the bottom.
async function fitWord(page, fontBase64, e) {
  const PROBE = 200;
  const PW = 2400;
  const PH = 400;
  const ox = 100;
  const oy = 300;
  const probe = await renderBody(page, fontBase64, PW, PH, wordText(ox, oy, PROBE, e.draw.ink), true);
  const b = await inkBox(page, probe, PW, PH);
  const k = Math.min((e.h - 2) / (b.y1 - b.y0), e.w / (b.x1 - b.x0));
  const placed = {
    size: PROBE * k,
    x: -(b.x0 - ox) * k,
    y: (e.h - (b.y1 - b.y0) * k) / 2 - (b.y0 - oy) * k,
  };
  const png = await renderBody(page, fontBase64, e.w, e.h, drawBody(null, e, placed), true);
  const f = await inkBox(page, png, e.w, e.h);
  if (f.x0 > 2 || f.y0 > 4 || e.h - f.y1 > 4) {
    throw new Error(`${e.file}: ink box ${JSON.stringify(f)} is not left-aligned within ${e.w}x${e.h}`);
  }
  return placed;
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
  if (ext === '.svg') return Buffer.from(svgFile(ink, e, fontBase64));
  const placed = e.draw.trim ? await fitWord(page, fontBase64, e) : undefined;
  const png = await renderPng(page, fontBase64, ink, e, placed);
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

// The bucket manifest: every file of the kit, read back from disk, under the path the bucket serves it at.
// A file under _bucket_root/ is served at the bucket root; every other file is served under kit/.
const NOT_IN_MANIFEST = new Set(['README.md', 'bucket_manifest.json']);
async function writeManifest() {
  const dirents = await readdir(OUT, { recursive: true, withFileTypes: true });
  const pairs = dirents
    .filter((d) => d.isFile())
    .map((d) => relative(OUT, join(d.parentPath, d.name)))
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
