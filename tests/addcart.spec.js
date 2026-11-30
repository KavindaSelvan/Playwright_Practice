const { test, expect } = require('@playwright/test');

test('User can add ZARA COAT 3 to the cart', async ({ page }) => {
  const productName = 'ZARA COAT 3';

  // 1. Open the store and log in with your practice account
  await page.goto('https://rahulshettyacademy.com/client/');
  await page.getByPlaceholder('email@example.com').fill('YOUR_PRACTICE_EMAIL');
  await page.getByPlaceholder('enter your passsword').fill('YOUR_PRACTICE_PASSWORD');
  await page.getByRole('button', { name: 'Login', exact: true }).click();

  // 2. Find the product card and click its Add To Cart button
  const productCard = page.locator('.card-body').filter({
    has: page.getByText(productName, { exact: true }),
  });

  await productCard.getByRole('button', { name: /add to cart/i }).click();
  await expect(page.getByText('Product Added To Cart', { exact: true })).toBeVisible();

  // 3. Open the cart and verify the product is there
  await page.getByRole('button', { name: /^cart\b/i }).click();
  await expect(page).toHaveURL(/\/dashboard\/cart(?:[/?#]|$)/);
  await expect(page.getByText(productName, { exact: true })).toBeVisible();
});