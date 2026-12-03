const express = require('express');
const Payslip = require('../models/Payslip');
const { auth, authorize, requireCompanyContext, requireFeature } = require('../middleware/auth');
const { buildPayslipQueryFilter, sanitizeErrorResponse } = require('../utils/securityPolicy');

const router = express.Router();

// GET /api/payslips — strict ownership for employees; org-scoped for admin/hr (SEC-004)
router.get('/', auth, requireCompanyContext, requireFeature('enablePayroll'), async (req, res) => {
  try {
    const filter = buildPayslipQueryFilter(req.user, req.query.employee);
    if (!filter) {
      return res.status(403).json({ error: 'Access denied.' });
    }
    if (filter.invalidEmployeeId) {
      return res.status(400).json({ error: 'Invalid employee filter.' });
    }

    const payslips = await Payslip.find(filter)
      .populate('employee', 'name employeeId department')
      .sort({ date: -1 });
    return res.json({ payslips });
  } catch (err) {
    const safe = sanitizeErrorResponse(err);
    return res.status(safe.status).json(safe.body);
  }
});

// POST /api/payslips — Disabled in Phase 1 containment (unvalidated financial creation)
router.post('/', auth, authorize('admin', 'hr'), requireCompanyContext, (req, res) => {
  return res.status(501).json({
    error: 'Legacy payroll mutations are temporarily disabled pending enterprise payroll engine implementation.',
  });
});

// PUT /api/payslips/:id — Disabled in Phase 1 containment
router.put('/:id', auth, authorize('admin', 'hr'), requireCompanyContext, (req, res) => {
  return res.status(501).json({
    error: 'Legacy payroll mutations are temporarily disabled pending enterprise payroll engine implementation.',
  });
});

module.exports = router;
