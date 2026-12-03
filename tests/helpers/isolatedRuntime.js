import crypto from 'node:crypto';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

export function createTestJwtSecret() {
  return crypto.randomBytes(32).toString('hex');
}

export async function startIsolatedBackend() {
  process.env.NODE_ENV = 'test';
  process.env.JWT_SECRET = process.env.JWT_SECRET || createTestJwtSecret();
  process.env.CORS_ORIGIN = 'http://localhost:5173,http://localhost:5174';

  const app = require('../../backend/server.js');
  const jwt = require('../../backend/node_modules/jsonwebtoken');
  const { io: socketIoClient } = require('../../frontend-employee/node_modules/socket.io-client');

  await new Promise((resolve) => {
    app.server.listen(0, '127.0.0.1', resolve);
  });

  const address = app.server.address();
  const baseUrl = `http://127.0.0.1:${address.port}`;

  return {
    app,
    baseUrl,
    jwt,
    socketIoClient,
    jwtSecret: process.env.JWT_SECRET,
    async stop() {
      if (app.io) {
        await new Promise((resolve) => app.io.close(() => resolve()));
      }
      if (app.server && app.server.listening) {
        await new Promise((resolve) => app.server.close(() => resolve()));
      }
    },
  };
}
