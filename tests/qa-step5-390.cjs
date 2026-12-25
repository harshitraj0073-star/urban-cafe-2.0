const { chromium } = require('playwright');

const URL = process.env.QA_URL || 'http://localhost:4173/';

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
    const frame404s = [];
    const allFailedRequests = [];

    page.on('pageerror', (err) => pageErrors.push(err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('response', (res) => {
      if (res.status() >= 400) {
        allFailedRequests.push(`${res.status()} ${res.url()}`);
        if (res.url().includes('/frames/')) frame404s.push(`${res.status()} ${res.url()}`);
      }
    });

    await page.goto(URL, { waitUntil: 'networkidle' });
    await page.waitForTimeout(1000);

    const debugInit = await page.evaluate(() => window.__UC_DEBUG__);

    const scrollToStageProgress = async (p, waitMs = 700) => {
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

    // 2. Dish callouts at 166/389, 200/389, 214/389
    const dishChecks = [];
    for (const target of [
      { frame: 166, expected: 'Herb Potato Wedges' },
      { frame: 200, expected: 'Creamy Mushroom Alfredo' },
      { frame: 214, expected: 'Baked New York Cheesecake' },
    ]) {
      await scrollToStageProgress(target.frame / 389, 750);
      const info = await page.evaluate(() => ({
        frame: window.__UC_DEBUG__?.lastDrawnFrame,
        callout: document.getElementById('uc-dish-callout')?.innerText.replace(/\s+/g, ' ').trim() || '',
      }));
      dishChecks.push({
        targetFrame: target.frame,
        actualFrame: info.frame,
        expected: target.expected,
        matched: info.callout.includes(target.expected),
        callout: info.callout,
      });
    }

    // 3. Booklet hold at 342/389
    await scrollToStageProgress(342 / 389, 850);
    const bookletCheck = await page.evaluate(() => {
      const overlay = document.getElementById('uc-booklet-overlay');
      const leftPage = overlay?.querySelector('.uc-booklet-page--left');
      const promoBtn = Array.from(overlay?.querySelectorAll('button') || []).find((b) =>
        b.textContent.includes('URBANBRUNCH')
      );
      if (!overlay) return { found: false };
      const os = window.getComputedStyle(overlay);
      const or = overlay.getBoundingClientRect();
      const lr = leftPage ? leftPage.getBoundingClientRect() : or;
      const br = promoBtn ? promoBtn.getBoundingClientRect() : null;
      return {
        found: true,
        frame: window.__UC_DEBUG__?.lastDrawnFrame,
        visible: parseFloat(os.opacity) > 0.9 && os.pointerEvents === 'auto',
        opacity: parseFloat(os.opacity),
        promoBtnFound: Boolean(promoBtn),
        promoBtnNotClipped: br ? br.bottom <= lr.bottom + 1 && br.bottom <= or.bottom + 1 : false,
        promoBtnBottom: br ? Math.round(br.bottom) : null,
        leftPageBottom: Math.round(lr.bottom),
        overlayBottom: Math.round(or.bottom),
      };
    });

    console.log(
      JSON.stringify(
        {
          totalFrames: debugInit?.totalFrames ?? null,
          loadedCount: debugInit?.loadedCount ?? null,
          dishChecks,
          bookletCheck,
          pageErrors,
          consoleErrors,
          frame404s,
          allFailedRequests,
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
