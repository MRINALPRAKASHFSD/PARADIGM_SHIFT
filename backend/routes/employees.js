const express = require('express');
const User = require('../models/User');
const { auth, authorize, requireCompanyContext } = require('../middleware/auth');
const { isValidObjectId, boundSearch, isPlainObject, isNonEmptyString } = require('../utils/validation');
const {
  projectEmployeeDirectory,
  canAccessEmployeeRecord,
  sanitizeEmployeeUpdate,
  sanitizeErrorResponse,
} = require('../utils/securityPolicy');

const router = express.Router();

// GET /api/employees — organization-scoped; safe directory projection for employees (SEC-003)
router.get('/', auth, requireCompanyContext, async (req, res) => {
  try {
    const { department, status, search } = req.query;
    const filter = { role: 'employee', companyName: req.companyName };
    if (isNonEmptyString(department, 100) && department !== 'All') filter.department = department.trim();
    if (isNonEmptyString(status, 50) && status !== 'All') filter.status = status.trim();

    const safeSearch = boundSearch(search, 64);
    if (safeSearch) {
      filter.$or = [
        { name: { $regex: safeSearch, $options: 'i' } },
        { email: { $regex: safeSearch, $options: 'i' } },
        { employeeId: { $regex: safeSearch, $options: 'i' } },
      ];
    }

    const records = await User.find(filter).sort({ createdAt: -1 });
    const isPrivileged = req.user.role === 'admin' || req.user.role === 'hr';
    const employees = isPrivileged ? records : records.map(projectEmployeeDirectory);

    return res.json({ employees, total: employees.length });
  } catch (err) {
    const safe = sanitizeErrorResponse(err);
    return res.status(safe.status).json(safe.body);
  }
});

// POST /api/employees — Disabled in Phase 1 containment (no shared default passwords, SEC-011)
router.post('/', auth, authorize('admin', 'hr'), requireCompanyContext, (req, res) => {
  return res.status(501).json({
    error: 'Direct employee creation with shared default passwords is disabled pending invitation-based onboarding.',
  });
});

// GET /api/employees/:id — self or admin/hr within same organization (SEC-003)
router.get('/:id', auth, requireCompanyContext, async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: 'Invalid employee identifier.' });
    }
    const employee = await User.findOne({ _id: req.params.id, companyName: req.companyName });
    if (!employee) return res.status(404).json({ error: 'Employee not found.' });

    if (!canAccessEmployeeRecord(req.user, employee)) {
      return res.status(403).json({ error: 'You do not have permission to view this employee record.' });
    }
    return res.json({ employee });
  } catch (err) {
    const safe = sanitizeErrorResponse(err);
    return res.status(safe.status).json(safe.body);
  }
});

// PUT /api/employees/:id — allowlisted update within same organization; blocks hr->admin escalation (SEC-005)
router.put('/:id', auth, authorize('admin', 'hr'), requireCompanyContext, async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id) || !isPlainObject(req.body)) {
      return res.status(400).json({ error: 'Invalid request.' });
    }

    const updates = sanitizeEmployeeUpdate(req.user.role, req.body);
    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ error: 'No permitted update fields provided.' });
    }

    const employee = await User.findOneAndUpdate(
      { _id: req.params.id, companyName: req.companyName },
      updates,
      { new: true, runValidators: true }
    );
    if (!employee) return res.status(404).json({ error: 'Employee not found.' });

    if (req.app.get('io')) {
      req.app.get('io').to(req.companyName).emit('DATA_UPDATED', { type: 'EMPLOYEES' });
    }
    return res.json({ employee });
  } catch (err) {
    const safe = sanitizeErrorResponse(err);
    return res.status(safe.status).json(safe.body);
  }
});

// DELETE /api/employees/:id — controlled deactivation within same organization (preserves history)
router.delete('/:id', auth, authorize('admin'), requireCompanyContext, async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: 'Invalid employee identifier.' });
    }
    if (req.params.id === req.user._id.toString()) {
      return res.status(400).json({ error: 'Administrators cannot deactivate their own active account.' });
    }

    const employee = await User.findOneAndUpdate(
      { _id: req.params.id, companyName: req.companyName },
      { status: 'Inactive' },
      { new: true, runValidators: true }
    );
    if (!employee) return res.status(404).json({ error: 'Employee not found.' });

    if (req.app.get('io')) {
      req.app.get('io').to(req.companyName).emit('DATA_UPDATED', { type: 'EMPLOYEES' });
    }
    return res.json({ message: 'Employee deactivated.', employee });
  } catch (err) {
    const safe = sanitizeErrorResponse(err);
    return res.status(safe.status).json(safe.body);
  }
});

module.exports = router;
