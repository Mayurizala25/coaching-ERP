import { test, expect } from '@playwright/test';

test.describe('Skillora ERP Login', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/login');
    await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
  });

  test('displays the login page correctly', async ({ page }) => {
    await expect(page.getByText('Skillora Institute ERP')).toBeVisible();
    await expect(page.getByRole('textbox', { name: 'Email' })).toBeVisible();
    await expect(page.getByRole('textbox', { name: 'Password' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible();
  });

  test('validates empty login fields', async ({ page }) => {
    await page.getByRole('button', { name: 'Sign in' }).click();

    await expect(page.getByText('Enter your password.')).toBeVisible();
    await expect(page.locator('#email')).toHaveAttribute('aria-invalid', 'true');
  });

  test('validates invalid email', async ({ page }) => {
    await page.getByRole('textbox', { name: 'Email' }).fill('invalid-email');
    await page.getByRole('textbox', { name: 'Password' }).fill('test-password');
    await page.getByRole('button', { name: 'Sign in' }).click();

    await expect(page.locator('#email')).toHaveAttribute('aria-invalid', 'true');
  });

  test('shows and hides password', async ({ page }) => {
    const password = page.getByRole('textbox', { name: 'Password' });

    await password.fill('test-password');
    await expect(password).toHaveAttribute('type', 'password');

    await page.getByRole('button', { name: 'Show password' }).click();
    await expect(password).toHaveAttribute('type', 'text');

    await page.getByRole('button', { name: 'Hide password' }).click();
    await expect(password).toHaveAttribute('type', 'password');
  });

  test('displays all three demo account options', async ({ page }) => {
    await expect(page.getByRole('button', { name: /Admin/ })).toBeVisible();
    await expect(page.getByRole('button', { name: /Teacher/ })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Use Student demo email' })).toBeVisible();
  });

  test('admin demo button fills email', async ({ page }) => {
    await page.getByRole('button', { name: /Admin/ }).click();

    await expect(page.getByRole('textbox', { name: 'Email' })).not.toBeEmpty();
  });

  test('teacher demo button fills email', async ({ page }) => {
    await page.getByRole('button', { name: /Teacher/ }).click();

    await expect(page.getByRole('textbox', { name: 'Email' })).not.toBeEmpty();
  });

  test('student demo button fills email', async ({ page }) => {
    await page.getByRole('button', { name: 'Use Student demo email' }).click();

    await expect(page.getByRole('textbox', { name: 'Email' })).not.toBeEmpty();
  });

  test('fresh Student demo login seeds an available course and opens the Student portal', async ({ page }) => {
    await page.getByRole('button', { name: 'Use Student demo email' }).click();
    await expect(page.getByRole('textbox', { name: 'Email' })).not.toBeEmpty();
    await expect(page.getByRole('textbox', { name: 'Password' })).not.toBeEmpty();
    await page.getByRole('button', { name: 'Sign in' }).click();

    await expect(page).toHaveURL(/\/student\/dashboard$/);
    await expect(page.getByRole('heading', { name: /Welcome/i })).toBeVisible({
      timeout: 15000,
    });
  });

  test('Admin demo login still opens the Admin portal', async ({ page }) => {
    await page.getByRole('button', { name: /Admin/ }).click();
    await expect(page.getByRole('textbox', { name: 'Password' })).not.toBeEmpty();
    await page.getByRole('button', { name: 'Sign in' }).click();

    await expect(page).toHaveURL(/\/admin(?:\/|$)/);
  });

  test('Teacher demo login still opens the Teacher portal', async ({ page }) => {
    await page.getByRole('button', { name: /Teacher/ }).click();
    await expect(page.getByRole('textbox', { name: 'Password' })).not.toBeEmpty();
    await page.getByRole('button', { name: 'Sign in' }).click();

    await expect(page).toHaveURL(/\/teacher\/dashboard$/);
  });

  test('shows an error for incorrect credentials', async ({ page }) => {
    await page.route('**/auth/v1/token?grant_type=password', async (route) => {
      await route.fulfill({
        status: 400,
        contentType: 'application/json',
        body: JSON.stringify({
          code: 'invalid_credentials',
          message: 'Invalid login credentials',
        }),
      });
    });
    await page.getByRole('textbox', { name: 'Email' }).fill('wrong@example.com');
    await page.getByRole('textbox', { name: 'Password' }).fill('WrongPassword123!');
    await page.getByRole('button', { name: 'Sign in' }).click();

    const loginError = page.locator('#local-login [role="alert"]');
    await expect(loginError).toBeVisible({ timeout: 15000 });
    await expect(loginError).toHaveText('Invalid email or password.');
  });
});
