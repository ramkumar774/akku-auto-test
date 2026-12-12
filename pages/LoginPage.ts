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
  readonly passwordInput: Locator;
  readonly topbar: Locator;
  readonly tenantChip: Locator;
  readonly accountEmail: Locator;
  readonly accountRole: Locator;
  readonly notificationButton: Locator;

  constructor(page: Page) {
    this.page = page;
    this.logo = page.locator('img').first();
    this.heading = page.locator('#kc-page-title');
    this.form = page.locator('#kc-form-login');
    this.usernameLabel = this.form.getByText('Username', { exact: true });
    // Use the accessible textbox, as #username-normal can be visually hidden in the domain-suffix layout.
    this.usernameInput = page.getByRole('textbox', { name: 'username', exact: true });
    this.nextButton = page.locator('#kc-login');
    this.forgotUsernameLink = page.locator('a[href*="/forgot-username"]');
    this.accessDenied = page.locator('h2.access-denied');
    this.passwordInput = page.locator('#password, input[name="password"]');
    this.topbar = page.locator('.topbar');
    this.tenantChip = this.topbar.locator('.tenantchip');
    this.accountEmail = this.topbar.locator('.acct-email');
    this.accountRole = this.topbar.locator('.acct-sub');
    this.notificationButton = this.topbar.locator('.tb-bell');
  }

  async open() {
    const response = await this.page.goto('/', { waitUntil: 'domcontentloaded' });
    await this.form.waitFor({ state: 'visible' });
    return response;
  }

  async enterUsername(username: string) {
    const visibleUsername = username.includes('@') ? username.split('@')[0] : username;
    await this.usernameInput.fill(visibleUsername);

    const hiddenUsername = this.page.locator('#username');
    if (await hiddenUsername.count()) {
      await hiddenUsername.evaluate((element: HTMLInputElement, value) => {
        element.value = value;
      }, username);
    }
  }

  async clickNext() {
    await this.nextButton.click();
  }

  async enterPassword(password: string) {
    await this.passwordInput.waitFor({ state: 'visible' });
    await this.passwordInput.fill(password);
  }

  async signIn() {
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

  async expectAuthenticatedHeader(expectedEmail: string, expectedTenant: string) {
    await expect(this.topbar).toBeVisible();
    await expect(this.accountEmail).toHaveText(expectedEmail);
    await expect(this.tenantChip).toHaveText(expectedTenant);
    await expect(this.accountRole).toContainText('Tenant admin');
    await expect(this.accountRole).toContainText(expectedTenant);
    await expect(this.notificationButton).toBeVisible();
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
