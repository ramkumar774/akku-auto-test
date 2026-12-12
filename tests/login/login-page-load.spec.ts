import { test, expect } from '@playwright/test';
import { LoginPage } from '../../pages/LoginPage';

const IDP_HOST = process.env.IDP_HOST ?? 'qa.akku.work';
const REALM = process.env.REALM ?? 'autoqa';
const USERNAME = process.env.TENANT_ADMIN_USER;
const PASSWORD = process.env.TENANT_ADMIN_PASSWORD;
const EXPECTED_TENANT = 'AkkuAutomation';

test.describe('Akku Unified Console - Login page', () => {
  test('TC_LOGIN_001 - Login page loads with Username field and Next button, no broken UI', async ({ page }) => {
    const consoleErrors: string[] = [];
    const failedRequests: string[] = [];
    page.on('console', (msg) => msg.type() === 'error' && consoleErrors.push(msg.text()));
    page.on('response', (res) => res.status() >= 400 && failedRequests.push(`${res.status()} ${res.url()}`));

    const loginPage = new LoginPage(page);

    await test.step('Open https://autoqa.akku.work', async () => {
      const response = await loginPage.open();
      expect(response?.status(), 'final document response').toBeLessThan(400);
    });

    await test.step('Redirected to Akku login with Username + Next', async () => {
      await loginPage.expectLoaded(IDP_HOST, REALM);
    });

    await test.step('No broken UI: images load, no failed requests', async () => {
      await page.waitForLoadState('networkidle');
      expect(await loginPage.brokenImages(), 'broken images').toEqual([]);
      expect(failedRequests, 'HTTP 4xx/5xx responses').toEqual([]);
      if (consoleErrors.length) {
        await test.info().attach('console-errors', { body: consoleErrors.join('\n'), contentType: 'text/plain' });
      }
    });

    await test.info().attach('login-page', { body: await page.screenshot(), contentType: 'image/png' });
  });

  test('TC_LOGIN_002 - Login succeeds and authenticated topbar is shown', async ({ page }) => {
    expect(USERNAME, 'TENANT_ADMIN_USER must be set in .env').toBeTruthy();
    expect(PASSWORD, 'TENANT_ADMIN_PASSWORD must be set in .env').toBeTruthy();

    const loginPage = new LoginPage(page);

    await test.step('Open the autoQA console', async () => {
      await loginPage.open();
      await loginPage.expectLoaded(IDP_HOST, REALM);
    });

    await test.step('Enter username and continue', async () => {
      await loginPage.enterUsername(USERNAME!);
      await loginPage.clickNext();
    });

    await test.step('Enter password and sign in', async () => {
      await loginPage.enterPassword(PASSWORD!);
      await loginPage.signIn();
    });

    await test.step('Verify authenticated topbar', async () => {
      await expect(page).toHaveURL(/^https:\/\/autoqa\.akku\.work\/?$/);
      await loginPage.expectAuthenticatedHeader(USERNAME!, EXPECTED_TENANT);
      await test.info().attach('authenticated-header', { body: await page.screenshot(), contentType: 'image/png' });
    });
  });
});
