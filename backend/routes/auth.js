const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { auth } = require('../middleware/auth');
const { validateEmail, validatePassword, isPlainObject } = require('../utils/validation');
const { sanitizeProfileUpdate, requireTrustedCompanyName, sanitizeErrorResponse } = require('../utils/securityPolicy');
const { getBoundedJwtExpiresIn } = require('../utils/startupConfig');

const router = express.Router();

const signToken = (id) =>
  jwt.sign({ id: id.toString() }, process.env.JWT_SECRET, {
    algorithm: 'HS256',
    expiresIn: getBoundedJwtExpiresIn(process.env),
  });

// POST /api/auth/register — Disabled in Phase 1 containment (SEC-002)
router.post('/register', (req, res) => {
  return res.status(403).json({
    error: 'Public self-registration is temporarily disabled pending invitation-based organization onboarding.',
  });
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    if (!isPlainObject(req.body)) {
      return res.status(400).json({ error: 'Invalid request payload.' });
    }
    const email = validateEmail(req.body.email);
    const password = validatePassword(req.body.password, 1, 128);
    if (!email || !password) {
      return res.status(400).json({ error: 'Valid email and password strings are required.' });
    }

    const user = await User.findOne({ email }).select('+password');
    if (!user || user.status !== 'Active' || !(await user.comparePassword(password))) {
      return res.status(401).json({ error: 'Invalid credentials or account inactive.' });
    }

    const token = signToken(user._id);
    return res.json({ token, user: user.toJSON() });
  } catch (err) {
    console.error('[AUTH_LOGIN_ERROR]', err.message);
    const safe = sanitizeErrorResponse(err);
    return res.status(safe.status).json(safe.body);
  }
});

// POST /api/auth/google — Disabled in Phase 1 containment (SEC-001)
router.post('/google', (req, res) => {
  return res.status(403).json({
    error: 'Google authentication is temporarily unavailable pending server-side identity token verification.',
  });
});

// POST /api/auth/setup-company — Disabled in Phase 1 containment (SEC-008)
router.post('/setup-company', auth, (req, res) => {
  return res.status(403).json({
    error: 'Self-service organization joining is temporarily disabled pending verified invitations.',
  });
});

// GET /api/auth/me
router.get('/me', auth, async (req, res) => {
  return res.json({ user: req.user.toJSON() });
});

// PUT /api/auth/me
router.put('/me', auth, async (req, res) => {
  try {
    if (!isPlainObject(req.body)) {
      return res.status(400).json({ error: 'Invalid request payload.' });
    }

    // Password change requires verified currentPassword (SEC-018)
    if (req.body.password !== undefined) {
      const currentPassword = validatePassword(req.body.currentPassword, 1, 128);
      const newPassword = validatePassword(req.body.password, 8, 128);
      if (!currentPassword || !newPassword) {
        return res.status(400).json({
          error: 'Current password and a new password (8-128 characters) are required.',
        });
      }
      const userWithPw = await User.findById(req.user._id).select('+password');
      if (!userWithPw || !(await userWithPw.comparePassword(currentPassword))) {
        return res.status(401).json({ error: 'Current password is incorrect.' });
      }
      userWithPw.password = newPassword;
      await userWithPw.save();
    }

    // Strict explicit field allowlist (blocks role, companyName, leaveBalances, salary, email)
    const updates = sanitizeProfileUpdate(req.body);
    const user = await User.findByIdAndUpdate(req.user._id, updates, {
      new: true,
      runValidators: true,
    });

    const companyName = requireTrustedCompanyName(user);
    if (req.app.get('io') && companyName) {
      req.app.get('io').to(companyName).emit('DATA_UPDATED', { type: 'PROFILE' });
    }

    return res.json({ user: user.toJSON() });
  } catch (err) {
    console.error('[AUTH_UPDATE_ME_ERROR]', err.message);
    const safe = sanitizeErrorResponse(err);
    return res.status(safe.status).json(safe.body);
  }
});

module.exports = router;
