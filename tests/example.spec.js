
import { test, expect } from '@playwright/test';

test.only('reject an invalid username, then log in successfully', async ({ page }) => {
  // Step 1: Open the SauceDemo login page.
  await page.goto('https://www.saucedemo.com/');

  // Step 2: Find the login fields, button, error message, and product titles.
  const username = page.locator('#user-name');
  const password = page.locator('#password');
  const loginButton = page.locator('#login-button');
  const loginError = page.locator('[data-test="error"]');
  const cardTitles = page.locator('.inventory_item_name');

  // Step 3: Try to log in with an incorrect username and the correct password.
  await username.fill('Kavindh');
  await password.fill('secret_sauce');
  await loginButton.click();

  // Step 4: Verify and print the error message.
  await expect(loginError).toHaveText(
    'Epic sadface: Username and password do not match any user in this service'
  );
  console.log('Login error:', await loginError.textContent());

  // Step 5: Replace the username and enter the correct password again.
  await username.fill('standard_user');
  await password.fill('secret_sauce');
  await loginButton.click();

  // Step 6: Verify that login succeeded and at least two products are visible.
  await expect(page).toHaveURL('https://www.saucedemo.com/inventory.html');
  await expect(cardTitles.first()).toBeVisible();
  await expect(cardTitles.nth(1)).toBeVisible();

  // Step 7: Print the first product, the second product, and all product names.
  console.log('First product:', await cardTitles.first().textContent());
  console.log('Second product:', await cardTitles.nth(1).textContent());
  console.log('All products:', await cardTitles.allTextContents());
});

test('Check add to cart', async ({ page }) => {
  await page.goto("https://www.saucedemo.com/");

  const userName = page.locator("#user-name");
  const passWord = page.locator("#password");
  const loginButton = page.locator("#login-button");

  const products = page.locator(".inventory_item");
  const cardTitles = page.locator(".inventory_item_name")
  const productName = "Sauce Labs Fleece Jacket";

  await userName.fill("standard_user")
  await page.waitForTimeout(3000);

  await passWord.fill("secret_sauce");
  await page.waitForTimeout(3000);

  await loginButton.click();
  await page.waitForLoadState('networkidle'); //Wait until network requests stop for a short time.
  
  console.log(await cardTitles.allTextContents());
  const count = await cardTitles.count();
  for (let i = 0; i < count; i++) {
    const title = await cardTitles.nth(i).textContent();

    if (title.trim() === productName) {
      await products.nth(i).getByRole('button', { name: 'Add to cart', exact: true }) .click();

      // Check that the product was added
      await expect(products.nth(i).getByRole('button', 
        {
          name: 'Remove',
          exact: true
        })
      ).toBeVisible();

      break;
    }
  }
  await page.pause();
});


