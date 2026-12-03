const express = require('express');
const Message = require('../models/Message');
const WorkspaceNote = require('../models/WorkspaceNote');
const { auth, requireCompanyContext } = require('../middleware/auth');
const { isValidObjectId, isPlainObject, isNonEmptyString, validateEnum, pickAllowedFields } = require('../utils/validation');
const { sanitizeErrorResponse } = require('../utils/securityPolicy');

const router = express.Router();
const NOTE_STATUSES = ['Todo', 'In Progress', 'Done'];

// GET /api/workspace/notes
router.get('/notes', auth, async (req, res) => {
  try {
    const notes = await WorkspaceNote.find({ userId: req.user._id }).sort({ createdAt: -1 });
    return res.json({ notes });
  } catch (err) {
    const safe = sanitizeErrorResponse(err);
    return res.status(safe.status).json(safe.body);
  }
});

// POST /api/workspace/notes
router.post('/notes', auth, async (req, res) => {
  try {
    if (!isPlainObject(req.body) || !isNonEmptyString(req.body.content, 2000)) {
      return res.status(400).json({ error: 'Valid note content is required.' });
    }
    const status = validateEnum(req.body.status, NOTE_STATUSES) || 'Todo';
    const color = isNonEmptyString(req.body.color, 32) ? req.body.color.trim() : '#3b82f6';

    const note = await WorkspaceNote.create({
      userId: req.user._id,
      content: req.body.content.trim(),
      status,
      color,
    });
    return res.status(201).json({ note });
  } catch (err) {
    const safe = sanitizeErrorResponse(err);
    return res.status(safe.status).json(safe.body);
  }
});

// PUT /api/workspace/notes/:id — allowlisted updates only (never userId)
router.put('/notes/:id', auth, async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id) || !isPlainObject(req.body)) {
      return res.status(400).json({ error: 'Invalid request.' });
    }
    const updates = pickAllowedFields(req.body, ['content', 'status', 'color', 'isPinned']);
    const note = await WorkspaceNote.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      updates,
      { new: true, runValidators: true }
    );
    if (!note) return res.status(404).json({ error: 'Note not found.' });
    return res.json({ note });
  } catch (err) {
    const safe = sanitizeErrorResponse(err);
    return res.status(safe.status).json(safe.body);
  }
});

// DELETE /api/workspace/notes/:id
router.delete('/notes/:id', auth, async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: 'Invalid note identifier.' });
    }
    const note = await WorkspaceNote.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    if (!note) return res.status(404).json({ error: 'Note not found.' });
    return res.json({ message: 'Note deleted' });
  } catch (err) {
    const safe = sanitizeErrorResponse(err);
    return res.status(safe.status).json(safe.body);
  }
});

// GET /api/workspace/messages — latest 100 messages for verified company
router.get('/messages', auth, requireCompanyContext, async (req, res) => {
  try {
    const latest = await Message.find({ companyName: req.companyName })
      .sort({ createdAt: -1 })
      .limit(100);
    return res.json({ messages: latest.reverse() });
  } catch (err) {
    const safe = sanitizeErrorResponse(err);
    return res.status(safe.status).json(safe.body);
  }
});

// POST /api/workspace/messages — authenticated REST fallback for chat
router.post('/messages', auth, requireCompanyContext, async (req, res) => {
  try {
    if (!isPlainObject(req.body) || !isNonEmptyString(req.body.content, 2000)) {
      return res.status(400).json({ error: 'Valid message content (1-2000 chars) is required.' });
    }
    const message = await Message.create({
      senderId: req.user._id,
      senderName: req.user.name,
      senderAvatar: req.user.avatar || '',
      companyName: req.companyName,
      content: req.body.content.trim(),
    });
    if (req.app.get('io')) {
      req.app.get('io').to(req.companyName).emit('newMessage', message);
    }
    return res.status(201).json({ message });
  } catch (err) {
    const safe = sanitizeErrorResponse(err);
    return res.status(safe.status).json(safe.body);
  }
});

module.exports = router;
