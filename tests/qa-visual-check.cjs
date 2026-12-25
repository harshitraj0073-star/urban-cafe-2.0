const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const URL = process.env.QA_URL || 'http://localhost:4173/';
const SHOTS_DIR = path.resolve(__dirname, '../shots');
fs.mkdirSync(SHOTS_DIR, { recursive: true });

async function inspectViewport(browser, vp, captureShots) {
  const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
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
  await page.waitForTimeout(800);

  if (captureShots && vp.name === 'desktop') {
    await page.screenshot({ path: path.join(SHOTS_DIR, 'desktop-hero.png') });
  } else if (captureShots && vp.name === 'split') {
    await page.screenshot({ path: path.join(SHOTS_DIR, 'split-hero.png') });
  }

  // 1. Header check
  const headerInfo = await page.evaluate(() => {
    const header = document.querySelector('header') || document.querySelector('.navbar');
    if (!header) return { found: false };
    const rect = header.getBoundingClientRect();
    const links = Array.from(header.querySelectorAll('a, button')).filter((el) => {
      const s = window.getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return s.display !== 'none' && s.visibility !== 'hidden' && r.width > 0 && r.height > 0;
    });
    const tops = links.map((el) => Math.round(el.getBoundingClientRect().top));
    const wrapped = tops.length > 1 ? Math.max(...tops) - Math.min(...tops) > 16 : false;
    return {
      found: true,
      height: Math.round(rect.height),
      singleRow: rect.height <= 64 && !wrapped,
      wrapped,
      visibleControls: links.length,
    };
  });

  // 2. Scroll to Menu & Booklet for screenshots + overlap + broken images
  const scrollToProgress = async (p) => {
    await page.evaluate((prog) => {
      const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      window.scrollTo(0, Math.round(maxScroll * prog));
    }, p);
    await page.waitForTimeout(700);
  };

  if (captureShots && vp.name === 'desktop') {
    await scrollToProgress(0.45);
    await page.screenshot({ path: path.join(SHOTS_DIR, 'desktop-menu.png') });
    await scrollToProgress(0.84);
    await page.screenshot({ path: path.join(SHOTS_DIR, 'desktop-booklet.png') });
  }

  // 3. Broken visible images check
  const imageCheck = await page.evaluate(() => {
    const imgs = Array.from(document.querySelectorAll('img'));
    const visible = imgs.filter((img) => {
      const s = window.getComputedStyle(img);
      return s.display !== 'none' && s.visibility !== 'hidden' && parseFloat(s.opacity) > 0;
    });
    const broken = visible
      .filter((img) => !img.complete || img.naturalWidth === 0)
      .map((img) => img.getAttribute('src'));
    return { totalImgs: imgs.length, visibleImgs: visible.length, brokenCount: broken.length, broken };
  });

  // 4. Chapter dots overlap check
  const dotOverlap = await page.evaluate(() => {
    const navRoot = document.getElementById('chapter-nav-root');
    if (!navRoot) return { found: false, overlaps: [] };
    const dots = Array.from(navRoot.querySelectorAll('button, .uc-chapter-dot'));
    const targets = Array.from(document.querySelectorAll('.uc-dish-card, .menu-card, .uc-veg-badge, .veg-badge, .uc-form-card, .form-card, h1, h2, h3, p'));
    const overlaps = [];
    for (const d of dots) {
      const dr = d.getBoundingClientRect();
      if (dr.width === 0 || dr.height === 0) continue;
      for (const t of targets) {
        if (navRoot.contains(t)) continue;
        const s = window.getComputedStyle(t);
        if (s.display === 'none' || s.visibility === 'hidden' || parseFloat(s.opacity) === 0) continue;
        const tr = t.getBoundingClientRect();
        if (tr.width === 0 || tr.height === 0) continue;
        const intersects = !(dr.right <= tr.left || dr.left >= tr.right || dr.bottom <= tr.top || dr.top >= tr.bottom);
        if (intersects) {
          overlaps.push({
            dot: d.getAttribute('aria-label') || d.textContent.trim(),
            target: `${t.tagName.toLowerCase()}.${(t.className || '').toString().trim().slice(0, 30)}`,
          });
        }
      }
    }
    return { found: true, dotCount: dots.length, overlapCount: overlaps.length, sampleOverlaps: overlaps.slice(0, 5) };
  });

  await context.close();
  return {
    viewport: `${vp.width}x${vp.height}`,
    headerInfo,
    imageCheck,
    dotOverlap,
    pageErrors,
    consoleErrors,
    failedRequests,
  };
}

(async () => {
  const launchOpts = { headless: true };
  if (process.env.PLAYWRIGHT_EXECUTABLE_PATH) {
    launchOpts.executablePath = process.env.PLAYWRIGHT_EXECUTABLE_PATH;
  }
  const browser = await chromium.launch(launchOpts);
  try {
    const desktop = await inspectViewport(browser, { name: 'desktop', width: 1440, height: 900 }, true);
    const split = await inspectViewport(browser, { name: 'split', width: 720, height: 900 }, true);
    console.log(JSON.stringify({ desktop, split }, null, 2));
  } finally {
    await browser.close();
  }
})();
