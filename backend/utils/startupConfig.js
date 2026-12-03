function validateStartupConfig(env = process.env) {
  const errors = [];
  const isProd = env.NODE_ENV === 'production';
  const secret = typeof env.JWT_SECRET === 'string' ? env.JWT_SECRET.trim() : '';

  if (!secret) {
    errors.push('JWT_SECRET is required.');
  } else if (isProd && secret.length < 32) {
    errors.push('JWT_SECRET must be at least 32 characters in production.');
  }

  if (isProd) {
    const mongoUri = typeof env.MONGODB_URI === 'string' ? env.MONGODB_URI.trim() : '';
    if (!mongoUri) {
      errors.push('MONGODB_URI is required in production.');
    }
  }

  return { valid: errors.length === 0, errors };
}

function shouldAllowMemoryFallback(env = process.env) {
  if (env.NODE_ENV === 'production') return false;
  return env.ALLOW_IN_MEMORY_DB === 'true';
}

function shouldAllowAutoSeed() {
  return false;
}

function shouldAllowSeedScript(env = process.env) {
  if (env.NODE_ENV === 'production') return false;
  return env.ALLOW_SEED === 'true';
}

function getBoundedJwtExpiresIn(env = process.env) {
  const raw = typeof env.JWT_EXPIRES_IN === 'string' ? env.JWT_EXPIRES_IN.trim() : '';
  return raw || '1h';
}

function buildHealthStatus({ readyState, isProd = process.env.NODE_ENV === 'production', now = new Date() }) {
  const dbConnected = readyState === 1;
  const statusCode = dbConnected ? 200 : 503;
  const body = {
    status: dbConnected ? 'ok' : 'unavailable',
    db: dbConnected ? 'connected' : 'disconnected',
    timestamp: now.toISOString(),
  };
  if (!isProd) {
    body.uptime = process.uptime();
  }
  return { statusCode, body };
}

module.exports = {
  validateStartupConfig,
  shouldAllowMemoryFallback,
  shouldAllowAutoSeed,
  shouldAllowSeedScript,
  getBoundedJwtExpiresIn,
  buildHealthStatus,
};
