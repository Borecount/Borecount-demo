import { expect, test } from '@playwright/test';

for (const mode of ['REST API', 'Library']) {
  test(`${mode}: AI credits settle to 88, preserve history and release failed execution`, async ({ page }) => {
    await page.goto('/console.html');
    await expect(page.getByTestId('account-wallet:alice')).toContainText('100.00 USD');
    if (mode === 'Library') {
      await page.getByRole('group', { name: 'Integration mode' }).getByRole('button', { name: mode, exact: true }).click();
    }
    const run = page.getByRole('button', { name: mode === 'Library' ? 'Run library call' : 'Send request', exact: true });
    const journal = page.getByRole('region', { name: 'Request journal' });
    const guide = (name: string) => page.locator('.scenario-card').filter({ has: page.getByRole('heading', { name, exact: true }) });
    await guide('AI/API credit wallet').click();
    const next = page.getByRole('button', { name: 'Next step →', exact: true });
    for (let step = 0; step < 7; step++) {
      await run.click();
      await expect(run).toBeEnabled();
      await expect(page.getByRole('alert')).toHaveCount(0);
      if (step === 2) await expect(journal).toContainText(/remaining[_A-Za-z]*[": ]+"800"/);
      if (step === 4) await expect(journal).toContainText(/remaining[_A-Za-z]*[": ]+"8800"/);
      if (step === 5) {
        await expect(journal).toContainText('HOLD_RESERVED');
        await expect(journal).toContainText('HOLD_RELEASED');
        await expect(journal).toContainText('CONSUMPTION');
        await expect(journal).toContainText(/closing[_A-Za-z]*[": ]+"8800"/);
      }
      if (step < 6) await next.click();
    }
    await guide('Failed AI request').click();
    for (let step = 0; step < 4; step++) {
      await run.click();
      await expect(run).toBeEnabled();
      await expect(page.getByRole('alert')).toHaveCount(0);
      if (step === 2) await expect(journal).toContainText(/remaining[_A-Za-z]*[": ]+"8800"/);
      if (step === 3) await expect(journal).toContainText(/closing[_A-Za-z]*[": ]+"8800"/);
      if (step < 3) await next.click();
    }
    await page.getByRole('navigation', { name: 'Workspace sections' }).getByRole('button', { name: 'Accounts', exact: true }).click();
    await expect(page.getByTestId('account-credits:alice')).toContainText('88.00 USD');
  });
}

test('static marketing page works without JavaScript and backend on desktop and mobile', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  const apiRequests: string[] = [];
  await page.route(/\/(?:v1|demo|docs)(?:\/|\?)/, async route => {
    apiRequests.push(route.request().url());
    await route.abort();
  });
  for (const width of [1440, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('The open-source credit ledger for AI and API products.');
    await expect(page.getByRole('link', { name: 'Run the demo', exact: true }).first()).toHaveAttribute('href', '/console.html');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: `/tmp/borecount-marketing-${width}.png`, fullPage: true });
  }
  expect(apiRequests).toEqual([]);
  await context.close();
});
