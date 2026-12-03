const express = require('express');
const Task = require('../models/Task');
const User = require('../models/User');
const { auth, authorize, requireCompanyContext, requireFeature } = require('../middleware/auth');
const { isValidObjectId, isPlainObject, isNonEmptyString, validateEnum, validateDate, pickAllowedFields } = require('../utils/validation');
const { sanitizeErrorResponse } = require('../utils/securityPolicy');

const router = express.Router();
const TASK_STATUSES = ['todo', 'inProgress', 'review', 'completed', 'cancelled'];
const TASK_PRIORITIES = ['high', 'medium', 'low'];

// GET /api/tasks
router.get('/', auth, requireCompanyContext, requireFeature('enableTasks'), async (req, res) => {
  try {
    const { status, priority, assignee } = req.query;
    const filter = { companyName: req.companyName };
    if (validateEnum(status, TASK_STATUSES)) filter.status = status;
    if (validateEnum(priority, TASK_PRIORITIES)) filter.priority = priority;
    if (req.user.role === 'employee') {
      filter.assignee = req.user._id;
    } else if (assignee !== undefined) {
      if (!isValidObjectId(assignee)) return res.status(400).json({ error: 'Invalid assignee ID.' });
      filter.assignee = assignee;
    }

    const tasks = await Task.find(filter).populate('assignee', 'name email employeeId').sort({ createdAt: -1 });
    return res.json({ tasks });
  } catch (err) {
    const safe = sanitizeErrorResponse(err);
    return res.status(safe.status).json(safe.body);
  }
});

// POST /api/tasks — admin/hr only (SEC-010)
router.post('/', auth, authorize('admin', 'hr'), requireCompanyContext, requireFeature('enableTasks'), async (req, res) => {
  try {
    if (!isPlainObject(req.body) || !isNonEmptyString(req.body.title, 200)) {
      return res.status(400).json({ error: 'Valid task title is required.' });
    }
    const allowed = pickAllowedFields(req.body, ['title', 'description', 'priority', 'status', 'assignee', 'category', 'tags', 'dueDate']);
    if (allowed.priority && !validateEnum(allowed.priority, TASK_PRIORITIES)) {
      return res.status(400).json({ error: 'Invalid priority.' });
    }
    if (allowed.status && !validateEnum(allowed.status, TASK_STATUSES)) {
      return res.status(400).json({ error: 'Invalid status.' });
    }
    if (allowed.dueDate) {
      const d = validateDate(allowed.dueDate);
      if (!d) return res.status(400).json({ error: 'Invalid dueDate.' });
      allowed.dueDate = d;
    }
    if (allowed.assignee !== undefined) {
      if (!isValidObjectId(allowed.assignee)) return res.status(400).json({ error: 'Invalid assignee ID.' });
      const target = await User.findOne({ _id: allowed.assignee, companyName: req.companyName, status: 'Active' });
      if (!target) return res.status(404).json({ error: 'Assignee not found in your organization.' });
      allowed.assigneeName = target.name;
    }

    const task = await Task.create({ ...allowed, companyName: req.companyName });
    if (req.app.get('io')) {
      req.app.get('io').to(req.companyName).emit('DATA_UPDATED', { type: 'TASKS' });
    }
    return res.status(201).json({ task });
  } catch (err) {
    const safe = sanitizeErrorResponse(err);
    return res.status(safe.status).json(safe.body);
  }
});

// PUT /api/tasks/:id — admin/hr can update allowlisted fields; assignee can only update status/subtasks
router.put('/:id', auth, requireCompanyContext, requireFeature('enableTasks'), async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id) || !isPlainObject(req.body)) {
      return res.status(400).json({ error: 'Invalid request.' });
    }

    const existing = await Task.findOne({ _id: req.params.id, companyName: req.companyName });
    if (!existing) return res.status(404).json({ error: 'Task not found.' });

    const isPrivileged = req.user.role === 'admin' || req.user.role === 'hr';
    const isAssignee = existing.assignee && existing.assignee.toString() === req.user._id.toString();
    if (!isPrivileged && !isAssignee) {
      return res.status(403).json({ error: 'You do not have permission to modify this task.' });
    }

    const allowedFields = isPrivileged
      ? ['title', 'description', 'priority', 'status', 'assignee', 'category', 'tags', 'dueDate', 'subtasks']
      : ['status', 'subtasks'];
    const updates = pickAllowedFields(req.body, allowedFields);

    if (updates.assignee !== undefined) {
      if (!isValidObjectId(updates.assignee)) return res.status(400).json({ error: 'Invalid assignee ID.' });
      const target = await User.findOne({ _id: updates.assignee, companyName: req.companyName, status: 'Active' });
      if (!target) return res.status(404).json({ error: 'Assignee not found in your organization.' });
      updates.assigneeName = target.name;
    }

    const task = await Task.findOneAndUpdate(
      { _id: req.params.id, companyName: req.companyName },
      updates,
      { new: true, runValidators: true }
    );
    if (req.app.get('io')) {
      req.app.get('io').to(req.companyName).emit('DATA_UPDATED', { type: 'TASKS' });
    }
    return res.json({ task });
  } catch (err) {
    const safe = sanitizeErrorResponse(err);
    return res.status(safe.status).json(safe.body);
  }
});

// DELETE /api/tasks/:id — admin/hr only (SEC-010)
router.delete('/:id', auth, authorize('admin', 'hr'), requireCompanyContext, requireFeature('enableTasks'), async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: 'Invalid task identifier.' });
    }
    const deleted = await Task.findOneAndDelete({ _id: req.params.id, companyName: req.companyName });
    if (!deleted) return res.status(404).json({ error: 'Task not found.' });
    if (req.app.get('io')) {
      req.app.get('io').to(req.companyName).emit('DATA_UPDATED', { type: 'TASKS' });
    }
    return res.json({ message: 'Task deleted.' });
  } catch (err) {
    const safe = sanitizeErrorResponse(err);
    return res.status(safe.status).json(safe.body);
  }
});

module.exports = router;
