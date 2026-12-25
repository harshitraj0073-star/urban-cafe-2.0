const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const URL = process.env.QA_URL || 'http://localhost:4173/';
const SHOTS_DIR = path.resolve(__dirname, '../shots');
const CHECKPOINTS = [0.0, 0.14, 0.24, 0.32, 0.48, 0.64, 0.74, 0.85, 0.99];
fs.mkdirSync(SHOTS_DIR, { recursive: true });

function sha256(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex').slice(0, 16);
}

(async () => {
  const launchOpts = { headless: true };
  if (process.env.PLAYWRIGHT_EXECUTABLE_PATH) {
    launchOpts.executablePath = process.env.PLAYWRIGHT_EXECUTABLE_PATH;
  }
  const browser = await chromium.launch(launchOpts);
  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    const pageErrors = [];
    const consoleErrors = [];
    const failedRequests = [];

    page.on('pageerror', (err) => pageErrors.push(err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('response', (res) => {
      if (res.status() >= 400) failedRequests.push(`${res.status()} ${res.url()}`);
    });

    await page.goto(URL, { waitUntil: 'networkidle' });

    // Wait for all 240 frames to finish decoding (up to 15s)
    await page.waitForFunction(
      () => window.__UC_DEBUG__ && window.__UC_DEBUG__.loadedCount >= 240,
      { timeout: 15000 }
    );
    await page.waitForTimeout(400);

    const initialDebug = await page.evaluate(() => window.__UC_DEBUG__);

    // Scroll .uc-scroll-stage to the 9 exact checkpoints
    const canvasLocator = page.locator('#scene');
    const checkpointResults = [];
    const hashes = new Set();

    for (let i = 0; i < CHECKPOINTS.length; i++) {
      const p = CHECKPOINTS[i];
      await page.evaluate((prog) => {
        const stage = document.querySelector('.uc-scroll-stage');
        const stageTop = stage ? stage.offsetTop : 0;
        const stageScrollable = stage
          ? Math.max(1, stage.offsetHeight - window.innerHeight)
          : Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        window.scrollTo(0, Math.round(stageTop + stageScrollable * prog));
      }, p);
      await page.waitForTimeout(700);

      await page.screenshot({ path: path.join(SHOTS_DIR, `cp-${i}.png`) });
      const canvasBuf = await canvasLocator.screenshot();
      const hash = sha256(canvasBuf);
      hashes.add(hash);

      const dbg = await page.evaluate(() => window.__UC_DEBUG__);
      checkpointResults.push({
        checkpoint: i,
        progress: p,
        lastDrawnFrame: dbg ? dbg.lastDrawnFrame : null,
        chapter: dbg ? dbg.chapter : null,
        canvasSha256: hash,
      });
    }

    // Reverse scroll straight back to 0.00
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(800);
    const reverseDebug = await page.evaluate(() => window.__UC_DEBUG__);

    // Scroll down past .uc-scroll-stage into #menu, #hours, #contact
    await page.evaluate(() => {
      const el = document.getElementById('menu-grid-root') || document.getElementById('uc-editorial-below');
      if (el) el.scrollIntoView({ behavior: 'instant', block: 'start' });
    });
    await page.waitForTimeout(600);

    const editorialCheck = await page.evaluate(() => {
      const header = document.querySelector('header, .header');
      const navRoot = document.getElementById('chapter-nav-root');
      let headerNavCollision = false;
      if (header && navRoot) {
        const hr = header.getBoundingClientRect();
        const nr = navRoot.getBoundingClientRect();
        headerNavCollision = !(hr.right <= nr.left || hr.left >= nr.right || hr.bottom <= nr.top || hr.top >= nr.bottom);
      }
      const cards = Array.from(document.querySelectorAll('.uc-dish-card'));
      const imgs = cards.map((c) => c.querySelector('img')).filter(Boolean);
      const allLoadedGt200 = imgs.length === 8 && imgs.every((img) => img.complete && img.naturalWidth > 200);
      const imgWidths = imgs.map((img) => img.naturalWidth);
      return {
        headerNavCollision,
        cardCount: cards.length,
        allLoadedGt200,
        imgWidths,
      };
    });

    // Test adding a dish to tray + submitting reservation form
    const addBtn = page.locator('.uc-dish-card button').first();
    await addBtn.click();
    await page.waitForTimeout(200);

    await page.evaluate(() => {
      const el = document.getElementById('contact');
      if (el) el.scrollIntoView({ behavior: 'instant', block: 'start' });
    });
    await page.waitForTimeout(300);

    const trayText = await page.locator('#reservation-tray-root').innerText();
    await page.fill('#fullName', 'QA Tester');
    await page.fill('#phone', '9876543210');
    await page.fill('#email', 'qa@urbancafe.test');
    await page.selectOption('#guests', '2');
    const today = new Date().toISOString().slice(0, 10);
    await page.fill('#resDate', today);
    await page.selectOption('#resTime', 'evening');
    await page.locator('#reservationForm button[type="submit"]').click();
    await page.waitForTimeout(300);

    const formConfirmed = await page.evaluate(() => {
      const conf = document.querySelector('[data-form-confirmation]') || document.getElementById('booking-confirmation');
      if (!conf) return false;
      const s = window.getComputedStyle(conf);
      return !conf.hidden && s.display !== 'none';
    });

    console.log(
      JSON.stringify(
        {
          loadedCount: initialDebug ? initialDebug.loadedCount : null,
          totalFrames: initialDebug ? initialDebug.totalFrames : null,
          uniqueCanvasHashes: hashes.size,
          checkpoints: checkpointResults,
          reverseToZero: {
            lastDrawnFrame: reverseDebug ? reverseDebug.lastDrawnFrame : null,
            chapter: reverseDebug ? reverseDebug.chapter : null,
          },
          editorialCheck,
          trayHasItem: trayText.includes('₹') && !trayText.toLowerCase().includes('no dishes'),
          formConfirmed,
          pageErrors,
          consoleErrors,
          failedRequests,
        },
        null,
        2
      )
    );
    await context.close();
  } finally {
    await browser.close();
  }
})();
