const express = require('express');
const Department = require('../models/Department');
const { auth, authorize, requireCompanyContext } = require('../middleware/auth');
const { isValidObjectId, isPlainObject, isNonEmptyString, pickAllowedFields } = require('../utils/validation');
const { sanitizeErrorResponse } = require('../utils/securityPolicy');

const router = express.Router();

// GET /api/departments — organization-scoped
router.get('/', auth, requireCompanyContext, async (req, res) => {
  try {
    const departments = await Department.find({ companyName: req.companyName }).sort({ name: 1 });
    return res.json({ departments });
  } catch (err) {
    const safe = sanitizeErrorResponse(err);
    return res.status(safe.status).json(safe.body);
  }
});

// POST /api/departments — admin within same organization
router.post('/', auth, authorize('admin'), requireCompanyContext, async (req, res) => {
  try {
    if (!isPlainObject(req.body) || !isNonEmptyString(req.body.name, 100)) {
      return res.status(400).json({ error: 'Valid department name is required.' });
    }
    const allowed = pickAllowedFields(req.body, ['name', 'head', 'employeeCount', 'description', 'budget', 'color']);
    const dept = await Department.create({ ...allowed, companyName: req.companyName });
    return res.status(201).json({ department: dept });
  } catch (err) {
    const safe = sanitizeErrorResponse(err);
    return res.status(safe.status).json(safe.body);
  }
});

// PUT /api/departments/:id — admin within same organization
router.put('/:id', auth, authorize('admin'), requireCompanyContext, async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id) || !isPlainObject(req.body)) {
      return res.status(400).json({ error: 'Invalid request.' });
    }
    const allowed = pickAllowedFields(req.body, ['name', 'head', 'employeeCount', 'description', 'budget', 'color']);
    const dept = await Department.findOneAndUpdate(
      { _id: req.params.id, companyName: req.companyName },
      allowed,
      { new: true, runValidators: true }
    );
    if (!dept) return res.status(404).json({ error: 'Department not found.' });
    return res.json({ department: dept });
  } catch (err) {
    const safe = sanitizeErrorResponse(err);
    return res.status(safe.status).json(safe.body);
  }
});

// DELETE /api/departments/:id — admin within same organization
router.delete('/:id', auth, authorize('admin'), requireCompanyContext, async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: 'Invalid department identifier.' });
    }
    const deleted = await Department.findOneAndDelete({ _id: req.params.id, companyName: req.companyName });
    if (!deleted) return res.status(404).json({ error: 'Department not found.' });
    return res.json({ message: 'Department deleted.' });
  } catch (err) {
    const safe = sanitizeErrorResponse(err);
    return res.status(safe.status).json(safe.body);
  }
});

module.exports = router;
