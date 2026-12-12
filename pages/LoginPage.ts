import { expect, type Locator, type Page } from '@playwright/test';

/**
 * Akku login page (Keycloak, username-first flow).
 * https://kulture.akku.work redirects to https://qa.akku.work/realms/kulture/protocol/openid-connect/auth
 */
export class LoginPage {
  readonly page: Page;
  readonly logo: Locator;
  readonly heading: Locator;
  readonly form: Locator;
  readonly usernameLabel: Locator;
  readonly usernameInput: Locator;
  readonly nextButton: Locator;
  readonly forgotUsernameLink: Locator;
  readonly accessDenied: Locator;

  constructor(page: Page) {
    this.page = page;
    this.logo = page.locator('img').first();
    this.heading = page.locator('#kc-page-title');
    this.form = page.locator('#kc-form-login');
    this.usernameLabel = this.form.getByText('Username', { exact: true });
    // The page has #username (hidden, submitted), #username-prefix and #username-normal (visible text box).
    this.usernameInput = page.locator('#username-normal');
    this.nextButton = page.locator('#kc-login');
    this.forgotUsernameLink = page.locator('a[href*="/forgot-username"]');
    this.accessDenied = page.locator('h2.access-denied');
  }

  async open() {
    const response = await this.page.goto('/', { waitUntil: 'domcontentloaded' });
    await this.form.waitFor({ state: 'visible' });
    return response;
  }

  async enterUsername(username: string) {
    await this.usernameInput.fill(username);
  }

  async clickNext() {
    await this.nextButton.click();
  }

  /** Core assertions for "login page loads without broken UI". */
  async expectLoaded(idpHost: string, realm: string) {
    await expect(this.page).toHaveURL(new RegExp(`^https://${idpHost.replace(/\./g, '\\.')}/realms/${realm}/`));
    await expect(this.page).toHaveTitle('Welcome To Akku');
    await expect(this.heading).toHaveText('Log In');
    await expect(this.usernameLabel).toBeVisible();
    await expect(this.usernameInput).toBeVisible();
    await expect(this.usernameInput).toBeEditable();
    await expect(this.nextButton).toBeVisible();
    await expect(this.nextButton).toBeEnabled();
    await expect(this.nextButton).toHaveValue('Next');
    await expect(this.forgotUsernameLink).toBeVisible();
    await expect(this.accessDenied).toBeHidden();
  }

  /** Returns src of every visible <img> that failed to load (naturalWidth 0). */
  async brokenImages(): Promise<string[]> {
    return this.page.evaluate(() =>
      Array.from(document.images)
        .filter((img) => img.offsetParent !== null && img.complete && img.naturalWidth === 0)
        .map((img) => img.currentSrc || img.src),
    );
  }
}
