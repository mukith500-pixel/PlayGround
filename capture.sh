#!/usr/bin/env bash
set -euo pipefail

cd "$(/usr/bin/dirname "$0")"

: "${CAPTURE_URL:?Set CAPTURE_URL}" 
: "${CAPTURE_DIR:?Set CAPTURE_DIR}"
mkdir -p "$CAPTURE_DIR"

/usr/bin/time -p node <<'EOF'
const fs = require('fs');
const path = require('path');

(async () => {
  let browser;
  try {
    const runtime = path.join(process.env.HOME, '.local/share/omgithub-playwright');
    const { createRequire } = require('node:module');
    const runtimeRequire = createRequire(path.join(runtime, 'package.json'));
    const { chromium } = runtimeRequire('playwright');

    const configPath = path.join(runtime, 'linux.json');
    const config = fs.existsSync(configPath) ? JSON.parse(fs.readFileSync(configPath, 'utf8')) : {};
    if (process.platform === 'linux') {
      const displayFile = path.join(runtime, 'display');
      if (fs.existsSync(displayFile)) process.env.DISPLAY ||= ':' + fs.readFileSync(displayFile, 'utf8').trim();
    }

    try {
      browser = await chromium.launch({ ...(config.browser?.launchOptions || {}), headless: true, timeout: 30000 });
    } catch (error) {
      console.error('Temporary browser infrastructure failure:', error.message);
      process.exit(75);
    }

    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    let response;
    try {
      response = await page.goto(process.env.CAPTURE_URL, { waitUntil: 'domcontentloaded', timeout: 30000 });
    } catch (error) {
      console.error('Temporary navigation failure:', error.message);
      process.exit(75);
    }
    if (!response || !response.ok()) throw new Error(`Rendering navigation defect: HTTP ${response ? response.status() : 'no response'}`);

    await page.waitForTimeout(4000);
    await page.screenshot({ path: path.join(process.env.CAPTURE_DIR, 'final-desktop.png'), fullPage: true });

    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(1500);
    await page.screenshot({ path: path.join(process.env.CAPTURE_DIR, 'final-mobile.png'), fullPage: true });

    const desktop = path.join(process.env.CAPTURE_DIR, 'final-desktop.png');
    const mobile = path.join(process.env.CAPTURE_DIR, 'final-mobile.png');
    for (const file of [desktop, mobile]) {
      if (!fs.existsSync(file) || fs.statSync(file).size < 1000) throw new Error(`Rendering defect: screenshot missing or blank: ${file}`);
    }
  } catch (error) {
    console.error('Capture/rendering defect:', error.message);
    process.exitCode = 1;
  } finally {
    if (browser) await browser.close().catch(() => {});
  }
})();
EOF
