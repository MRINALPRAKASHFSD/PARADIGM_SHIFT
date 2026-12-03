const express = require('express');
const Leave = require('../models/Leave');
const User = require('../models/User');
const { auth, authorize, requireCompanyContext, requireFeature } = require('../middleware/auth');
const { isValidObjectId, isPlainObject, validateEnum, validateDate, validateNumber, isNonEmptyString } = require('../utils/validation');
const { sanitizeErrorResponse } = require('../utils/securityPolicy');

const router = express.Router();
const LEAVE_TYPES = ['Casual Leave', 'Sick Leave', 'Vacation', 'Personal Leave', 'Maternity Leave', 'Work From Home'];
const LEAVE_STATUSES = ['pending', 'approved', 'rejected'];

// GET /api/leaves
router.get('/', auth, requireCompanyContext, requireFeature('enableLeaves'), async (req, res) => {
  try {
    const filter = { companyName: req.companyName };
    if (req.user.role === 'employee') filter.employee = req.user._id;
    if (validateEnum(req.query.status, LEAVE_STATUSES)) filter.status = req.query.status;

    const leaves = await Leave.find(filter).populate('employee', 'name employeeId department').sort({ createdAt: -1 });
    return res.json({ leaves });
  } catch (err) {
    const safe = sanitizeErrorResponse(err);
    return res.status(safe.status).json(safe.body);
  }
});

// POST /api/leaves — apply for leave (SEC-009: allowlisted, forces pending, validates dates/days)
router.post('/', auth, requireCompanyContext, requireFeature('enableLeaves'), async (req, res) => {
  try {
    if (!isPlainObject(req.body)) {
      return res.status(400).json({ error: 'Invalid request payload.' });
    }
    const type = validateEnum(req.body.type, LEAVE_TYPES);
    const from = validateDate(req.body.from);
    const to = validateDate(req.body.to);
    const days = validateNumber(req.body.days, { min: 1, max: 365 });
    const reason = isNonEmptyString(req.body.reason, 500) ? req.body.reason.trim() : '';

    if (!type || !from || !to || days === null || to < from) {
      return res.status(400).json({ error: 'Valid leave type, date range, and positive day count are required.' });
    }

    const leave = await Leave.create({
      employee: req.user._id,
      employeeName: req.user.name,
      type,
      from,
      to,
      days,
      reason,
      status: 'pending',
      companyName: req.companyName,
    });
    if (req.app.get('io')) {
      req.app.get('io').to(req.companyName).emit('DATA_UPDATED', { type: 'LEAVES' });
    }
    return res.status(201).json({ leave });
  } catch (err) {
    const safe = sanitizeErrorResponse(err);
    return res.status(safe.status).json(safe.body);
  }
});

// PUT /api/leaves/:id/approve — admin/hr within same organization
router.put('/:id/approve', auth, authorize('admin', 'hr'), requireCompanyContext, requireFeature('enableLeaves'), async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: 'Invalid leave identifier.' });
    }
    const leave = await Leave.findOne({ _id: req.params.id, companyName: req.companyName });
    if (!leave) return res.status(404).json({ error: 'Leave not found.' });
    if (leave.status !== 'pending') return res.status(400).json({ error: 'Leave already processed.' });
    if (leave.employee.toString() === req.user._id.toString()) {
      return res.status(403).json({ error: 'Users cannot approve their own leave requests.' });
    }

    const employee = await User.findOne({ _id: leave.employee, companyName: req.companyName });
    if (employee) {
      const typeKey = leave.type.toLowerCase().split(' ')[0];
      const balanceMap = { casual: 'casual', sick: 'sick', vacation: 'earned', personal: 'casual' };
      const key = balanceMap[typeKey];
      if (key) {
        if ((employee.leaveBalances[key] || 0) < leave.days) {
          return res.status(400).json({ error: `Insufficient ${key} leave balance.` });
        }
        employee.leaveBalances[key] -= leave.days;
        employee.leaveBalances.total = Math.max(0, (employee.leaveBalances.total || 0) - leave.days);
        await employee.save();
      }
    }

    leave.status = 'approved';
    leave.approvedBy = req.user._id;
    await leave.save();

    if (req.app.get('io')) {
      req.app.get('io').to(req.companyName).emit('DATA_UPDATED', { type: 'LEAVES' });
    }
    return res.json({ leave });
  } catch (err) {
    const safe = sanitizeErrorResponse(err);
    return res.status(safe.status).json(safe.body);
  }
});

// PUT /api/leaves/:id/reject — admin/hr within same organization, pending only
router.put('/:id/reject', auth, authorize('admin', 'hr'), requireCompanyContext, requireFeature('enableLeaves'), async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: 'Invalid leave identifier.' });
    }
    const leave = await Leave.findOneAndUpdate(
      { _id: req.params.id, companyName: req.companyName, status: 'pending' },
      { status: 'rejected', approvedBy: req.user._id },
      { new: true, runValidators: true }
    );
    if (!leave) return res.status(404).json({ error: 'Pending leave not found.' });
    if (req.app.get('io')) {
      req.app.get('io').to(req.companyName).emit('DATA_UPDATED', { type: 'LEAVES' });
    }
    return res.json({ leave });
  } catch (err) {
    const safe = sanitizeErrorResponse(err);
    return res.status(safe.status).json(safe.body);
  }
});

// DELETE /api/leaves/:id — cancel own pending leave
router.delete('/:id', auth, requireCompanyContext, requireFeature('enableLeaves'), async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: 'Invalid leave identifier.' });
    }
    const leave = await Leave.findOneAndDelete({
      _id: req.params.id,
      employee: req.user._id,
      companyName: req.companyName,
      status: 'pending',
    });
    if (!leave) return res.status(404).json({ error: 'Leave not found or cannot be cancelled.' });
    if (req.app.get('io')) {
      req.app.get('io').to(req.companyName).emit('DATA_UPDATED', { type: 'LEAVES' });
    }
    return res.json({ message: 'Leave cancelled.' });
  } catch (err) {
    const safe = sanitizeErrorResponse(err);
    return res.status(safe.status).json(safe.body);
  }
});

module.exports = router;
