const express = require('express');
const Notification = require('../models/Notification');
const { auth } = require('../middleware/auth');
const { isValidObjectId } = require('../utils/validation');
const { sanitizeErrorResponse } = require('../utils/securityPolicy');

const router = express.Router();

// GET /api/notifications
router.get('/', auth, async (req, res) => {
  try {
    const notifications = await Notification.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(50);
    const unreadCount = await Notification.countDocuments({ user: req.user._id, read: false });
    return res.json({ notifications, unreadCount });
  } catch (err) {
    const safe = sanitizeErrorResponse(err);
    return res.status(safe.status).json(safe.body);
  }
});

// PUT /api/notifications/:id/read — strict ownership check (SEC-010)
router.put('/:id/read', auth, async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: 'Invalid notification identifier.' });
    }
    const updated = await Notification.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      { read: true },
      { new: true }
    );
    if (!updated) return res.status(404).json({ error: 'Notification not found.' });
    return res.json({ message: 'Marked as read.' });
  } catch (err) {
    const safe = sanitizeErrorResponse(err);
    return res.status(safe.status).json(safe.body);
  }
});

// PUT /api/notifications/read-all
router.put('/read-all', auth, async (req, res) => {
  try {
    await Notification.updateMany({ user: req.user._id, read: false }, { read: true });
    return res.json({ message: 'All notifications marked as read.' });
  } catch (err) {
    const safe = sanitizeErrorResponse(err);
    return res.status(safe.status).json(safe.body);
  }
});

// DELETE /api/notifications/:id
router.delete('/:id', auth, async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: 'Invalid notification identifier.' });
    }
    const deleted = await Notification.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!deleted) return res.status(404).json({ error: 'Notification not found.' });
    return res.json({ message: 'Notification deleted.' });
  } catch (err) {
    const safe = sanitizeErrorResponse(err);
    return res.status(safe.status).json(safe.body);
  }
});

module.exports = router;
