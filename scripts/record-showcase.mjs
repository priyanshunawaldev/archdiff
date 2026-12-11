import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const BASE_URL = process.env.APP_URL || 'http://localhost:5174';
const OUTPUT_DIR = path.resolve('demo-output');
const RAW_VIDEO_DIR = path.join(OUTPUT_DIR, 'raw-video');
const QA_REPORT_PATH = path.join(OUTPUT_DIR, 'qa-report.md');
const RAW_WEBM_PATH = path.join(OUTPUT_DIR, 'showcase-raw.webm');

fs.mkdirSync(RAW_VIDEO_DIR, { recursive: true });

const consoleErrors = [];
const pageErrors = [];
const failedRequests = [];
const httpErrors = [];

async function run() {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1920, height: 1080 },
    recordVideo: {
      dir: RAW_VIDEO_DIR,
      size: { width: 1920, height: 1080 },
    },
    permissions: ['clipboard-read', 'clipboard-write'],
  });

  const page = await context.newPage();

  // Inject visible red cursor dot + click highlight ring for LinkedIn demo clarity
  await page.addInitScript(() => {
    const style = document.createElement('style');
    style.textContent = `
      #demo-cursor-dot {
        position: fixed;
        top: 0;
        left: 0;
        width: 14px;
        height: 14px;
        border-radius: 9999px;
        background: rgba(239, 68, 68, 0.9);
        border: 2px solid #ffffff;
        box-shadow: 0 0 8px rgba(239, 68, 68, 0.65);
        pointer-events: none;
        z-index: 2147483647;
        transform: translate(-50%, -50%);
        transition: transform 0.08s ease-out;
        display: none;
      }
      #demo-click-ring {
        position: fixed;
        top: 0;
        left: 0;
        width: 34px;
        height: 34px;
        border-radius: 9999px;
        border: 2.5px solid rgba(239, 68, 68, 0.85);
        pointer-events: none;
        z-index: 2147483646;
        transform: translate(-50%, -50%) scale(0.4);
        opacity: 0;
        transition: transform 0.28s ease-out, opacity 0.28s ease-out;
      }
    `;

    const mount = () => {
      if (!document.head || !document.body) return;
      if (!document.head.contains(style)) document.head.appendChild(style);

      const dot = document.createElement('div');
      dot.id = 'demo-cursor-dot';
      const ring = document.createElement('div');
      ring.id = 'demo-click-ring';
      document.body.appendChild(dot);
      document.body.appendChild(ring);

      window.addEventListener(
        'mousemove',
        (e) => {
          dot.style.display = 'block';
          dot.style.left = `${e.clientX}px`;
          dot.style.top = `${e.clientY}px`;
        },
        { passive: true }
      );

      window.addEventListener(
        'mousedown',
        (e) => {
          ring.style.transition = 'none';
          ring.style.left = `${e.clientX}px`;
          ring.style.top = `${e.clientY}px`;
          ring.style.transform = 'translate(-50%, -50%) scale(0.4)';
          ring.style.opacity = '0.95';
          void ring.offsetWidth;
          ring.style.transition = 'transform 0.32s ease-out, opacity 0.32s ease-out';
          ring.style.transform = 'translate(-50%, -50%) scale(1.3)';
          ring.style.opacity = '0';
        },
        { passive: true }
      );
    };

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', mount);
    } else {
      mount();
    }
  });

  // QA listeners
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      consoleErrors.push(msg.text());
    }
  });
  page.on('pageerror', (err) => {
    pageErrors.push(err.message);
  });
  page.on('requestfailed', (req) => {
    failedRequests.push(`${req.method()} ${req.url()} (${req.failure()?.errorText || 'failed'})`);
  });
  page.on('response', (res) => {
    if (res.status() >= 400) {
      httpErrors.push(`${res.status()} ${res.url()}`);
    }
  });

  const smoothClick = async (locator) => {
    await locator.scrollIntoViewIfNeeded();
    const box = await locator.boundingBox();
    if (box) {
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 12 });
    }
    await locator.click();
  };

  // --- Act 1: Landing, Instant Search & Tabs ---
  await page.goto(BASE_URL, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1200);

  const searchInput = page.getByLabel('Search engineering problems and articles');
  await smoothClick(searchInput);
  await searchInput.pressSequentially('sharding', { delay: 60 });
  await page.waitForTimeout(1200);

  // Clear search and test smart question chip
  await searchInput.fill('');
  await page.waitForTimeout(600);

  const notionChip = page.getByRole('button', { name: 'how did Notion scale Postgres?', exact: true });
  await smoothClick(notionChip);
  await page.waitForTimeout(1200);

  // Toggle chip off to restore browse view
  await smoothClick(notionChip);
  await page.waitForTimeout(800);

  // Show All Articles tab briefly, then back to Compare Problems
  await smoothClick(page.getByRole('tab', { name: /All Articles/i }));
  await page.waitForTimeout(1200);
  await smoothClick(page.getByRole('tab', { name: /Compare Problems/i }));
  await page.waitForTimeout(900);

  // --- Act 2: Problem Deep Dive, Filters & View Toggle ---
  await smoothClick(page.getByRole('link', { name: /Database Sharding/i }));
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(1200);

  const stackSelect = page.getByLabel('Filter by technology stack');
  await smoothClick(stackSelect);
  const stackOptions = await stackSelect.locator('option').allTextContents();
  const targetStack = stackOptions.find((opt) => opt !== 'All stacks') || 'all';
  await stackSelect.selectOption(targetStack);
  await page.waitForTimeout(1200);

  const resetBtn = page.getByRole('button', { name: 'Reset' });
  if (await resetBtn.isVisible()) {
    await smoothClick(resetBtn);
    await page.waitForTimeout(900);
  }

  // Toggle Cards view and back to Table view
  await smoothClick(page.getByLabel('Cards view'));
  await page.waitForTimeout(1200);

  await smoothClick(page.getByLabel('Table view'));
  await page.waitForTimeout(1200);

  // --- Act 3: Inspect Case Study Drawer ---
  const firstRow = page.locator('tbody tr').first();
  await smoothClick(firstRow);
  await page.waitForTimeout(1400);

  const drawerScroll = page.locator('[role="dialog"] .overflow-y-auto').first();
  if (await drawerScroll.isVisible()) {
    await drawerScroll.evaluate((el) => el.scrollBy({ top: 320, behavior: 'smooth' }));
    await page.waitForTimeout(1200);
  }

  await smoothClick(page.getByLabel('Close case study details'));
  await page.waitForTimeout(900);

  // --- Act 4: Side-by-Side Architecture Diff & RFC Export ---
  const checkboxes = page.locator('tbody tr input[type="checkbox"]');
  const checkboxCount = Math.min(await checkboxes.count(), 3);
  for (let i = 0; i < checkboxCount; i++) {
    await smoothClick(checkboxes.nth(i));
    await page.waitForTimeout(450);
  }
  await page.waitForTimeout(800);

  await smoothClick(page.getByRole('button', { name: /Compare Selected/i }));
  await page.waitForTimeout(1400);

  await smoothClick(page.getByRole('button', { name: /Copy as Markdown/i }));
  await page.waitForTimeout(1200);

  await smoothClick(page.getByLabel('Close comparison drawer'));
  await page.waitForTimeout(900);

  // --- Act 5: Dark Mode, Submit a Post & About Modals ---
  await smoothClick(page.getByLabel('Toggle color theme'));
  await page.waitForTimeout(1200);

  await smoothClick(page.getByRole('button', { name: /Submit a Post/i }));
  await page.waitForTimeout(1000);

  const urlInput = page.locator('#submit-post-url');
  await smoothClick(urlInput);
  await urlInput.pressSequentially('https://stripe.com/blog/idempotency', { delay: 60 });

  const noteInput = page.locator('#submit-post-note');
  await smoothClick(noteInput);
  await noteInput.pressSequentially('Great breakdown of idempotency keys at scale.', { delay: 60 });
  await page.waitForTimeout(1200);

  await smoothClick(page.getByLabel('Close modal'));
  await page.waitForTimeout(800);

  await smoothClick(page.getByRole('button', { name: /About & Opt-out/i }));
  await page.waitForTimeout(1200);
  await smoothClick(page.getByLabel('Close modal'));
  await page.waitForTimeout(800);

  // Navigate back to Home and toggle back to Light Mode
  await smoothClick(page.getByRole('link', { name: /ArchDiff/i }));
  await page.waitForTimeout(1200);

  await smoothClick(page.getByLabel('Toggle color theme'));
  await page.waitForTimeout(1200);

  const videoPath = await page.video().path();
  await context.close();
  await browser.close();

  if (videoPath && fs.existsSync(videoPath)) {
    fs.copyFileSync(videoPath, RAW_WEBM_PATH);
  }

  // Write QA report
  const totalIssues =
    consoleErrors.length + pageErrors.length + failedRequests.length + httpErrors.length;
  const qaLines = [
    '# ArchDiff Showcase QA Report',
    '',
    `- **Target URL**: ${BASE_URL}`,
    `- **Viewport**: 1920x1080`,
    `- **Recorded At**: ${new Date().toISOString()}`,
    `- **Total Issues**: ${totalIssues}`,
    '',
    '## Console Errors',
    consoleErrors.length ? consoleErrors.map((e) => `- ${e}`).join('\n') : '- None',
    '',
    '## Page Errors (Uncaught Exceptions)',
    pageErrors.length ? pageErrors.map((e) => `- ${e}`).join('\n') : '- None',
    '',
    '## Failed Network Requests',
    failedRequests.length ? failedRequests.map((e) => `- ${e}`).join('\n') : '- None',
    '',
    '## HTTP >= 400 Responses',
    httpErrors.length ? httpErrors.map((e) => `- ${e}`).join('\n') : '- None',
    '',
  ];
  fs.writeFileSync(QA_REPORT_PATH, qaLines.join('\n'), 'utf8');
  console.log(`Saved raw recording to: ${RAW_WEBM_PATH}`);
  console.log(`Saved QA report to: ${QA_REPORT_PATH}`);
  console.log(`Total QA issues: ${totalIssues}`);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
