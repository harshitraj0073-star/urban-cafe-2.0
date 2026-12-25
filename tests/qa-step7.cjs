const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const URL = process.env.QA_URL || 'http://localhost:4173/';
const SHOTS_DIR = path.resolve(__dirname, '../shots');
fs.mkdirSync(SHOTS_DIR, { recursive: true });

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
    const failedRequests = [];

    page.on('pageerror', (err) => pageErrors.push(err.message));
    page.on('response', (res) => {
      if (res.status() >= 400) failedRequests.push(`${res.status()} ${res.url()}`);
    });

    await page.goto(URL, { waitUntil: 'networkidle' });
    await page.waitForTimeout(1500);

    const scrollToStageProgress = async (p, waitMs = 650) => {
      await page.evaluate((prog) => {
        const stage = document.querySelector('.uc-scroll-stage');
        const stageTop = stage ? stage.offsetTop : 0;
        const stageScrollable = stage
          ? Math.max(1, stage.offsetHeight - window.innerHeight)
          : Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        window.scrollTo(0, Math.round(stageTop + stageScrollable * prog));
      }, p);
      await page.waitForTimeout(waitMs);
    };

    // 1. Dish-by-Dish Callouts (frames 92, 113, 134)
    const dishTargets = [
      { frame: 92, shot: 'dish-1.png', add: true },
      { frame: 113, shot: 'dish-2.png', add: false },
      { frame: 134, shot: 'dish-3.png', add: false },
    ];
    const dishResults = [];
    for (const dt of dishTargets) {
      await scrollToStageProgress(dt.frame / 239, 750);
      const calloutText = await page.locator('#uc-dish-callout').innerText();
      await page.screenshot({ path: path.join(SHOTS_DIR, dt.shot) });
      let added = false;
      if (dt.add) {
        await page.locator('#uc-dish-callout button').first().click();
        await page.waitForTimeout(250);
        added = true;
      }
      dishResults.push({
        targetFrame: dt.frame,
        actualFrame: await page.evaluate(() => window.__UC_DEBUG__?.lastDrawnFrame),
        calloutText: calloutText.replace(/\s+/g, ' ').trim(),
        clickedAdd: added,
      });
    }

    // 2. Interactive 2-Page Open Booklet (frame 210)
    await scrollToStageProgress(210 / 239, 850);
    const bookletState = await page.evaluate(() => {
      const el = document.getElementById('uc-booklet-overlay');
      if (!el) return { found: false };
      const s = window.getComputedStyle(el);
      return {
        found: true,
        opacity: parseFloat(s.opacity),
        pointerEvents: s.pointerEvents,
        leftHasLatte: el.innerText.includes('Iced Spanish Latte') && el.innerText.includes('179'),
        frame: window.__UC_DEBUG__?.lastDrawnFrame,
      };
    });

    // Type directly into Right Page inputs of #uc-booklet-overlay
    const bookletName = page.locator('#uc-booklet-overlay input[data-sync-field="fullName"]').first();
    const bookletEmail = page.locator('#uc-booklet-overlay input[data-sync-field="email"]').first();
    const bookletDate = page.locator('#uc-booklet-overlay input[data-sync-field="resDate"]').first();
    await bookletName.fill('Aarav Sharma');
    await bookletEmail.fill('aarav@example.com');
    await bookletDate.fill('2026-12-30');
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(SHOTS_DIR, 'booklet-interactive.png') });

    // 3. Zero 01 · EXTERIOR Flash Bug (40 fine steps from p=0.60 to p=1.00)
    const exteriorFlashes = [];
    for (let step = 0; step <= 40; step++) {
      const p = 0.6 + (0.4 * step) / 40;
      await scrollToStageProgress(p, 40);
      const ch = await page.evaluate(() => window.__UC_DEBUG__?.chapter);
      if (ch === 'exterior') {
        exteriorFlashes.push({ step, p: Number(p.toFixed(4)), chapter: ch });
      }
    }

    // 4. Scroll down to #contact & #menu — check real-time mirror + 8/8 menu images
    await page.evaluate(() => {
      const el = document.getElementById('contact');
      if (el) el.scrollIntoView({ behavior: 'instant', block: 'start' });
    });
    await page.waitForTimeout(400);

    const mirrorCheck = await page.evaluate(() => ({
      fullName: document.getElementById('fullName')?.value || '',
      email: document.getElementById('email')?.value || '',
      resDate: document.getElementById('resDate')?.value || '',
    }));

    const menuImgs = await page.evaluate(() => {
      const cards = Array.from(document.querySelectorAll('.uc-dish-card'));
      const imgs = cards.map((c) => c.querySelector('img')).filter(Boolean);
      return {
        cardCount: cards.length,
        loadedGt200Count: imgs.filter((i) => i.complete && i.naturalWidth > 200).length,
      };
    });

    console.log(
      JSON.stringify(
        {
          dishResults,
          bookletState,
          mirrorCheck,
          mirrorPass:
            mirrorCheck.fullName === 'Aarav Sharma' &&
            mirrorCheck.email === 'aarav@example.com' &&
            mirrorCheck.resDate === '2026-12-30',
          exteriorFlashesCount: exteriorFlashes.length,
          exteriorFlashes,
          menuImgs,
          pageErrors,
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
