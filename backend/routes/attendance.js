const express = require('express');
const Attendance = require('../models/Attendance');
const User = require('../models/User');
const { auth, authorize, requireCompanyContext } = require('../middleware/auth');
const { isValidObjectId, isPlainObject, validateDate, validateEnum, pickAllowedFields } = require('../utils/validation');
const { sanitizeErrorResponse } = require('../utils/securityPolicy');

const router = express.Router();
const ATTENDANCE_STATUSES = ['Present', 'Absent', 'Half Day', 'On Leave', 'WFH'];

// GET /api/attendance — organization-scoped
router.get('/', auth, requireCompanyContext, async (req, res) => {
  try {
    const filter = { companyName: req.companyName };
    if (req.user.role === 'employee') filter.employee = req.user._id;
    if (req.query.date) {
      const d = validateDate(req.query.date);
      if (!d) return res.status(400).json({ error: 'Invalid date filter.' });
      filter.date = d;
    }
    if (validateEnum(req.query.status, ATTENDANCE_STATUSES)) filter.status = req.query.status;
    if (req.query.from && req.query.to) {
      const from = validateDate(req.query.from);
      const to = validateDate(req.query.to);
      if (!from || !to) return res.status(400).json({ error: 'Invalid date range.' });
      filter.date = { $gte: from, $lte: to };
    }

    const records = await Attendance.find(filter).populate('employee', 'name employeeId department').sort({ date: -1 });
    return res.json({ attendance: records });
  } catch (err) {
    const safe = sanitizeErrorResponse(err);
    return res.status(safe.status).json(safe.body);
  }
});

// POST /api/attendance — mark (admin/hr within same organization)
router.post('/', auth, authorize('admin', 'hr'), requireCompanyContext, async (req, res) => {
  try {
    if (!isPlainObject(req.body) || !isValidObjectId(req.body.employee)) {
      return res.status(400).json({ error: 'Valid employee ID is required.' });
    }
    const target = await User.findOne({ _id: req.body.employee, companyName: req.companyName });
    if (!target) return res.status(404).json({ error: 'Employee not found in your organization.' });

    const date = validateDate(req.body.date);
    if (!date) return res.status(400).json({ error: 'Valid date is required.' });

    const allowed = pickAllowedFields(req.body, ['checkIn', 'checkOut', 'status', 'hoursWorked']);
    const record = await Attendance.create({
      ...allowed,
      employee: target._id,
      employeeName: target.name,
      date,
      companyName: req.companyName,
    });
    return res.status(201).json({ attendance: record });
  } catch (err) {
    if (err.code === 11000) return res.status(400).json({ error: 'Attendance already marked for this date.' });
    const safe = sanitizeErrorResponse(err);
    return res.status(safe.status).json(safe.body);
  }
});

// GET /api/attendance/today — logged in employee
router.get('/today', auth, requireCompanyContext, async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const record = await Attendance.findOne({
      employee: req.user._id,
      companyName: req.companyName,
      date: today,
    });
    return res.json({ attendance: record });
  } catch (err) {
    const safe = sanitizeErrorResponse(err);
    return res.status(safe.status).json(safe.body);
  }
});

// POST /api/attendance/clock-in
router.post('/clock-in', auth, requireCompanyContext, async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const now = new Date();
    const checkInTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

    const existing = await Attendance.findOne({ employee: req.user._id, date: today });
    if (existing) return res.status(400).json({ error: 'Already clocked in today.' });

    const record = await Attendance.create({
      employee: req.user._id,
      employeeName: req.user.name,
      date: today,
      checkIn: checkInTime,
      status: 'Present',
      companyName: req.companyName,
    });

    if (req.app.get('io')) {
      req.app.get('io').to(req.companyName).emit('DATA_UPDATED', { type: 'ATTENDANCE' });
    }
    return res.status(201).json({ attendance: record });
  } catch (err) {
    if (err.code === 11000) return res.status(400).json({ error: 'Already clocked in today.' });
    const safe = sanitizeErrorResponse(err);
    return res.status(safe.status).json(safe.body);
  }
});

// POST /api/attendance/clock-out
router.post('/clock-out', auth, requireCompanyContext, async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const now = new Date();
    const checkOutTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

    const record = await Attendance.findOne({ employee: req.user._id, companyName: req.companyName, date: today });
    if (!record) return res.status(404).json({ error: 'No clock-in record found for today.' });
    if (record.checkOut) return res.status(400).json({ error: 'Already clocked out today.' });

    record.checkOut = checkOutTime;
    if (record.checkIn) {
      const [inH, inM] = record.checkIn.split(':').map(Number);
      const [outH, outM] = checkOutTime.split(':').map(Number);
      const diffMinutes = Math.max(0, (outH * 60 + outM) - (inH * 60 + inM));
      record.hoursWorked = parseFloat((diffMinutes / 60).toFixed(2));
    }

    await record.save();
    if (req.app.get('io')) {
      req.app.get('io').to(req.companyName).emit('DATA_UPDATED', { type: 'ATTENDANCE' });
    }
    return res.json({ attendance: record });
  } catch (err) {
    const safe = sanitizeErrorResponse(err);
    return res.status(safe.status).json(safe.body);
  }
});

// PUT /api/attendance/:id — admin/hr within same organization
router.put('/:id', auth, authorize('admin', 'hr'), requireCompanyContext, async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id) || !isPlainObject(req.body)) {
      return res.status(400).json({ error: 'Invalid request.' });
    }
    const updates = pickAllowedFields(req.body, ['checkIn', 'checkOut', 'status', 'hoursWorked']);
    const record = await Attendance.findOneAndUpdate(
      { _id: req.params.id, companyName: req.companyName },
      updates,
      { new: true, runValidators: true }
    );
    if (!record) return res.status(404).json({ error: 'Record not found.' });
    return res.json({ attendance: record });
  } catch (err) {
    const safe = sanitizeErrorResponse(err);
    return res.status(safe.status).json(safe.body);
  }
});

module.exports = router;
