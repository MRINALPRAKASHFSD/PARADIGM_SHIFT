require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const jwt = require('jsonwebtoken');
const http = require('http');
const { Server } = require('socket.io');

const User = require('./models/User');
const { isValidObjectId } = require('./utils/validation');
const {
  isOriginAllowed,
  requireTrustedCompanyName,
  canAccessSocketRoom,
  validateChatMessagePayload,
  sanitizeErrorResponse,
} = require('./utils/securityPolicy');
const {
  validateStartupConfig,
  shouldAllowMemoryFallback,
  buildHealthStatus,
} = require('./utils/startupConfig');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: (origin, callback) => {
      if (isOriginAllowed(origin, process.env)) {
        return callback(null, true);
      }
      return callback(new Error('Origin not allowed by Socket CORS'));
    },
    credentials: true,
  },
});

app.set('io', io);

// ── Socket.IO JWT authentication (SEC-006) ──────────────────
io.use(async (socket, next) => {
  try {
    if (!process.env.JWT_SECRET) {
      return next(new Error('Authentication unavailable'));
    }
    const authToken = socket.handshake.auth && typeof socket.handshake.auth.token === 'string'
      ? socket.handshake.auth.token
      : null;
    const headerToken = socket.handshake.headers && typeof socket.handshake.headers.authorization === 'string'
      && socket.handshake.headers.authorization.startsWith('Bearer ')
      ? socket.handshake.headers.authorization.slice(7).trim()
      : null;
    const token = authToken || headerToken;
    if (!token) {
      return next(new Error('Authentication required'));
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
    if (!decoded || !isValidObjectId(decoded.id)) {
      return next(new Error('Invalid token'));
    }

    const user = await User.findById(decoded.id);
    if (!user || user.status !== 'Active') {
      return next(new Error('Account inactive or not found'));
    }

    const companyName = requireTrustedCompanyName(user);
    if (!companyName) {
      return next(new Error('Verified organization membership required'));
    }

    socket.user = user;
    socket.companyName = companyName;
    return next();
  } catch (err) {
    return next(new Error('Invalid or expired token'));
  }
});

io.on('connection', (socket) => {
  // Automatically bind socket to server-verified organization room
  socket.join(socket.companyName);

  socket.on('joinCompanyRoom', (requestedRoom) => {
    if (canAccessSocketRoom(socket.user, requestedRoom)) {
      socket.join(socket.companyName);
    }
  });

  socket.on('chatMessage', async (data) => {
    try {
      const validated = validateChatMessagePayload(data);
      if (!validated) return;

      const Message = require('./models/Message');
      const newMessage = await Message.create({
        senderId: socket.user._id,
        senderName: socket.user.name,
        senderAvatar: socket.user.avatar || '',
        companyName: socket.companyName,
        content: validated.content,
      });

      io.to(socket.companyName).emit('newMessage', newMessage);
    } catch (err) {
      console.error('Socket chatMessage error:', err.message);
    }
  });

  socket.on('disconnect', () => {});
});

// ── Security & parsing ──────────────────────────────────────
app.use(helmet({
  crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' },
}));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
if (process.env.NODE_ENV !== 'production') {
  app.use(morgan('dev'));
}

// ── CORS — explicit allowlist (SEC-007) ─────────────────────
app.use(cors({
  origin: (origin, callback) => {
    if (isOriginAllowed(origin, process.env)) {
      return callback(null, true);
    }
    const err = new Error('Not allowed by CORS');
    err.status = 403;
    return callback(err);
  },
  credentials: true,
}));

// ── Rate limiting (SEC-014) ─────────────────────────────────
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 25,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many authentication attempts. Please try again later.' },
});

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Rate limit exceeded. Please try again later.' },
});

// ── API routes ──────────────────────────────────────────────
const rp = process.env.NODE_ENV === 'production' ? '' : '/api';

app.use(`${rp}`, apiLimiter);
app.use(`${rp}/auth`, authLimiter, require('./routes/auth'));
app.use(`${rp}/employees`, require('./routes/employees'));
app.use(`${rp}/tasks`, require('./routes/tasks'));
app.use(`${rp}/leaves`, require('./routes/leaves'));
app.use(`${rp}/expenses`, require('./routes/expenses'));
app.use(`${rp}/documents`, require('./routes/documents'));
app.use(`${rp}/attendance`, require('./routes/attendance'));
app.use(`${rp}/departments`, require('./routes/departments'));
app.use(`${rp}/announcements`, require('./routes/announcements'));
app.use(`${rp}/payslips`, require('./routes/payslips'));
app.use(`${rp}/notifications`, require('./routes/notifications'));
app.use(`${rp}/dashboard`, require('./routes/dashboard'));
app.use(`${rp}/meetings`, require('./routes/meetings'));
app.use(`${rp}/settings`, require('./routes/settings'));
app.use(`${rp}/workspace`, require('./routes/workspace'));

// ── Health & readiness checks ───────────────────────────────
app.get(`${rp}/health/live`, (req, res) => {
  res.status(200).json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.get(`${rp}/health/ready`, (req, res) => {
  const health = buildHealthStatus({
    readyState: mongoose.connection.readyState,
    isProd: process.env.NODE_ENV === 'production',
  });
  res.status(health.statusCode).json(health.body);
});

app.get(`${rp}/health`, (req, res) => {
  const health = buildHealthStatus({
    readyState: mongoose.connection.readyState,
    isProd: process.env.NODE_ENV === 'production',
  });
  res.status(health.statusCode).json(health.body);
});

// ── 404 handler ─────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found.' });
});

// ── Error handler (SEC-023) ─────────────────────────────────
app.use((err, req, res, _next) => {
  console.error('[ERROR]', err.message);
  const safe = sanitizeErrorResponse(err);
  res.status(safe.status).json(safe.body);
});

// ── Database & startup safeguards (Phase 1I) ────────────────
const PORT = process.env.PORT || 5050;

async function connectDB() {
  const configCheck = validateStartupConfig(process.env);
  if (!configCheck.valid) {
    console.error('❌ Invalid security configuration:', configCheck.errors.join(' '));
    process.exit(1);
  }

  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/paradigm_shift';
  try {
    await mongoose.connect(uri);
    console.log('✅ MongoDB connected:', uri.replace(/\/\/.*@/, '//<credentials>@'));
    return;
  } catch (err) {
    if (!shouldAllowMemoryFallback(process.env)) {
      console.error('❌ MongoDB connection failed and ephemeral fallback is disabled.');
      process.exit(1);
    }
    console.warn('⚠️  External MongoDB unavailable; starting explicit dev-only in-memory MongoDB...');
  }

  try {
    const { MongoMemoryServer } = require('mongodb-memory-server');
    const mongod = await MongoMemoryServer.create();
    const memUri = mongod.getUri();
    await mongoose.connect(memUri);
    console.log('✅ Dev-only in-memory MongoDB started.');
  } catch (memErr) {
    console.error('❌ Could not start dev in-memory MongoDB:', memErr.message);
    process.exit(1);
  }
}

if (require.main === module) {
  connectDB().then(() => {
    server.listen(PORT, () => {
      console.log(`🚀 Paradigm Shift API running on port ${PORT}`);
    });
  });
}

app.server = server;
app.io = io;

module.exports = app;
