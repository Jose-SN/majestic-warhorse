import { expect, test, type Page } from '@playwright/test';

/**
 * One check per page and width: the page renders and does not scroll sideways.
 * Screenshots go to e2e/screenshots (git-ignored) so a layout can be looked at.
 * The three widths are the ones the project rules require (see STYLING.md).
 */
const WIDTHS = [
  { name: 'phone', width: 375, height: 812 },
  { name: 'tablet', width: 768, height: 1024 },
  { name: 'desktop', width: 1280, height: 800 },
];

const PUBLIC_PAGES = ['/login', '/signup', '/forgetpassword'];
const SIGNED_IN_PAGES = ['/dashboard', '/courses', '/settings', '/design-tokens', '/ai-mode'];

async function mockApis(page: Page): Promise<void> {
  await page.route(/localhost:80(80|81)/, (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data: [] }) })
  );
}

async function signIn(page: Page): Promise<void> {
  await page.addInitScript(() => {
    sessionStorage.setItem('authToken', 'e2e-token');
    sessionStorage.setItem('isAuthenticated', 'true');
    sessionStorage.setItem(
      'login_details',
      JSON.stringify({ id: 'u1', role: 'student', firstName: 'Sam', lastName: 'Rivera', email: 'sam@example.com' })
    );
    sessionStorage.setItem('contextMode', 'personal');
  });
}

async function check(page: Page, path: string, size: (typeof WIDTHS)[number]): Promise<void> {
  await page.setViewportSize({ width: size.width, height: size.height });
  await page.goto(path);
  await page.waitForLoadState('networkidle');
  await page.screenshot({
    path: `e2e/screenshots/${path.replace(/\W+/g, '_')}-${size.name}.png`,
    fullPage: false,
  });
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow, `${path} scrolls sideways by ${overflow}px at ${size.width}px`).toBeLessThanOrEqual(0);
}

for (const size of WIDTHS) {
  test.describe(`${size.name} (${size.width}px)`, () => {
    for (const path of PUBLIC_PAGES) {
      test(`${path} fits`, async ({ page }) => {
        await mockApis(page);
        await check(page, path, size);
      });
    }
    for (const path of SIGNED_IN_PAGES) {
      test(`${path} fits when signed in`, async ({ page }) => {
        await mockApis(page);
        await signIn(page);
        await check(page, path, size);
      });
    }
  });
}
