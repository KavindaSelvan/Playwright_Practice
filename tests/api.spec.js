// =============================================================================
// Playwright API Testing – Hotel Booking API (CRUD + Auth + Negative tests)
// -----------------------------------------------------------------------------
// Target API : https://restful-booker.herokuapp.com  (free public practice API)
// Docs       : https://restful-booker.herokuapp.com/apidoc/index.html
//
// What this file covers:
//   1. Health check            -> GET    /ping
//   2. Authentication          -> POST   /auth
//   3. Create a booking        -> POST   /booking
//   4. Read a booking          -> GET    /booking/:id
//   5. Full update (PUT)       -> PUT    /booking/:id   (needs token)
//   6. Partial update (PATCH)  -> PATCH  /booking/:id   (needs token)
//   7. Delete a booking        -> DELETE /booking/:id   (needs token)
//   8. Negative tests          -> no token, bad id, bad credentials
//
// Run:  npx playwright test
// =============================================================================

// `test` gives us test blocks + fixtures, `expect` gives us assertions.
const { test, expect } = require('@playwright/test');

// -----------------------------------------------------------------------------
// Test data
// -----------------------------------------------------------------------------
// Keeping test data in one object makes it easy to change and reuse.
const newBooking = {
  firstname: 'Kavindh',
  lastname: 'Tester',
  totalprice: 250,
  depositpaid: true,
  bookingdates: {
    checkin: '2026-12-20',
    checkout: '2026-12-24',
  },
  additionalneeds: 'Breakfast',
};

// Admin credentials for the practice API (these are public demo values).
const credentials = {
  username: 'admin',
  password: 'password123',
};

// -----------------------------------------------------------------------------
// Positive flow (CRUD)
// -----------------------------------------------------------------------------
// `describe.serial` runs the tests IN ORDER, one after another.
// We need that here because each test depends on the previous one
// (create -> read -> update -> delete). If one fails, the rest are skipped.
test.describe.serial('Booking API - CRUD flow', () => {
  // Shared values passed between tests in this block.
  let token;      // auth token from POST /auth
  let bookingId;  // id of the booking we create

  // ---------------------------------------------------------------------------
  // 1. Health check
  // ---------------------------------------------------------------------------
  // `request` is Playwright's built-in API client fixture.
  // It automatically uses `baseURL` from playwright.config.js,
  // so we only write the path ('/ping'), not the full URL.
  test('GET /ping - API should be up', async ({ request }) => {
    const response = await request.get('/ping');

    // This API returns 201 for a healthy ping (a known quirk of restful-booker).
    expect(response.status()).toBe(201);
  });

  // ---------------------------------------------------------------------------
  // 2. Authentication – get a token
  // ---------------------------------------------------------------------------
  test('POST /auth - should return a token for valid credentials', async ({ request }) => {
    // `data` is sent as a JSON body automatically.
    const response = await request.post('/auth', { data: credentials });

    // `ok()` is true for any 2xx status code.
    expect(response.ok()).toBeTruthy();
    expect(response.status()).toBe(200);

    // Parse the JSON response body.
    const body = await response.json();

    // The token should exist and be a non-empty string.
    expect(body).toHaveProperty('token');
    expect(typeof body.token).toBe('string');
    expect(body.token.length).toBeGreaterThan(0);

    // Save it for the update/delete tests.
    token = body.token;
  });

  // ---------------------------------------------------------------------------
  // 3. Create a booking
  // ---------------------------------------------------------------------------
  test('POST /booking - should create a new booking', async ({ request }) => {
    const response = await request.post('/booking', { data: newBooking });

    expect(response.status()).toBe(200);

    // Check the response is JSON (good practice for API tests).
    expect(response.headers()['content-type']).toContain('application/json');

    const body = await response.json();

    // The API returns { bookingid: number, booking: {...} }
    expect(body.bookingid).toBeDefined();
    expect(typeof body.bookingid).toBe('number');

    // `toEqual` does a deep comparison of the whole object.
    // This proves the server saved exactly what we sent.
    expect(body.booking).toEqual(newBooking);

    // Save the id for the next tests.
    bookingId = body.bookingid;
  });

  // ---------------------------------------------------------------------------
  // 4. Read the booking we just created
  // ---------------------------------------------------------------------------
  test('GET /booking/:id - should return the created booking', async ({ request }) => {
    const response = await request.get(`/booking/${bookingId}`);

    expect(response.status()).toBe(200);

    const body = await response.json();

    // Check individual fields...
    expect(body.firstname).toBe(newBooking.firstname);
    expect(body.lastname).toBe(newBooking.lastname);
    expect(body.totalprice).toBe(newBooking.totalprice);

    // ...and nested fields.
    expect(body.bookingdates.checkin).toBe(newBooking.bookingdates.checkin);
    expect(body.bookingdates.checkout).toBe(newBooking.bookingdates.checkout);
  });

  // ---------------------------------------------------------------------------
  // 5. Full update with PUT (all fields must be sent)
  // ---------------------------------------------------------------------------
  test('PUT /booking/:id - should fully update the booking', async ({ request }) => {
    // Spread operator copies the original booking, then we override some fields.
    const updatedBooking = {
      ...newBooking,
      firstname: 'Updated',
      totalprice: 400,
      additionalneeds: 'Dinner',
    };

    const response = await request.put(`/booking/${bookingId}`, {
      data: updatedBooking,
      // This API expects the token in a Cookie header.
      headers: { Cookie: `token=${token}` },
    });

    expect(response.status()).toBe(200);

    const body = await response.json();
    expect(body).toEqual(updatedBooking);
  });

  // ---------------------------------------------------------------------------
  // 6. Partial update with PATCH (only send the fields you change)
  // ---------------------------------------------------------------------------
  test('PATCH /booking/:id - should partially update the booking', async ({ request }) => {
    const response = await request.patch(`/booking/${bookingId}`, {
      data: { lastname: 'Patched' },
      headers: { Cookie: `token=${token}` },
    });

    expect(response.status()).toBe(200);

    const body = await response.json();

    // Changed field
    expect(body.lastname).toBe('Patched');
    // Unchanged field from the PUT step should still be there
    expect(body.firstname).toBe('Updated');
  });

  // ---------------------------------------------------------------------------
  // 7. Delete the booking
  // ---------------------------------------------------------------------------
  test('DELETE /booking/:id - should delete the booking', async ({ request }) => {
    const response = await request.delete(`/booking/${bookingId}`, {
      headers: { Cookie: `token=${token}` },
    });

    // restful-booker returns 201 on delete (another known quirk).
    expect(response.status()).toBe(201);
  });

  // ---------------------------------------------------------------------------
  // 7b. Verify the delete really happened
  // ---------------------------------------------------------------------------
  test('GET /booking/:id - deleted booking should return 404', async ({ request }) => {
    const response = await request.get(`/booking/${bookingId}`);
    expect(response.status()).toBe(404);
  });
});

// -----------------------------------------------------------------------------
// Negative tests
// -----------------------------------------------------------------------------
// These are independent of each other, so they can run in parallel
// (normal `describe`, not `serial`).
test.describe('Booking API - negative tests', () => {
  // Invalid login should NOT return a token.
  test('POST /auth - wrong password should not return a token', async ({ request }) => {
    const response = await request.post('/auth', {
      data: { username: 'admin', password: 'wrong-password' },
    });

    // This API still returns 200, but with { reason: 'Bad credentials' }.
    expect(response.status()).toBe(200);

    const body = await response.json();
    expect(body).not.toHaveProperty('token');
    expect(body.reason).toBe('Bad credentials');
  });

  // Updating without a token must be blocked.
  test('PUT /booking/:id - without token should return 403 Forbidden', async ({ request }) => {
    // First create a booking so we have a real id to try to update.
    const createRes = await request.post('/booking', { data: newBooking });
    const { bookingid } = await createRes.json(); // object destructuring

    const response = await request.put(`/booking/${bookingid}`, {
      data: { ...newBooking, firstname: 'Hacker' },
      // No Cookie header on purpose
    });

    expect(response.status()).toBe(403);
  });

  // A booking id that doesn't exist should give 404.
  test('GET /booking/:id - non-existing id should return 404', async ({ request }) => {
    const response = await request.get('/booking/99999999');
    expect(response.status()).toBe(404);
  });

  // Deleting with a fake token must be blocked.
  test('DELETE /booking/:id - invalid token should return 403', async ({ request }) => {
    const createRes = await request.post('/booking', { data: newBooking });
    const { bookingid } = await createRes.json();

    const response = await request.delete(`/booking/${bookingid}`, {
      headers: { Cookie: 'token=invalid-token-123' },
    });

    expect(response.status()).toBe(403);
  });
});

// -----------------------------------------------------------------------------
// Query parameters + response time
// -----------------------------------------------------------------------------
test.describe('Booking API - filtering and performance', () => {
  // `params` adds query strings: /booking?firstname=Kavindh&lastname=Tester
  test('GET /booking?firstname=&lastname= - filter by name', async ({ request }) => {
    // Make sure at least one matching booking exists.
    await request.post('/booking', { data: newBooking });

    const response = await request.get('/booking', {
      params: {
        firstname: newBooking.firstname,
        lastname: newBooking.lastname,
      },
    });

    expect(response.status()).toBe(200);

    const body = await response.json();

    // Response is an array like [{ bookingid: 1 }, { bookingid: 5 }]
    expect(Array.isArray(body)).toBeTruthy();
    expect(body.length).toBeGreaterThan(0);
    expect(body[0]).toHaveProperty('bookingid');
  });

  // Simple response-time check (not a real load test, just a sanity check).
  test('GET /booking - should respond within 3 seconds', async ({ request }) => {
    const start = Date.now();
    const response = await request.get('/booking');
    const duration = Date.now() - start;

    expect(response.ok()).toBeTruthy();
    expect(duration).toBeLessThan(3000);
  });
});