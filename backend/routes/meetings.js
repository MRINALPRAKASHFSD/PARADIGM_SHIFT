const express = require('express');
const Meeting = require('../models/Meeting');
const User = require('../models/User');
const { auth, requireCompanyContext, requireFeature } = require('../middleware/auth');
const { isValidObjectId, isPlainObject, isNonEmptyString, validateDate, pickAllowedFields } = require('../utils/validation');
const { sanitizeErrorResponse } = require('../utils/securityPolicy');

const router = express.Router();

// GET /api/meetings — organization-scoped; participants or organizer/admin/hr
router.get('/', auth, requireCompanyContext, requireFeature('enableMeetings'), async (req, res) => {
  try {
    const filter = { companyName: req.companyName };
    if (req.user.role === 'employee') {
      filter.$or = [
        { organizer: req.user._id },
        { participants: req.user._id },
        { participants: { $size: 0 } },
      ];
    }

    const meetings = await Meeting.find(filter)
      .populate('organizer', 'name email avatar')
      .populate('participants', 'name email avatar')
      .sort({ date: 1, time: 1 });
    return res.json({ meetings });
  } catch (err) {
    const safe = sanitizeErrorResponse(err);
    return res.status(safe.status).json(safe.body);
  }
});

// POST /api/meetings
router.post('/', auth, requireCompanyContext, requireFeature('enableMeetings'), async (req, res) => {
  try {
    if (!isPlainObject(req.body) || !isNonEmptyString(req.body.title, 200) || !isNonEmptyString(req.body.time, 32)) {
      return res.status(400).json({ error: 'Valid meeting title, date, and time are required.' });
    }
    const date = validateDate(req.body.date);
    if (!date) return res.status(400).json({ error: 'Valid meeting date is required.' });

    const allowed = pickAllowedFields(req.body, ['title', 'description', 'time', 'duration', 'link', 'participants', 'status']);
    if (Array.isArray(allowed.participants) && allowed.participants.length > 0) {
      const validIds = allowed.participants.filter(isValidObjectId);
      if (validIds.length !== allowed.participants.length) {
        return res.status(400).json({ error: 'Invalid participant identifier.' });
      }
      const orgUsers = await User.countDocuments({ _id: { $in: validIds }, companyName: req.companyName });
      if (orgUsers !== validIds.length) {
        return res.status(403).json({ error: 'All meeting participants must belong to your organization.' });
      }
    }

    const meeting = await Meeting.create({
      ...allowed,
      date,
      organizer: req.user._id,
      companyName: req.companyName,
    });
    if (req.app.get('io')) {
      req.app.get('io').to(req.companyName).emit('DATA_UPDATED', { type: 'MEETING' });
    }
    return res.status(201).json({ meeting });
  } catch (err) {
    const safe = sanitizeErrorResponse(err);
    return res.status(safe.status).json(safe.body);
  }
});

// PUT /api/meetings/:id — organizer or admin/hr within same organization
router.put('/:id', auth, requireCompanyContext, requireFeature('enableMeetings'), async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id) || !isPlainObject(req.body)) {
      return res.status(400).json({ error: 'Invalid request.' });
    }
    const existing = await Meeting.findOne({ _id: req.params.id, companyName: req.companyName });
    if (!existing) return res.status(404).json({ error: 'Meeting not found.' });

    const isPrivileged = req.user.role === 'admin' || req.user.role === 'hr';
    const isOrganizer = existing.organizer && existing.organizer.toString() === req.user._id.toString();
    if (!isPrivileged && !isOrganizer) {
      return res.status(403).json({ error: 'Only the organizer or an administrator can modify this meeting.' });
    }

    const updates = pickAllowedFields(req.body, ['title', 'description', 'date', 'time', 'duration', 'link', 'status']);
    const meeting = await Meeting.findOneAndUpdate(
      { _id: req.params.id, companyName: req.companyName },
      updates,
      { new: true, runValidators: true }
    );
    if (req.app.get('io')) {
      req.app.get('io').to(req.companyName).emit('DATA_UPDATED', { type: 'MEETING' });
    }
    return res.json({ meeting });
  } catch (err) {
    const safe = sanitizeErrorResponse(err);
    return res.status(safe.status).json(safe.body);
  }
});

// DELETE /api/meetings/:id — organizer or admin/hr within same organization
router.delete('/:id', auth, requireCompanyContext, requireFeature('enableMeetings'), async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: 'Invalid meeting identifier.' });
    }
    const existing = await Meeting.findOne({ _id: req.params.id, companyName: req.companyName });
    if (!existing) return res.status(404).json({ error: 'Meeting not found.' });

    const isPrivileged = req.user.role === 'admin' || req.user.role === 'hr';
    const isOrganizer = existing.organizer && existing.organizer.toString() === req.user._id.toString();
    if (!isPrivileged && !isOrganizer) {
      return res.status(403).json({ error: 'Only the organizer or an administrator can cancel this meeting.' });
    }

    await Meeting.findOneAndDelete({ _id: req.params.id, companyName: req.companyName });
    if (req.app.get('io')) {
      req.app.get('io').to(req.companyName).emit('DATA_UPDATED', { type: 'MEETING' });
    }
    return res.json({ message: 'Meeting deleted.' });
  } catch (err) {
    const safe = sanitizeErrorResponse(err);
    return res.status(safe.status).json(safe.body);
  }
});

module.exports = router;
