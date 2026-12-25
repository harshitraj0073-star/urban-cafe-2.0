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
    await page.waitForTimeout(800);

    // 1. Frame 0 Hero + Header + Chapter scrub bar
    const heroCheck = await page.evaluate(() => {
      const header = document.querySelector('header, .header');
      const headerHeight = header ? Math.round(header.getBoundingClientRect().height) : -1;
      const chapterBar = document.getElementById('chapter-nav-root');
      const chapterButtons = chapterBar ? chapterBar.querySelectorAll('button').length : 0;
      const caption = document.getElementById('uc-scene-caption');
      return {
        headerHeight,
        headerOk: headerHeight > 0 && headerHeight <= 56,
        chapterButtons,
        hasCaption: Boolean(caption && caption.textContent.trim().length > 0),
        hasCanvas: Boolean(document.getElementById('scene')),
      };
    });
    await page.screenshot({ path: path.join(SHOTS_DIR, 'v2-hero.png') });

    // 2. Click chapter button (e.g. chapter 5 = menu) and confirm scroll jumps cleanly
    const scrollBefore = await page.evaluate(() => window.scrollY);
    const chButtons = page.locator('#chapter-nav-root button');
    const btnCount = await chButtons.count();
    let chapterClickJump = { clicked: false, scrollBefore, scrollAfter: scrollBefore, jumped: false };
    if (btnCount >= 5) {
      await chButtons.nth(4).click();
      await page.waitForTimeout(900);
      const scrollAfter = await page.evaluate(() => window.scrollY);
      chapterClickJump = {
        clicked: true,
        scrollBefore: Math.round(scrollBefore),
        scrollAfter: Math.round(scrollAfter),
        jumped: Number.isFinite(scrollAfter) && scrollAfter > scrollBefore + 100,
      };
    }

    // 3. Booklet hold (frames 204-217, progress ~0.88)
    await page.evaluate(() => {
      const stage = document.querySelector('.uc-scroll-stage');
      if (stage) {
        const rect = stage.getBoundingClientRect();
        const stageTop = window.scrollY + rect.top;
        const stageScrollable = Math.max(1, stage.offsetHeight - window.innerHeight);
        window.scrollTo(0, Math.round(stageTop + stageScrollable * 0.88));
      } else {
        const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        window.scrollTo(0, Math.round(maxScroll * 0.88));
      }
    });
    await page.waitForTimeout(900);
    const bookletCheck = await page.evaluate(() => {
      const panel = document.getElementById('uc-booklet-panel');
      if (!panel) return { found: false, visible: false };
      const s = window.getComputedStyle(panel);
      return {
        found: true,
        visible: s.display !== 'none' && s.visibility !== 'hidden' && parseFloat(s.opacity) > 0.5,
        opacity: s.opacity,
        classes: panel.className,
      };
    });
    await page.screenshot({ path: path.join(SHOTS_DIR, 'v2-booklet.png') });

    // 4. Zone B Menu (#uc-editorial-below)
    await page.evaluate(() => {
      const el = document.getElementById('menu-grid-root') || document.getElementById('uc-editorial-below');
      if (el) el.scrollIntoView({ behavior: 'instant', block: 'start' });
    });
    await page.waitForTimeout(800);
    const menuCheck = await page.evaluate(() => {
      const below = document.getElementById('uc-editorial-below');
      const bg = below ? window.getComputedStyle(below).backgroundColor : null;
      const cards = Array.from(document.querySelectorAll('.uc-dish-card'));
      const imgs = cards.map((c) => c.querySelector('img')).filter(Boolean);
      const loadedImgs = imgs.filter((img) => img.complete && img.naturalWidth > 0).length;
      const brokenImgs = imgs.filter((img) => !img.complete || img.naturalWidth === 0).map((i) => i.getAttribute('src'));
      return {
        editorialBg: bg,
        cardCount: cards.length,
        imgCount: imgs.length,
        loadedImgs,
        brokenImgs,
      };
    });
    await page.screenshot({ path: path.join(SHOTS_DIR, 'v2-menu.png') });

    console.log(
      JSON.stringify(
        {
          heroCheck,
          chapterClickJump,
          bookletCheck,
          menuCheck,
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
