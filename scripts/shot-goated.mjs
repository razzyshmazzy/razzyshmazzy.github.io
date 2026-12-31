// One-off helper that captured public/screenshots/goatedcontext.png (the card
// thumbnail) from the repo's GitHub page. Reusable for other card art — change
// the URL + output path. Needs Playwright available ad hoc:
//   npm i -D playwright && npx playwright install chromium
//   node scripts/shot-goated.mjs
import { chromium } from 'playwright';
const b = await chromium.launch();
// Match existing card art aspect (~2780x1492 ≈ 1.86:1): 1400x752 @2x = 2800x1504
const ctx = await b.newContext({ viewport: { width: 1400, height: 752 }, deviceScaleFactor: 2 });
const page = await ctx.newPage();
await page.goto('https://github.com/razzyshmazzy/goatedcontext', { waitUntil: 'networkidle' });
await page.waitForTimeout(1500);
// Dismiss any cookie/consent banner if present (best-effort).
for (const label of ['Accept', 'Accept all', 'Got it']) {
  const btn = page.getByRole('button', { name: label }).first();
  if (await btn.isVisible().catch(()=>false)) { await btn.click().catch(()=>{}); break; }
}
await page.waitForTimeout(400);
await page.screenshot({ path: 'public/screenshots/goatedcontext.png' }); // viewport clip
await b.close();
console.log('saved public/screenshots/goatedcontext.png');
