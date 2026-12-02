import { expect, test, type Page } from '@playwright/test';

/**
 * Main user journeys in the app's web build, against the real API.
 * The web build keeps the session in memory, so navigation stays inside the app.
 */
const btn = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
/** Screens below the top one stay mounted on web, so use the visible Back button. */
const back = (page: Page) => page.getByRole('button', { name: 'Back', exact: true }).last();
const input = (page: Page, label: string) => page.locator(`input[aria-label="${label}"]`).last();
const tab = (page: Page, name: string) =>
  page
    .getByRole('tab', { name, exact: true })
    .or(page.getByRole('link', { name, exact: true }))
    .first();

async function onboardAsGuest(page: Page) {
  await page.goto('/');
  await btn(page, 'Get started').click();
  await btn(page, 'Skip').click();
  await page.getByRole('checkbox', { name: /Photos/ }).click();
  await btn(page, 'Continue').click();
  await page.getByRole('radio', { name: /Take a great photo/ }).click();
  await btn(page, 'Start exploring').click();
  await expect(page.getByText('Hi there, what are you creating today?')).toBeVisible();
}

test('guest onboarding, browsing and search', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));

  await onboardAsGuest(page);
  await expect(page.getByText('For you')).toBeVisible();

  await page
    .getByRole('link', { name: /Cup and window glance/ })
    .first()
    .click();
  await expect(page.getByText('How to pose')).toBeVisible();
  await expect(page.getByText('Camera', { exact: true })).toBeVisible();
  await back(page).click();

  await page.getByRole('link', { name: /Make a Reel/ }).click();
  await expect(
    page
      .getByRole('tab', { name: 'Reels', selected: true })
      .or(page.getByRole('tab', { name: 'Reels' })),
  ).toBeVisible();
  await page
    .getByRole('link', { name: /Reel ·/ })
    .first()
    .click();
  await expect(page.getByText('Storyboard')).toBeVisible();
  await expect(page.getByText(/HOOK/)).toBeVisible();
  await back(page).click();

  await input(page, 'Search').fill('cup');
  await expect(page.getByRole('link', { name: /Cup and window glance/ }).first()).toBeVisible();
  await input(page, 'Search').fill('zzzzqq');
  await expect(page.getByText('No results for “zzzzqq”')).toBeVisible();

  expect(errors).toEqual([]);
});

test('guest save → register → idea saved, collections, reactions, profile', async ({ page }) => {
  const email = `e2e-mobile-${Date.now()}@e2e.vibe.test`;
  await onboardAsGuest(page);

  await page
    .getByRole('link', { name: /Cup and window glance/ })
    .first()
    .click();
  await btn(page, 'Save').click();
  await expect(page.getByText('Save ideas with a free account')).toBeVisible();
  await btn(page, 'Create a free account').click();
  await input(page, 'Email').fill(email);
  await input(page, 'Password').fill('e2e mobile password');
  await page.getByRole('checkbox', { name: 'I’m 16 or older' }).click();
  await page.getByRole('checkbox', { name: 'I agree to the Terms and Privacy Policy' }).click();
  await btn(page, 'Create account').click();

  // Back on the same pose, now saved.
  await expect(btn(page, 'Remove from saved')).toBeVisible();
  await expect(page.getByText('How to pose')).toBeVisible();

  const vote = page.waitForResponse(
    (r) => r.url().includes('/reaction') && r.request().method() === 'PUT',
  );
  await btn(page, 'Useful').click();
  expect((await vote).status()).toBe(200);
  await back(page).click();

  await tab(page, 'Saved').click();
  await expect(page.getByRole('link', { name: /Cup and window glance/ }).first()).toBeVisible();
  await btn(page, 'New collection').click();
  await input(page, 'Name').fill('Café shoot');
  await btn(page, 'Create').click();
  await expect(page.getByRole('link', { name: /Café shoot, 0 ideas/ })).toBeVisible();

  await tab(page, 'Profile').click();
  await expect(page.getByText(email)).toBeVisible();
  // Analytics is opt-in: off for a new account.
  await expect(page.getByRole('switch', { name: 'Share usage analytics' })).not.toBeChecked();

  await tab(page, 'Home').click();
  await expect(
    page.getByRole('link', { name: /Cup and window glance.*Saved/ }).first(),
  ).toBeVisible();
});

test('guest 👍 → sign in → the vote is done for them', async ({ page, request }) => {
  const email = `e2e-react-${Date.now()}@e2e.vibe.test`;
  const password = 'e2e react password';
  const created = await request.post('http://localhost:3998/v1/auth/register', {
    data: { email, password, ageConfirmed: true, termsAccepted: true },
  });
  expect(created.status()).toBe(201);

  await onboardAsGuest(page);
  await page
    .getByRole('link', { name: /Cup and window glance/ })
    .first()
    .click();
  await btn(page, 'Useful').click();
  await expect(page.getByText('Rate ideas with a free account')).toBeVisible();
  await btn(page, 'I already have an account').last().click();
  await input(page, 'Email').fill(email);
  await input(page, 'Password').fill(password);
  const vote = page.waitForResponse(
    (r) => r.url().includes('/reaction') && r.request().method() === 'PUT',
  );
  await btn(page, 'Sign in').click();
  expect((await vote).status()).toBe(200);
  await expect(page.getByText('How to pose')).toBeVisible();

  // Back on the same pose, with the vote done.
  await expect(page.getByText('Signed in. Thanks for the feedback.')).toBeVisible();
  expect((await vote).request().postDataJSON()).toEqual({ value: 'up' });
});

test('sign-in shows one message for wrong credentials', async ({ page }) => {
  await page.goto('/');
  await btn(page, 'I already have an account').click();
  await input(page, 'Email').fill('nobody@e2e.vibe.test');
  await input(page, 'Password').fill('wrong password');
  await btn(page, 'Sign in').click();
  await expect(page.getByText('Email or password is incorrect.')).toBeVisible();
});
