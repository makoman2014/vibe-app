import { expect, test } from '@playwright/test';
import { E2E } from './global-setup';
import { API_URL } from './playwright.config';

async function signIn(
  page: import('@playwright/test').Page,
  acc: { email: string; password: string },
) {
  await page.goto('/login');
  await page.fill('input[name=email]', acc.email);
  await page.fill('input[name=password]', acc.password);
  await page.click('button[type=submit]');
}

test('a regular user cannot use the admin panel', async ({ page }) => {
  await signIn(page, E2E.user);
  await expect(page.locator('.errors')).toContainText('no access');
});

test('admin session cookies are httpOnly and SameSite=Strict', async ({ page, context }) => {
  await signIn(page, E2E.admin);
  await page.waitForURL('**/content');
  const at = (await context.cookies()).find((c) => c.name === 'vibe_admin_at');
  expect(at?.httpOnly).toBe(true);
  expect(at?.sameSite).toBe('Strict');
  expect(await page.evaluate(() => document.cookie)).not.toContain('vibe_admin');
});

test('admin pages send a Content Security Policy and break no rule of it', async ({ page }) => {
  const violations: string[] = [];
  page.on('console', (m) => {
    if (/Content Security Policy/i.test(m.text())) violations.push(m.text());
  });
  const res = await page.goto('/login');
  const csp = res?.headers()['content-security-policy'] ?? '';
  expect(csp).toContain("frame-ancestors 'none'");
  expect(csp).toContain("object-src 'none'");
  await signIn(page, E2E.admin);
  await page.waitForURL('**/content');
  await page.goto('/media');
  expect(violations).toEqual([]);
});

test('editor flow: draft → publish refused without cover → publish → unpublish', async ({
  page,
}) => {
  await signIn(page, E2E.admin);
  await page.waitForURL('**/content');
  await expect(page.locator('h1')).toHaveText('Content');

  await page.click('text=New pose');
  const slug = `e2e-pose-${Date.now()}`;
  await page.fill('input[name=title]', 'E2E pose');
  await page.fill('input[name=slug]', slug);
  await page.selectOption('select[name=categorySlug]', 'walking');
  await page.fill('textarea[name=summary]', 'Created by the e2e test.');
  await page.check('input[value="location:street"]');
  await page.fill('textarea[name=handsTip]', 'Hands in pockets.');
  await page.fill('textarea[name=bodyTip]', 'Walk slowly.');
  await page.fill('textarea[name=gazeTip]', 'Look down.');
  await page.fill('textarea[name=cameraTip]', 'Low angle.');
  await page.click('button:has-text("Create draft")');
  await page.waitForURL(/\/content\/[0-9a-f-]{36}$/);
  await expect(page.locator('.badge').first()).toHaveText('draft');

  await page.click('button:has-text("Publish")');
  await expect(page.locator('.errors')).toContainText('Add a cover image');

  await page.selectOption('select[name=coverMediaId]', {
    label: `${E2E.ownedCoverSource} (owned)`,
  });
  await page.click('button:has-text("Save changes")');
  await expect(page.getByText('Saved.')).toBeVisible();
  await page.click('button[value=publish]');
  await expect(page.locator('.badge.published')).toBeVisible();
  expect((await fetch(`${API_URL}/poses/${slug}`)).status).toBe(200);

  await page.click('button[value=unpublish]');
  await expect(page.locator('.badge.draft')).toBeVisible();
  expect((await fetch(`${API_URL}/poses/${slug}`)).status).toBe(404);

  await page.goto('/audit');
  await expect(page.locator('table')).toContainText('content.create');

  await page.goto('/content');
  await page.click('button:has-text("Sign out")');
  await page.waitForURL('**/login');
  await page.goto('/content');
  await expect(page).toHaveURL(/\/login$/);
});

test('password reset page from the email is public and refuses a bad link', async ({ page }) => {
  await page.goto('/reset-password?token=not-a-real-token-but-long-enough-0123');
  await expect(page).toHaveURL(/\/reset-password/);
  await expect(page.locator('meta[name=referrer]')).toHaveAttribute('content', 'no-referrer');

  await page.fill('input[name=password]', 'new password 123');
  await page.fill('input[name=confirm]', 'different 123');
  await page.click('button[type=submit]');
  await expect(page.locator('.errors')).toContainText('do not match');

  // The form is cleared after each try (React form actions), so fill both again.
  await page.fill('input[name=password]', 'new password 123');
  await page.fill('input[name=confirm]', 'new password 123');
  await page.click('button[type=submit]');
  await expect(page.locator('.errors')).toContainText('invalid or has expired');
});
