const express = require('express');
const CompanySettings = require('../models/CompanySettings');
const { auth, authorize, requireCompanyContext } = require('../middleware/auth');
const { isPlainObject, validateEnum, validateBoolean, isNonEmptyString, pickAllowedFields } = require('../utils/validation');
const { sanitizeErrorResponse } = require('../utils/securityPolicy');

const router = express.Router();
const FEATURE_KEYS = [
  'enableLeaves',
  'enableExpenses',
  'enableTimeTracking',
  'enablePayroll',
  'enableAnnouncements',
  'enableTasks',
  'enableDocuments',
  'enableMeetings',
];

// GET /api/settings — organization-scoped
router.get('/', auth, requireCompanyContext, async (req, res) => {
  try {
    let settings = await CompanySettings.findOne({ companyName: req.companyName });
    if (!settings) {
      settings = await CompanySettings.create({ companyName: req.companyName });
    }
    return res.json({ settings });
  } catch (err) {
    const safe = sanitizeErrorResponse(err);
    return res.status(safe.status).json(safe.body);
  }
});

// PUT /api/settings — admin only within same organization, validated fields
router.put('/', auth, authorize('admin'), requireCompanyContext, async (req, res) => {
  try {
    if (!isPlainObject(req.body)) {
      return res.status(400).json({ error: 'Invalid request payload.' });
    }

    let settings = await CompanySettings.findOne({ companyName: req.companyName });
    if (!settings) {
      settings = new CompanySettings({ companyName: req.companyName });
    }

    if (req.body.theme !== undefined) {
      if (!isPlainObject(req.body.theme)) return res.status(400).json({ error: 'Invalid theme object.' });
      if (req.body.theme.primaryColor !== undefined) {
        if (!isNonEmptyString(req.body.theme.primaryColor, 32)) {
          return res.status(400).json({ error: 'Invalid primaryColor.' });
        }
        settings.theme.primaryColor = req.body.theme.primaryColor.trim();
      }
      if (req.body.theme.mode !== undefined) {
        const mode = validateEnum(req.body.theme.mode, ['light', 'dark', 'system']);
        if (!mode) return res.status(400).json({ error: 'Invalid theme mode.' });
        settings.theme.mode = mode;
      }
    }

    if (req.body.features !== undefined) {
      if (!isPlainObject(req.body.features)) return res.status(400).json({ error: 'Invalid features object.' });
      const pickedFeatures = pickAllowedFields(req.body.features, FEATURE_KEYS);
      for (const [k, v] of Object.entries(pickedFeatures)) {
        const b = validateBoolean(v);
        if (b === null) return res.status(400).json({ error: `Feature ${k} must be a boolean.` });
        settings.features[k] = b;
      }
    }

    if (req.body.maintenanceMode !== undefined) {
      const m = validateBoolean(req.body.maintenanceMode);
      if (m === null) return res.status(400).json({ error: 'maintenanceMode must be a boolean.' });
      settings.maintenanceMode = m;
    }

    await settings.save();

    if (req.app.get('io')) {
      req.app.get('io').to(req.companyName).emit('SETTINGS_UPDATED', settings);
      req.app.get('io').to(req.companyName).emit('DATA_UPDATED', { type: 'SETTINGS' });
    }

    return res.json({ settings });
  } catch (err) {
    const safe = sanitizeErrorResponse(err);
    return res.status(safe.status).json(safe.body);
  }
});

module.exports = router;
