// test:visual needs Playwright's Chromium (full or headless shell). Where
// neither is installed, say so in one line and fail, instead of failing
// every spec before a page loads.

import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const full = chromium.executablePath();
const match = full.match(/^(.*)[\\/]chromium-(\d+)[\\/]/);
const installed = fs.existsSync(full) || (match && fs.existsSync(match[1]) &&
  fs.readdirSync(match[1]).some((name) => name === `chromium_headless_shell-${match[2]}` &&
    fs.readdirSync(path.join(match[1], name)).length > 0));
if (!installed) {
  console.error('test:visual did not run: Playwright Chromium is not installed here (npx playwright install --only-shell chromium). Baselines are regenerated on a Mac, not in cloud sessions.');
  process.exit(2);
}
