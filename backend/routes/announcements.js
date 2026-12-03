const express = require('express');
const Announcement = require('../models/Announcement');
const Notification = require('../models/Notification');
const User = require('../models/User');
const { auth, authorize, requireCompanyContext, requireFeature } = require('../middleware/auth');
const { isValidObjectId, isPlainObject, isNonEmptyString, validateEnum, validateBoolean, pickAllowedFields } = require('../utils/validation');
const { sanitizeErrorResponse } = require('../utils/securityPolicy');

const router = express.Router();
const CATEGORIES = ['General', 'HR', 'IT', 'Event', 'Policy', 'Urgent'];
const PRIORITIES = ['low', 'medium', 'high'];

// GET /api/announcements — organization-scoped
router.get('/', auth, requireCompanyContext, requireFeature('enableAnnouncements'), async (req, res) => {
  try {
    const announcements = await Announcement.find({ companyName: req.companyName }).sort({ pinned: -1, createdAt: -1 });
    return res.json({ announcements });
  } catch (err) {
    const safe = sanitizeErrorResponse(err);
    return res.status(safe.status).json(safe.body);
  }
});

// POST /api/announcements — admin/hr within same organization
router.post('/', auth, authorize('admin', 'hr'), requireCompanyContext, requireFeature('enableAnnouncements'), async (req, res) => {
  try {
    if (!isPlainObject(req.body) || !isNonEmptyString(req.body.title, 200) || !isNonEmptyString(req.body.content, 5000)) {
      return res.status(400).json({ error: 'Valid title and content are required.' });
    }

    const category = validateEnum(req.body.category, CATEGORIES) || 'General';
    const priority = validateEnum(req.body.priority, PRIORITIES) || 'medium';
    const pinned = validateBoolean(req.body.pinned) ?? false;

    const announcement = await Announcement.create({
      title: req.body.title.trim(),
      content: req.body.content.trim(),
      category,
      priority,
      pinned,
      companyName: req.companyName,
      author: req.user._id,
      authorName: req.user.name,
    });

    const employees = await User.find({ companyName: req.companyName, status: 'Active', role: { $in: ['employee', 'hr'] } });
    const notifications = employees.map(emp => ({
      user: emp._id,
      type: 'system',
      title: `Announcement: ${announcement.title}`,
      message: announcement.content,
      companyName: req.companyName,
    }));

    if (notifications.length > 0) {
      await Notification.insertMany(notifications);
    }

    if (req.app.get('io')) {
      req.app.get('io').to(req.companyName).emit('DATA_UPDATED', { type: 'ANNOUNCEMENTS' });
    }

    return res.status(201).json({ announcement });
  } catch (err) {
    const safe = sanitizeErrorResponse(err);
    return res.status(safe.status).json(safe.body);
  }
});

// PUT /api/announcements/:id — admin/hr within same organization
router.put('/:id', auth, authorize('admin', 'hr'), requireCompanyContext, requireFeature('enableAnnouncements'), async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id) || !isPlainObject(req.body)) {
      return res.status(400).json({ error: 'Invalid request.' });
    }
    const updates = pickAllowedFields(req.body, ['title', 'content', 'category', 'priority', 'pinned']);
    const announcement = await Announcement.findOneAndUpdate(
      { _id: req.params.id, companyName: req.companyName },
      updates,
      { new: true, runValidators: true }
    );
    if (!announcement) return res.status(404).json({ error: 'Announcement not found.' });

    if (req.app.get('io')) {
      req.app.get('io').to(req.companyName).emit('DATA_UPDATED', { type: 'ANNOUNCEMENTS' });
    }
    return res.json({ announcement });
  } catch (err) {
    const safe = sanitizeErrorResponse(err);
    return res.status(safe.status).json(safe.body);
  }
});

// DELETE /api/announcements/:id — admin/hr within same organization
router.delete('/:id', auth, authorize('admin', 'hr'), requireCompanyContext, requireFeature('enableAnnouncements'), async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: 'Invalid announcement identifier.' });
    }
    const deleted = await Announcement.findOneAndDelete({ _id: req.params.id, companyName: req.companyName });
    if (!deleted) return res.status(404).json({ error: 'Announcement not found.' });

    if (req.app.get('io')) {
      req.app.get('io').to(req.companyName).emit('DATA_UPDATED', { type: 'ANNOUNCEMENTS' });
    }
    return res.json({ message: 'Announcement deleted.' });
  } catch (err) {
    const safe = sanitizeErrorResponse(err);
    return res.status(safe.status).json(safe.body);
  }
});

module.exports = router;
