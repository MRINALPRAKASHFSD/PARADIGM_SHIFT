import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { startIsolatedBackend } from '../helpers/isolatedRuntime.js';

let runtime;

test.before(async () => {
  runtime = await startIsolatedBackend();
});

test.after(async () => {
  if (runtime) await runtime.stop();
});

function connectSocketExpectError(url, authObj) {
  return new Promise((resolve, reject) => {
    const client = runtime.socketIoClient(url, {
      auth: authObj,
      reconnection: false,
      timeout: 3000,
    });
    const timer = setTimeout(() => {
      client.disconnect();
      reject(new Error('Socket timeout'));
    }, 4000);

    client.on('connect', () => {
      clearTimeout(timer);
      client.disconnect();
      reject(new Error('Expected socket connection to be rejected'));
    });
    client.on('connect_error', (err) => {
      clearTimeout(timer);
      client.disconnect();
      resolve(err.message);
    });
  });
}

test('WS-1: Socket.IO rejects anonymous, invalid-signature, and expired JWT handshakes', async () => {
  const anonErr = await connectSocketExpectError(runtime.baseUrl, {});
  assert.equal(anonErr, 'Authentication required');

  const badSig = runtime.jwt.sign({ id: '507f1f77bcf86cd799439011' }, 'wrong-secret', { algorithm: 'HS256' });
  const badErr = await connectSocketExpectError(runtime.baseUrl, { token: badSig });
  assert.equal(badErr, 'Invalid or expired token');

  const expired = runtime.jwt.sign({ id: '507f1f77bcf86cd799439011' }, runtime.jwtSecret, { algorithm: 'HS256', expiresIn: -10 });
  const expErr = await connectSocketExpectError(runtime.baseUrl, { token: expired });
  assert.equal(expErr, 'Invalid or expired token');
});

test('STARTUP-1: server.js fails closed when JWT_SECRET or production MONGODB_URI is missing', () => {
  const r1 = spawnSync(process.execPath, ['backend/server.js'], {
    env: { PATH: process.env.PATH, NODE_ENV: 'development' },
    encoding: 'utf-8',
    timeout: 5000,
  });
  assert.notEqual(r1.status, 0);

  const r2 = spawnSync(process.execPath, ['backend/server.js'], {
    env: { PATH: process.env.PATH, NODE_ENV: 'production', JWT_SECRET: 'A'.repeat(32) },
    encoding: 'utf-8',
    timeout: 5000,
  });
  assert.notEqual(r2.status, 0);
});

test('STARTUP-2: server.js refuses MongoMemoryServer fallback in production even if ALLOW_IN_MEMORY_DB=true', () => {
  const r = spawnSync(process.execPath, ['backend/server.js'], {
    env: {
      PATH: process.env.PATH,
      NODE_ENV: 'production',
      JWT_SECRET: 'A'.repeat(32),
      MONGODB_URI: 'mongodb://127.0.0.1:1/nonexistent_isolated_test?serverSelectionTimeoutMS=500',
      ALLOW_IN_MEMORY_DB: 'true',
    },
    encoding: 'utf-8',
    timeout: 8000,
  });
  assert.notEqual(r.status, 0);
  assert.ok((r.stderr + r.stdout).includes('ephemeral fallback is disabled'));
});

test('STARTUP-3: seed.js refuses production execution and refuses without ALLOW_SEED=true', () => {
  const rProd = spawnSync(process.execPath, ['backend/seed.js'], {
    env: { PATH: process.env.PATH, NODE_ENV: 'production', ALLOW_SEED: 'true' },
    encoding: 'utf-8',
    timeout: 5000,
  });
  assert.notEqual(rProd.status, 0);

  const rNoFlag = spawnSync(process.execPath, ['backend/seed.js'], {
    env: { PATH: process.env.PATH, NODE_ENV: 'development' },
    encoding: 'utf-8',
    timeout: 5000,
  });
  assert.notEqual(rNoFlag.status, 0);
});
