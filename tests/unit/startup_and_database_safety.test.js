import test from 'node:test';
import assert from 'node:assert/strict';
import { startupConfig } from '../helpers/fixtures.js';

test('13. Production database fallback rejection (MongoMemoryServer prohibited in prod)', () => {
  assert.equal(startupConfig.shouldAllowMemoryFallback({ NODE_ENV: 'production', ALLOW_IN_MEMORY_DB: 'true' }), false);
  assert.equal(startupConfig.shouldAllowMemoryFallback({ NODE_ENV: 'development' }), false);
  assert.equal(startupConfig.shouldAllowMemoryFallback({ NODE_ENV: 'development', ALLOW_IN_MEMORY_DB: 'true' }), true);
});

test('14. Production seed & automatic startup seed rejection', () => {
  assert.equal(startupConfig.shouldAllowAutoSeed(), false);
  assert.equal(startupConfig.shouldAllowSeedScript({ NODE_ENV: 'production', ALLOW_SEED: 'true' }), false);
  assert.equal(startupConfig.shouldAllowSeedScript({ NODE_ENV: 'development' }), false);
  assert.equal(startupConfig.shouldAllowSeedScript({ NODE_ENV: 'development', ALLOW_SEED: 'true' }), true);
});

test('15. Required security configuration validation (fail closed)', () => {
  const missingSecret = startupConfig.validateStartupConfig({ NODE_ENV: 'development' });
  assert.equal(missingSecret.valid, false);

  const weakProd = startupConfig.validateStartupConfig({
    NODE_ENV: 'production',
    JWT_SECRET: 'short',
    MONGODB_URI: '',
  });
  assert.equal(weakProd.valid, false);
  assert.equal(weakProd.errors.length, 2);

  const validProd = startupConfig.validateStartupConfig({
    NODE_ENV: 'production',
    JWT_SECRET: 'A'.repeat(32),
    MONGODB_URI: 'mongodb+srv://user:pass@cluster.example.net/db',
  });
  assert.equal(validProd.valid, true);
});

test('16. Bounded JWT expiration & health readiness status codes', () => {
  assert.equal(startupConfig.getBoundedJwtExpiresIn({}), '1h');
  assert.equal(startupConfig.getBoundedJwtExpiresIn({ JWT_EXPIRES_IN: '30m' }), '30m');

  const down = startupConfig.buildHealthStatus({ readyState: 0, isProd: true });
  assert.equal(down.statusCode, 503);
  assert.equal(down.body.status, 'unavailable');
  assert.equal(down.body.db, 'disconnected');
  assert.equal('uptime' in down.body, false);

  const up = startupConfig.buildHealthStatus({ readyState: 1, isProd: true });
  assert.equal(up.statusCode, 200);
  assert.equal(up.body.status, 'ok');
  assert.equal(up.body.db, 'connected');
});
