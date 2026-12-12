import { test, expect } from '@playwright/test';
import { LoginPage } from '../../pages/LoginPage';

const IDP_HOST = process.env.IDP_HOST ?? 'qa.akku.work';
const REALM = process.env.REALM ?? 'kulture';

test.describe('Akku Unified Console - Login page', () => {
  test('TC_LOGIN_001 - Login page loads with Username field and Next button, no broken UI', async ({ page }) => {
    const consoleErrors: string[] = [];
    const failedRequests: string[] = [];
    page.on('console', (msg) => msg.type() === 'error' && consoleErrors.push(msg.text()));
    page.on('response', (res) => res.status() >= 400 && failedRequests.push(`${res.status()} ${res.url()}`));

    const loginPage = new LoginPage(page);

    await test.step('Open https://kulture.akku.work', async () => {
      const response = await loginPage.open();
      expect(response?.status(), 'final document response').toBeLessThan(400);
    });

    await test.step('Redirected to Akku login (qa.akku.work, realm kulture) with Username + Next', async () => {
      await loginPage.expectLoaded(IDP_HOST, REALM);
    });

    await test.step('No broken UI: images load, no failed requests', async () => {
      await page.waitForLoadState('networkidle');
      expect(await loginPage.brokenImages(), 'broken images').toEqual([]);
      expect(failedRequests, 'HTTP 4xx/5xx responses').toEqual([]);
      // Console errors are attached for review but do not fail the test (third-party noise is common).
      if (consoleErrors.length) {
        await test.info().attach('console-errors', { body: consoleErrors.join('\n'), contentType: 'text/plain' });
      }
    });

    await test.info().attach('login-page', { body: await page.screenshot(), contentType: 'image/png' });
  });
});
