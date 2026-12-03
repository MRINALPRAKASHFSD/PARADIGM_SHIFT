import test from 'node:test';
import assert from 'node:assert/strict';
import { startIsolatedBackend } from '../helpers/isolatedRuntime.js';

let runtime;

test.before(async () => {
  runtime = await startIsolatedBackend();
});

test.after(async () => {
  if (runtime) await runtime.stop();
});

test('HTTP-1: /api/health/live returns 200 and /api/health/ready returns 503 when DB disconnected', async () => {
  const live = await fetch(`${runtime.baseUrl}/api/health/live`);
  assert.equal(live.status, 200);
  const liveBody = await live.json();
  assert.equal(liveBody.status, 'ok');

  const ready = await fetch(`${runtime.baseUrl}/api/health/ready`);
  assert.equal(ready.status, 503);
  const readyBody = await ready.json();
  assert.equal(readyBody.status, 'unavailable');
  assert.equal(readyBody.db, 'disconnected');
});

test('HTTP-2: Disabled auth endpoints (/register, /google) return 403 without creating users', async () => {
  const reg = await fetch(`${runtime.baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Evil', email: 'evil@test.local', password: 'Password123!', role: 'admin' }),
  });
  assert.equal(reg.status, 403);
  const regBody = await reg.json();
  assert.equal('token' in regBody, false);

  const ggl = await fetch(`${runtime.baseUrl}/api/auth/google`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@paradigmshift.com', name: 'Admin' }),
  });
  assert.equal(ggl.status, 403);
  const gglBody = await ggl.json();
  assert.equal('token' in gglBody, false);
});

test('HTTP-3: Login rejects NoSQL object/array inputs with 400', async () => {
  const objEmail = await fetch(`${runtime.baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: { $ne: null }, password: 'password123' }),
  });
  assert.equal(objEmail.status, 400);

  const arrPw = await fetch(`${runtime.baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'user@test.local', password: ['password123'] }),
  });
  assert.equal(arrPw.status, 400);
});

test('HTTP-4: Protected endpoints reject missing, malformed, wrong-alg, invalid-sig, and expired JWTs', async () => {
  const protectedPaths = [
    ['GET', '/api/auth/me'],
    ['GET', '/api/employees'],
    ['GET', '/api/payslips'],
    ['GET', '/api/dashboard/stats'],
    ['GET', '/api/settings'],
    ['POST', '/api/auth/setup-company'],
    ['POST', '/api/employees'],
    ['POST', '/api/documents'],
    ['POST', '/api/payslips'],
  ];

  for (const [method, p] of protectedPaths) {
    const res = await fetch(`${runtime.baseUrl}${p}`, { method });
    assert.equal(res.status, 401, `${method} ${p} should reject unauthenticated request`);
  }

  const badSig = runtime.jwt.sign({ id: '507f1f77bcf86cd799439011' }, 'wrong-secret', { algorithm: 'HS256' });
  const expired = runtime.jwt.sign({ id: '507f1f77bcf86cd799439011' }, runtime.jwtSecret, { algorithm: 'HS256', expiresIn: -10 });
  const algNone = `${Buffer.from('{"alg":"none","typ":"JWT"}').toString('base64url')}.${Buffer.from('{"id":"507f1f77bcf86cd799439011"}').toString('base64url')}.`;

  for (const tok of ['not-a-jwt', badSig, expired, algNone]) {
    const res = await fetch(`${runtime.baseUrl}/api/auth/me`, {
      headers: { Authorization: `Bearer ${tok}` },
    });
    assert.equal(res.status, 401);
  }
});

test('HTTP-5: CORS allows configured localhost origin and blocks arbitrary *.vercel.app & evil-localhost with 403', async () => {
  const ok = await fetch(`${runtime.baseUrl}/api/health/live`, {
    headers: { Origin: 'http://localhost:5173' },
  });
  assert.equal(ok.status, 200);
  assert.equal(ok.headers.get('access-control-allow-origin'), 'http://localhost:5173');

  for (const evilOrigin of ['https://attacker.vercel.app', 'https://evil-localhost.com']) {
    const blocked = await fetch(`${runtime.baseUrl}/api/health/live`, {
      headers: { Origin: evilOrigin },
    });
    assert.equal(blocked.status, 403);
    assert.equal(blocked.headers.get('access-control-allow-origin'), null);
  }
});

test('HTTP-6: Oversized JSON (>1mb) is rejected with 413', async () => {
  const bigBody = JSON.stringify({ data: 'x'.repeat(1_200_000) });
  const res = await fetch(`${runtime.baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: bigBody,
  });
  assert.equal(res.status, 413);
});

test('HTTP-7: Auth rate limiter returns 429 after exceeding 25 requests', async () => {
  let saw429 = false;
  for (let i = 0; i < 28; i++) {
    const res = await fetch(`${runtime.baseUrl}/api/auth/google`, { method: 'POST' });
    if (res.status === 429) {
      saw429 = true;
      break;
    }
  }
  assert.equal(saw429, true);
});
