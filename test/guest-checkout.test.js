const { test, before, after } = require('node:test');
const assert = require('node:assert');
const app = require('../src/app');

let server;
let base;

before(async () => {
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});

after(() => server.close());

async function createOrder(body) {
  const res = await fetch(`${base}/api/payment/create-order`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  return { status: res.status, json: await res.json() };
}

test('guest checkout is not blocked by authentication', async () => {
  const { status, json } = await createOrder({ amount: 74.7, customer: {} });
  assert.notStrictEqual(status, 401);
  assert.strictEqual(status, 400);
  assert.match(json.message, /valid email/i);
});

test('guest with email passes validation to amount check', async () => {
  const { status, json } = await createOrder({
    customer: { email: 'guest@example.com' }
  });
  assert.strictEqual(status, 400);
  assert.match(json.message, /valid order amount/i);
});
