const jwt = require('jsonwebtoken');
const User = require('../models/User');
const CompanySettings = require('../models/CompanySettings');
const { isValidObjectId } = require('../utils/validation');
const {
  extractBearerToken,
  requireTrustedCompanyName,
  isFeatureEnabled,
} = require('../utils/securityPolicy');

// Verify JWT, algorithm, user existence, and Active account status
const auth = async (req, res, next) => {
  try {
    if (!process.env.JWT_SECRET) {
      return res.status(503).json({ error: 'Authentication service is not configured.' });
    }

    const token = extractBearerToken(req.headers.authorization);
    if (!token) {
      return res.status(401).json({ error: 'Access denied. No token provided.' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
    if (!decoded || !isValidObjectId(decoded.id)) {
      return res.status(401).json({ error: 'Invalid token payload.' });
    }

    const user = await User.findById(decoded.id);
    if (!user) {
      return res.status(401).json({ error: 'User not found.' });
    }

    if (user.status !== 'Active') {
      return res.status(403).json({ error: 'Account is inactive or suspended.' });
    }

    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token.' });
  }
};

// Restrict to specific roles
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'You do not have permission to perform this action.' });
    }
    next();
  };
};

// Require trusted, non-empty server-side organization context
const requireCompanyContext = (req, res, next) => {
  const companyName = requireTrustedCompanyName(req.user);
  if (!companyName) {
    return res.status(403).json({ error: 'Verified organization membership is required for this operation.' });
  }
  req.companyName = companyName;
  next();
};

// Enforce CompanySettings feature flags and maintenance mode on the backend
const requireFeature = (featureKey) => {
  return async (req, res, next) => {
    try {
      const companyName = req.companyName || requireTrustedCompanyName(req.user);
      if (!companyName) {
        return res.status(403).json({ error: 'Verified organization membership is required.' });
      }
      const settings = await CompanySettings.findOne({ companyName });
      if (!isFeatureEnabled(settings, featureKey)) {
        return res.status(423).json({ error: 'This module is currently disabled or under maintenance.' });
      }
      next();
    } catch (err) {
      return res.status(500).json({ error: 'Failed to verify module availability.' });
    }
  };
};

module.exports = { auth, authorize, requireCompanyContext, requireFeature };
