import { test, expect } from '@playwright/test';

test('Server home page loads and displays correct data', async ({ page }) => {
  await page.goto('http://localhost:3000');
  await expect(page.locator('.nav-logo-text')).toContainText('BitVault');

  // Wait for price simulation to update text
  await page.waitForSelector('#hero-btc-price');
  const priceText = await page.innerText('#hero-btc-price');
  expect(priceText).toContain('$');

  // Check ticker
  const ticker = page.locator('#ticker-inner');
  await expect(ticker).toBeVisible();
  const tickerText = await ticker.innerText();
  expect(tickerText).toContain('BTC/USD');
  // If it was escaped, it would look like ${escapeHTML(t.name)}
  expect(tickerText).not.toContain('escapeHTML');
});

test('Server user login flow with CAPTCHA and 2FA', async ({ page }) => {
  await page.goto('http://localhost:3000');
  await page.click('text=Access Vault →');

  await page.fill('#login-username', 'ilovebobas');
  await page.fill('#login-pass', 'iloveb0bas');
  await page.click('button:has-text("Continue →")');

  // Captcha step
  await expect(page.locator('#login-captcha')).toBeVisible();

  // Bypass captcha using a shortcut or by clicking all target tiles
  // For this test, we'll try to find the target and click it
  const promptText = await page.innerText('#captcha-prompt');
  const targetMatch = promptText.match(/<strong>(.*)<\/strong>/);
  if (targetMatch) {
    const target = targetMatch[1];
    const tiles = page.locator('.captcha-tile');
    const count = await tiles.count();
    for (let i = 0; i < count; i++) {
      const tileText = await tiles.nth(i).innerText();
      if (tileText === target) {
        await tiles.nth(i).click();
      }
    }
  }

  await page.click('button:has-text("Verify →")');

  // 2FA step
  await expect(page.locator('#login-step2')).toBeVisible();
  const inputs = page.locator('.twofa-digit');
  for (let i = 0; i < 6; i++) {
    await inputs.nth(i).fill('1');
  }

  // Should redirect to wallet
  await expect(page).toHaveURL(/.*wallet/);
  await expect(page.locator('#user-balance-btc')).toContainText('800.810000 BTC');

  // Check transaction history for escaped code
  const txHistory = page.locator('#tx-history');
  const txText = await txHistory.innerText();
  expect(txText).not.toContain('escapeHTML');

  await page.screenshot({ path: 'server_user_dashboard.png', fullPage: true });
});

test('Server admin login flow', async ({ page }) => {
  await page.goto('http://localhost:3000');
  await page.click('text=Access Vault →');

  await page.fill('#login-username', 'admin');
  await page.fill('#login-pass', 'allygators');
  await page.click('button:has-text("Continue →")');

  // Admin bypasses CAPTCHA/2FA in this implementation's handleLogin
  // Wait for redirect to admin panel (URL /admin)
  await page.waitForURL('**/admin');
  await expect(page.locator('h1')).toContainText('User Management');

  await page.screenshot({ path: 'server_admin_panel.png', fullPage: true });
});
