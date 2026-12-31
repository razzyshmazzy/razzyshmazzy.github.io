// One-off asset generator (not part of the build). The *-white.png outputs are
// committed, so you only need this to regenerate them. Run against the dev
// server with Playwright available ad hoc:
//   npm i -D playwright && npx playwright install chromium
//   npm run dev   # (separate terminal)
//   node scripts/whiten-assets.mjs
//
// Convert the PHAGE logo + subtitle from "black ink on opaque white" into
// white ink on a TRANSPARENT background, so they sit cleanly on the starfield
// without needing mix-blend-mode (which our stacking context would isolate).
// Luminance of each source pixel becomes transparency: white field → alpha 0,
// black ink → alpha 255 (anti-aliased edges keep their partial coverage).
import { chromium } from 'playwright';
import { writeFileSync } from 'fs';

const JOBS = [
  { url: 'http://localhost:3000/phage-art/phage-logo.png', out: 'public/phage-art/phage-logo-white.png' },
  { url: 'http://localhost:3000/phage-art/phage-subtitle.png', out: 'public/phage-art/phage-subtitle-white.png' },
];

const b = await chromium.launch();
const page = await b.newPage();
await page.goto('http://localhost:3000', { waitUntil: 'domcontentloaded' });

for (const job of JOBS) {
  const dataUrl = await page.evaluate(async (src) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    await new Promise((res, rej) => {
      img.onload = res;
      img.onerror = rej;
      img.src = src;
    });
    const c = document.createElement('canvas');
    c.width = img.naturalWidth;
    c.height = img.naturalHeight;
    const g = c.getContext('2d');
    g.drawImage(img, 0, 0);
    const d = g.getImageData(0, 0, c.width, c.height);
    const px = d.data;
    for (let i = 0; i < px.length; i += 4) {
      const r = px[i], gg = px[i + 1], bb = px[i + 2], a = px[i + 3];
      const lum = 0.299 * r + 0.587 * gg + 0.114 * bb; // 0 = ink, 255 = white field
      px[i] = 255;
      px[i + 1] = 255;
      px[i + 2] = 255;
      px[i + 3] = Math.round((a / 255) * (255 - lum));
    }
    g.putImageData(d, 0, 0);
    return c.toDataURL('image/png');
  }, job.url);

  const base64 = dataUrl.replace(/^data:image\/png;base64,/, '');
  writeFileSync(job.out, Buffer.from(base64, 'base64'));
  console.log(`wrote ${job.out}`);
}

await b.close();
