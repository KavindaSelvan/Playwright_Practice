const { test, expect } = require('@playwright/test');

test('User can log in with valid credentials', async ({ page }) => {
  // 1. Open the login page
  await page.goto('https://the-internet.herokuapp.com/login');

  // 2. Enter the username and password
  await page.getByLabel('Username').fill('tomsmith');
  await page.getByLabel('Password').fill('SuperSecretPassword!');

  // 3. Click the Login button
  await page.getByRole('button', { name: 'Login' }).click();

  // 4. Verify that login succeeded
  await expect(page).toHaveURL(/\/secure$/);
  await expect(page.getByText('You logged into a secure area!')).toBeVisible();
});