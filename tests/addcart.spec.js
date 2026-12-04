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

// 1. Open the checkout page
await page.getByRole('button', { name: 'Checkout', exact: true }).click();
await expect(page.getByPlaceholder('Select Country')).toBeVisible();

// 2. Search for India and select the exact country
await page.getByPlaceholder('Select Country').fill('Ind');
await page.getByRole('button', { name: 'India', exact: true }).click();

// 3. Place the order using the practice store's prefilled payment details
await page.getByText('PLACE ORDER', { exact: true }).click();

// 4. Verify that the order was placed successfully
await expect(
  page.getByRole('heading', { name: /thankyou for the order/i })
).toBeVisible();

// Find the order ID on the confirmation page
const orderIdLabel = page.locator('.em-spa-8 label').filter({
  hasText: /\|\s*[a-f0-9]{24}\s*\|/i,
});

await expect(orderIdLabel).toBeVisible();

// Remove the | characters and spaces around the ID
const orderId = (await orderIdLabel.innerText()).replace(/\|/g, '').trim();

console.log('Order ID:', orderId);

// 1. Open the order history page
await page.getByRole('button', { name: 'ORDERS', exact: true }).click();

// 2. Find the row with the exact order ID from checkout
const orderRow = page.getByRole('row').filter({
  has: page.getByRole('rowheader', { name: orderId, exact: true }),
});

// 3. Verify the new order appears with the correct product
await expect(orderRow).toBeVisible();
await expect(orderRow.getByText(productName, { exact: true })).toBeVisible();

// 1. Click View in the row for the order you just placed
await orderRow.getByRole('button', { name: 'View', exact: true }).click();

// 2. Verify that the order details page opens
await expect(page).toHaveURL(/\/order-details(?:\/|$)/);

// 3. Verify the order ID and product on the details page
await expect(page.getByText(orderId, { exact: true })).toBeVisible();
await expect(page.getByText(productName, { exact: true })).toBeVisible();