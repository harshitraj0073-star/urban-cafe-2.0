const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const URL = 'http://localhost:4173/?debug=1';
const OUT_DIR = path.join(__dirname, 'phase8_screenshots');

(async () => {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const browser = await chromium.launch();
  const report = { viewports: {}, checks: {} };

  for (const vp of [
    { name: '1280x720', width: 1280, height: 720 },
    { name: '1440x900', width: 1440, height: 900 },
    { name: '1920x1080', width: 1920, height: 1080 },
  ]) {
    const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: 2 });
    const page = await ctx.newPage();
    const errors = [];
    const notFound = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('response', (r) => { if (r.status() === 404) notFound.push(r.url()); });

    await page.goto(URL, { waitUntil: 'networkidle' });
    await page.waitForTimeout(1500);

    const scrollToFrame = async (f) => {
      await page.evaluate((frame) => {
        const stage = document.querySelector('.uc-scroll-stage');
        const maxScroll = stage.offsetHeight - window.innerHeight;
        window.scrollTo(0, Math.round((frame / 389) * maxScroll));
      }, f);
      await page.waitForTimeout(600);
    };

    // 1. Booklet alignment at frame 342
    await scrollToFrame(342);
    await page.screenshot({ path: path.join(OUT_DIR, `booklet_${vp.name}.png`) });
    const bookletBounds = await page.evaluate(() => {
      const left = document.querySelector('.uc-booklet-page--left')?.getBoundingClientRect();
      const right = document.querySelector('.uc-booklet-page--right')?.getBoundingClientRect();
      const promo = document.querySelector('[data-booklet-promo]')?.getBoundingClientRect();
      const submit = document.querySelector('.uc-ink-submit')?.getBoundingClientRect();
      return { left, right, promo, submit };
    });

    report.viewports[vp.name] = {
      errors: errors.length,
      notFound: notFound.length,
      bookletVisible: await page.locator('#uc-booklet-overlay.is-visible').count(),
      promoInsideLeft: bookletBounds.promo && bookletBounds.left
        ? bookletBounds.promo.bottom <= bookletBounds.left.bottom + 2
        : false,
      submitInsideRight: bookletBounds.submit && bookletBounds.right
        ? bookletBounds.submit.bottom <= bookletBounds.right.bottom + 2
        : false,
    };

    if (vp.name === '1440x900') {
      // 2. Chilli Cheese Toast (Blender 343 -> web 171) & Hot Brownie (Blender 442 -> web 220)
      await scrollToFrame(171);
      const toastName = await page.locator('.uc-dish-callout-name').textContent().catch(() => null);
      await page.screenshot({ path: path.join(OUT_DIR, 'dish_toast.png') });

      await scrollToFrame(220);
      const brownieName = await page.locator('.uc-dish-callout-name').textContent().catch(() => null);
      await page.screenshot({ path: path.join(OUT_DIR, 'dish_brownie.png') });

      // 3. Seating zone + Pre-order unified Special Request
      await scrollToFrame(250); // 06 Seating
      await page.click('[data-zone-id="power-desk"]');
      await scrollToFrame(150); // Fresh Mint Lemonade
      await page.click('[data-callout-add="fresh-mint-lemonade"]');
      await page.waitForTimeout(100);
      await page.click('[data-callout-add="fresh-mint-lemonade"]');

      await scrollToFrame(342);
      const bookletReq = await page.locator('#uc-booklet-overlay [data-sync-field="specialRequests"]').inputValue();
      const bottomReq = await page.locator('#specialRequests').inputValue();
      const lattePrice = await page.locator('.uc-menu-card:has-text("Iced Spanish Latte") .uc-menu-price').textContent().catch(() => null);

      report.checks = {
        toastName,
        brownieName,
        bookletReq,
        bottomReq,
        unifiedMatch: bookletReq === bottomReq && bookletReq.includes('Power Desk') && bookletReq.includes('Fresh Mint Lemonade x2'),
        lattePrice,
      };
    }

    await ctx.close();
  }

  await browser.close();
  console.log(JSON.stringify(report, null, 2));
})();
