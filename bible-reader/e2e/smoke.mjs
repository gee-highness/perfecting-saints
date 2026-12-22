// End-to-end smoke test against the production build. Run: npm run build && npm run test:e2e
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';

const PORT = 4179;
const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { stdio: 'ignore' });
const url = `http://localhost:${PORT}/`;
const fail = (m) => { throw new Error(m); };
const check = (ok, m) => { console.log(ok ? 'ok  ' : 'FAIL', m); if (!ok) process.exitCode = 1; };

try {
  for (let i = 0; i < 40; i++) { try { if ((await fetch(url)).ok) break; } catch { /* starting */ } await new Promise(r => setTimeout(r, 500)); }
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  const ctx = await browser.newContext({ viewport: { width: 390, height: 800 } });
  const p = await ctx.newPage();
  p.on('pageerror', e => { console.log('pageerror', e.message); process.exitCode = 1; });
  p.on('dialog', d => d.accept(d.type() === 'prompt' ? 'a long passphrase' : undefined));

  await p.goto(url);
  await p.waitForSelector('#main-content', { timeout: 90000 });
  check(true, 'app loads');

  await p.evaluate(() => navigator.serviceWorker.ready);
  await p.waitForTimeout(8000);

  // Study resources: use them online once (the service worker caches them), then verify they work offline.
  const studyChecks = async (label) => {
    await p.locator('#verse-1 p').click({ button: 'right' }); await p.getByRole('button', { name: "Word study (Strong's)", exact: true }).click();
    await p.waitForSelector('button[aria-label^="created: Strong"]', { timeout: 20000 }); await p.click('button[aria-label^="created: Strong"]');
    await p.waitForSelector("text=STRONG'S H1254", { timeout: 20000 });
    check(true, `Strong's word study ${label}`);
    await p.keyboard.press('Escape');
    await p.click('button[aria-label="More options"]'); await p.getByRole('menuitem', { name: 'Commentary', exact: true }).click();
    await p.waitForSelector('text=VERSE 1', { timeout: 20000 });
    check(await p.locator('text=Matthew Henry').count() > 0, `commentary ${label}`);
    await p.keyboard.press('Escape');
  };
  await studyChecks('online');
  await ctx.setOffline(true); await p.reload(); await p.waitForSelector('#main-content', { timeout: 30000 });
  check(true, 'app reloads while offline');
  await studyChecks('offline');

  await p.click('button[aria-label="More options"]'); await p.click('text=Reading plans');
  await p.locator('button:has-text("Start")').first().click();
  check(await p.locator("text=Today's reading").count() > 0, 'reading plan starts');
  await p.keyboard.press('Escape');

  await p.locator('#verse-1 p').click({ button: 'right' }); await p.getByRole('button', { name: 'Cross-references', exact: true }).click();
  await p.waitForSelector('text=John 1:1', { timeout: 20000 });
  check(true, 'cross-references work offline');
  await p.keyboard.press('Escape');

  await p.locator('#verse-1 p').click({ button: 'right' }); await p.getByRole('button', { name: 'Add note', exact: true }).click();
  await p.fill('textarea[aria-label=Note]', 'smoke'); await p.click('text=Save note');
  check(await p.locator('text=smoke').count() > 0, 'notes save');
  await p.keyboard.press('Escape');

  await p.click('button[aria-label="Settings"]');
  for (const tab of ['Reading', 'Audio', 'Bible', 'Goals', 'Data']) { await p.click(`role=tab[name="${tab}"]`); }
  check(true, 'settings tabs open');
  await browser.close();
} catch (e) { console.error(e.message); process.exitCode = 1; }
finally { server.kill(); }
