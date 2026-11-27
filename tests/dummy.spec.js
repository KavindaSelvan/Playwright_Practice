const { test, expect } = require('@playwright/test');
const { clear } = require('node:console');

test('shows a success message after clicking Submit', async ({ page }) => {
  await page.setContent(`
    <h1>Demo Form</h1>
    <button onclick="document.getElementById('message').hidden = false">
      Submit
    </button>
    <p id="message" role="status" hidden>Form submitted successfully!</p>
  `);

  const message = page.getByRole('status', { includeHidden: true });

  // Check the initial state.
  await expect(message).toBeHidden();

  // Perform the user action.
  await page.getByRole('button', { name: 'Submit' }).click();

  // Verify the result.
  await expect(message).toBeVisible();
  await expect(message).toHaveText('Form submitted successfully!');
});