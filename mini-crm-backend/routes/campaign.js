const express = require('express');
const Campaign = require('../models/campaign');
const Segment = require('../models/segment');
const Customer = require('../models/customer');
const CommunicationLog = require('../models/communicationLog');
const { buildQuery } = require('../lib/segmentQuery');
const { validObjectId } = require('../middleware/auth');

const router = express.Router();
const DELIVERY_SUCCESS_RATE = 0.9; // delivery is simulated

const personalise = (message, customer) =>
  message.replace(/\{\s*name\s*\}/gi, customer.name?.split(' ')[0] || 'there');

router.post('/', async (req, res) => {
  const { name, segmentId, message } = req.body || {};
  if (!name?.trim() || !segmentId || !message?.trim()) {
    return res.status(400).json({ error: 'Name, segment and message are required.' });
  }
  if (!/^[a-f\d]{24}$/i.test(segmentId)) return res.status(404).json({ error: 'Segment not found.' });

  const segment = await Segment.findById(segmentId).lean();
  if (!segment) return res.status(404).json({ error: 'Segment not found.' });

  const customers = await Customer.find(buildQuery(segment.rules)).select('name').lean();
  if (!customers.length) return res.status(400).json({ error: 'This segment has no customers right now.' });

  const campaign = await Campaign.create({
    name: name.trim(),
    segmentId,
    message: message.trim(),
    createdBy: req.auth.userId,
    stats: { audienceSize: customers.length },
  });

  const logs = customers.map((c) => ({
    campaignId: campaign._id,
    customerId: c._id,
    status: Math.random() < DELIVERY_SUCCESS_RATE ? 'SENT' : 'FAILED',
    message: personalise(campaign.message, c),
  }));
  await CommunicationLog.insertMany(logs);

  const sent = logs.filter((l) => l.status === 'SENT').length;
  campaign.stats.sent = sent;
  campaign.stats.failed = logs.length - sent;
  await campaign.save();

  res.status(201).json({ campaignId: campaign._id, sent, failed: logs.length - sent, audienceSize: logs.length });
});

router.get('/', async (req, res) => {
  const campaigns = await Campaign.find().sort({ createdAt: -1 }).populate('segmentId', 'name').lean();
  res.json(campaigns);
});

router.get('/count', async (req, res) => {
  res.json({ count: await Campaign.countDocuments() });
});

router.get('/:id', validObjectId(), async (req, res) => {
  const campaign = await Campaign.findById(req.params.id).populate('segmentId', 'name').lean();
  if (!campaign) return res.status(404).json({ error: 'Campaign not found.' });
  res.json(campaign);
});

router.get('/:id/logs', validObjectId(), async (req, res) => {
  const logs = await CommunicationLog.find({ campaignId: req.params.id })
    .sort({ sentAt: -1 })
    .populate('customerId', 'name email')
    .lean();
  res.json(logs);
});

module.exports = router;
