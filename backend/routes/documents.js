const express = require('express');
const Doc = require('../models/Document');
const { auth, authorize, requireCompanyContext, requireFeature } = require('../middleware/auth');
const { isValidObjectId, validateEnum } = require('../utils/validation');
const { sanitizeErrorResponse } = require('../utils/securityPolicy');

const router = express.Router();
const DOC_STATUSES = ['pending', 'verified', 'rejected'];
const DOC_CATEGORIES = ['Identity', 'Tax', 'Education', 'Employment', 'Banking', 'Insurance', 'Certification', 'Other'];

// GET /api/documents — read-only metadata view, organization-scoped
router.get('/', auth, requireCompanyContext, requireFeature('enableDocuments'), async (req, res) => {
  try {
    const filter = { companyName: req.companyName };
    if (req.user.role === 'employee') filter.employee = req.user._id;
    if (validateEnum(req.query.status, DOC_STATUSES)) filter.status = req.query.status;
    if (validateEnum(req.query.category, DOC_CATEGORIES)) filter.category = req.query.category;

    const documents = await Doc.find(filter).populate('employee', 'name employeeId department').sort({ createdAt: -1 });
    const counts = {
      verified: documents.filter(d => d.status === 'verified').length,
      pending: documents.filter(d => d.status === 'pending').length,
      rejected: documents.filter(d => d.status === 'rejected').length,
    };
    return res.json({ documents, counts });
  } catch (err) {
    const safe = sanitizeErrorResponse(err);
    return res.status(safe.status).json(safe.body);
  }
});

// POST /api/documents — Disabled in Phase 1 containment (metadata-only stub without real object storage, SEC-019)
router.post('/', auth, requireCompanyContext, requireFeature('enableDocuments'), (req, res) => {
  return res.status(501).json({
    error: 'Document upload is temporarily disabled pending secure object storage integration.',
  });
});

// PUT /api/documents/:id/verify — admin/hr within same organization
router.put('/:id/verify', auth, authorize('admin', 'hr'), requireCompanyContext, requireFeature('enableDocuments'), async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: 'Invalid document identifier.' });
    }
    const existing = await Doc.findOne({ _id: req.params.id, companyName: req.companyName, status: 'pending' });
    if (!existing) return res.status(404).json({ error: 'Pending document not found.' });
    if (existing.employee.toString() === req.user._id.toString()) {
      return res.status(403).json({ error: 'Users cannot verify their own documents.' });
    }

    existing.status = 'verified';
    existing.verifiedBy = req.user._id;
    await existing.save();
    return res.json({ document: existing });
  } catch (err) {
    const safe = sanitizeErrorResponse(err);
    return res.status(safe.status).json(safe.body);
  }
});

// PUT /api/documents/:id/reject — admin/hr within same organization
router.put('/:id/reject', auth, authorize('admin', 'hr'), requireCompanyContext, requireFeature('enableDocuments'), async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: 'Invalid document identifier.' });
    }
    const doc = await Doc.findOneAndUpdate(
      { _id: req.params.id, companyName: req.companyName, status: 'pending' },
      { status: 'rejected', verifiedBy: req.user._id },
      { new: true, runValidators: true }
    );
    if (!doc) return res.status(404).json({ error: 'Pending document not found.' });
    return res.json({ document: doc });
  } catch (err) {
    const safe = sanitizeErrorResponse(err);
    return res.status(safe.status).json(safe.body);
  }
});

// DELETE /api/documents/:id — only non-verified own documents within same org
router.delete('/:id', auth, requireCompanyContext, requireFeature('enableDocuments'), async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: 'Invalid document identifier.' });
    }
    const deleted = await Doc.findOneAndDelete({
      _id: req.params.id,
      employee: req.user._id,
      companyName: req.companyName,
      status: { $ne: 'verified' },
    });
    if (!deleted) return res.status(404).json({ error: 'Document not found or cannot be deleted once verified.' });
    return res.json({ message: 'Document deleted.' });
  } catch (err) {
    const safe = sanitizeErrorResponse(err);
    return res.status(safe.status).json(safe.body);
  }
});

module.exports = router;
