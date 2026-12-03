const express = require('express');
const crypto = require('crypto');
const Expense = require('../models/Expense');
const { auth, authorize, requireCompanyContext, requireFeature } = require('../middleware/auth');
const { isValidObjectId, isPlainObject, isNonEmptyString, validateEnum, validateDate, validateNumber } = require('../utils/validation');
const { sanitizeErrorResponse } = require('../utils/securityPolicy');

const router = express.Router();
const EXPENSE_CATEGORIES = ['Travel', 'Food', 'Software', 'Equipment', 'Training', 'Marketing', 'Other'];
const EXPENSE_STATUSES = ['pending', 'approved', 'rejected'];

// GET /api/expenses
router.get('/', auth, requireCompanyContext, requireFeature('enableExpenses'), async (req, res) => {
  try {
    const filter = { companyName: req.companyName };
    if (req.user.role === 'employee') filter.employee = req.user._id;
    if (validateEnum(req.query.status, EXPENSE_STATUSES)) filter.status = req.query.status;
    if (validateEnum(req.query.category, EXPENSE_CATEGORIES)) filter.category = req.query.category;

    const expenses = await Expense.find(filter).populate('employee', 'name employeeId department').sort({ createdAt: -1 });
    const totals = {
      total: expenses.reduce((s, e) => s + e.amount, 0),
      pending: expenses.filter(e => e.status === 'pending').reduce((s, e) => s + e.amount, 0),
      approved: expenses.filter(e => e.status === 'approved').reduce((s, e) => s + e.amount, 0),
      rejected: expenses.filter(e => e.status === 'rejected').reduce((s, e) => s + e.amount, 0),
    };
    return res.json({ expenses, totals });
  } catch (err) {
    const safe = sanitizeErrorResponse(err);
    return res.status(safe.status).json(safe.body);
  }
});

// POST /api/expenses — submit (SEC-009: allowlisted, forces pending, positive amount)
router.post('/', auth, requireCompanyContext, requireFeature('enableExpenses'), async (req, res) => {
  try {
    if (!isPlainObject(req.body)) {
      return res.status(400).json({ error: 'Invalid request payload.' });
    }
    const title = isNonEmptyString(req.body.title, 200) ? req.body.title.trim() : null;
    const description = isNonEmptyString(req.body.description, 1000) ? req.body.description.trim() : '';
    const category = validateEnum(req.body.category, EXPENSE_CATEGORIES) || 'Other';
    const amount = validateNumber(req.body.amount, { min: 0.01, max: 10000000 });
    const date = validateDate(req.body.date);

    if (!title || amount === null || !date) {
      return res.status(400).json({ error: 'Valid title, positive amount, and date are required.' });
    }

    const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
    const expense = await Expense.create({
      employee: req.user._id,
      employeeName: req.user.name,
      department: req.user.department || '',
      title,
      description,
      category,
      amount,
      date,
      receiptNo: `EXP-${new Date().getUTCFullYear()}-${suffix}`,
      status: 'pending',
      companyName: req.companyName,
    });
    if (req.app.get('io')) {
      req.app.get('io').to(req.companyName).emit('DATA_UPDATED', { type: 'EXPENSES' });
    }
    return res.status(201).json({ expense });
  } catch (err) {
    const safe = sanitizeErrorResponse(err);
    return res.status(safe.status).json(safe.body);
  }
});

// PUT /api/expenses/:id/approve — admin/hr within same organization, pending only
router.put('/:id/approve', auth, authorize('admin', 'hr'), requireCompanyContext, requireFeature('enableExpenses'), async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: 'Invalid expense identifier.' });
    }
    const existing = await Expense.findOne({ _id: req.params.id, companyName: req.companyName, status: 'pending' });
    if (!existing) return res.status(404).json({ error: 'Pending expense not found.' });
    if (existing.employee.toString() === req.user._id.toString()) {
      return res.status(403).json({ error: 'Users cannot approve their own expense claims.' });
    }

    existing.status = 'approved';
    existing.approvedBy = req.user._id;
    await existing.save();

    if (req.app.get('io')) {
      req.app.get('io').to(req.companyName).emit('DATA_UPDATED', { type: 'EXPENSES' });
    }
    return res.json({ expense: existing });
  } catch (err) {
    const safe = sanitizeErrorResponse(err);
    return res.status(safe.status).json(safe.body);
  }
});

// PUT /api/expenses/:id/reject
router.put('/:id/reject', auth, authorize('admin', 'hr'), requireCompanyContext, requireFeature('enableExpenses'), async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: 'Invalid expense identifier.' });
    }
    const expense = await Expense.findOneAndUpdate(
      { _id: req.params.id, companyName: req.companyName, status: 'pending' },
      { status: 'rejected', approvedBy: req.user._id },
      { new: true, runValidators: true }
    );
    if (!expense) return res.status(404).json({ error: 'Pending expense not found.' });
    if (req.app.get('io')) {
      req.app.get('io').to(req.companyName).emit('DATA_UPDATED', { type: 'EXPENSES' });
    }
    return res.json({ expense });
  } catch (err) {
    const safe = sanitizeErrorResponse(err);
    return res.status(safe.status).json(safe.body);
  }
});

// DELETE /api/expenses/:id — pending claims only
router.delete('/:id', auth, requireCompanyContext, requireFeature('enableExpenses'), async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: 'Invalid expense identifier.' });
    }
    const deleted = await Expense.findOneAndDelete({
      _id: req.params.id,
      employee: req.user._id,
      companyName: req.companyName,
      status: 'pending',
    });
    if (!deleted) return res.status(404).json({ error: 'Pending expense not found.' });
    if (req.app.get('io')) {
      req.app.get('io').to(req.companyName).emit('DATA_UPDATED', { type: 'EXPENSES' });
    }
    return res.json({ message: 'Expense deleted.' });
  } catch (err) {
    const safe = sanitizeErrorResponse(err);
    return res.status(safe.status).json(safe.body);
  }
});

module.exports = router;
