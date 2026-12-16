const express = require('express');
const Segment = require('../models/segment');
const Customer = require('../models/customer');
const { buildQuery, normalizeRules } = require('../lib/segmentQuery');
const { validObjectId } = require('../middleware/auth');

const router = express.Router();

router.post('/', async (req, res) => {
  const { name, description, rules } = req.body || {};
  if (!name?.trim()) return res.status(400).json({ error: 'Segment name is required.' });
  const clean = normalizeRules(rules);
  if (!clean.length) return res.status(400).json({ error: 'Add at least one rule.' });
  const segment = await Segment.create({ name: name.trim(), description, rules: clean, createdBy: req.auth.userId });
  res.status(201).json(segment);
});

// All segments, each with its current audience size.
router.get('/', async (req, res) => {
  const segments = await Segment.find().sort({ createdAt: -1 }).lean();
  const withCounts = await Promise.all(
    segments.map(async (s) => {
      let audienceSize = null;
      try { audienceSize = await Customer.countDocuments(buildQuery(s.rules)); } catch { /* legacy invalid rules */ }
      return { ...s, audienceSize };
    })
  );
  res.json(withCounts);
});

router.get('/count', async (req, res) => {
  res.json({ count: await Segment.countDocuments() });
});

router.post('/preview', async (req, res) => {
  const query = buildQuery(req.body?.rules ?? []);
  res.json({ count: await Customer.countDocuments(query) });
});

router.get('/:id/preview', validObjectId(), async (req, res) => {
  const segment = await Segment.findById(req.params.id).lean();
  if (!segment) return res.status(404).json({ error: 'Segment not found.' });
  res.json({ count: await Customer.countDocuments(buildQuery(segment.rules)) });
});

router.delete('/:id', validObjectId(), async (req, res) => {
  const deleted = await Segment.findByIdAndDelete(req.params.id);
  if (!deleted) return res.status(404).json({ error: 'Segment not found.' });
  res.json({ success: true });
});

module.exports = router;
