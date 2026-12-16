const express = require('express');
const Customer = require('../models/customer');
const Order = require('../models/order');
const CommunicationLog = require('../models/communicationLog');
const { redisClient, STREAMS } = require('../redisClient');
const { processCustomer } = require('../services/unifiedConsumer');
const { withTier } = require('../lib/tiers');
const { validObjectId } = require('../middleware/auth');

const router = express.Router();
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Queue a new customer on the Redis stream; the consumer saves it.
router.post('/', async (req, res) => {
  const { name, email, totalSpend, lastActive, visits } = req.body || {};
  if (!name?.trim() || !email?.trim()) return res.status(400).json({ error: 'Name and email are required.' });
  if (!EMAIL_RE.test(email.trim())) return res.status(400).json({ error: 'Please enter a valid email address.' });
  const spend = Number(totalSpend || 0);
  const visitCount = Number(visits || 0);
  if (!(spend >= 0) || !(visitCount >= 0)) return res.status(400).json({ error: 'Spend and visits must be zero or more.' });
  if (lastActive && Number.isNaN(new Date(lastActive).getTime())) return res.status(400).json({ error: 'Last active date is invalid.' });

  const normalizedEmail = email.trim().toLowerCase();
  if (await Customer.exists({ email: normalizedEmail })) {
    return res.status(409).json({ error: 'A customer with this email already exists.' });
  }

  const fields = {
    name: name.trim(),
    email: normalizedEmail,
    totalSpend: String(spend),
    lastActive: lastActive ? new Date(lastActive).toISOString() : '',
    visits: String(Math.floor(visitCount)),
  };
  // Normally the write goes through the Redis stream. If Redis is down, save it
  // directly so the CRM keeps working.
  if (redisClient.isReady) {
    await redisClient.xAdd(STREAMS.customer, '*', fields);
    return res.status(202).json({ message: 'Customer queued for processing.' });
  }
  await processCustomer(fields);
  return res.status(201).json({ message: 'Customer saved.' });
});

router.get('/', async (req, res) => {
  const customers = await Customer.find().sort({ createdAt: -1, _id: -1 }).lean();
  const now = Date.now();
  res.json(customers.map((c) => withTier(c, now)));
});

router.get('/count', async (req, res) => {
  res.json({ count: await Customer.countDocuments() });
});

router.get('/by-email/:email', async (req, res) => {
  const customer = await Customer.findOne({ email: req.params.email.toLowerCase() }).lean();
  if (!customer) return res.status(404).json({ error: 'Customer not found.' });
  res.json(customer);
});

router.get('/:id', validObjectId(), async (req, res) => {
  const customer = await Customer.findById(req.params.id).lean();
  if (!customer) return res.status(404).json({ error: 'Customer not found.' });
  res.json(withTier(customer));
});

// Orders and campaign messages for one customer, newest first, for the timeline.
router.get('/:id/activity', validObjectId(), async (req, res) => {
  const customer = await Customer.findById(req.params.id).select('email').lean();
  if (!customer) return res.status(404).json({ error: 'Customer not found.' });
  const [orders, messages] = await Promise.all([
    Order.find({ customerEmail: customer.email }).sort({ date: -1 }).limit(100).lean(),
    CommunicationLog.find({ customerId: customer._id }).sort({ sentAt: -1 }).limit(100).populate('campaignId', 'name').lean(),
  ]);
  const events = [
    ...orders.map((o) => ({ type: 'order', id: o._id, at: o.date, amount: o.amount, items: o.items })),
    ...messages.map((m) => ({
      type: 'message', id: m._id, at: m.sentAt, status: m.status, message: m.message,
      campaign: m.campaignId ? { id: m.campaignId._id, name: m.campaignId.name } : null,
    })),
  ].sort((a, b) => new Date(b.at) - new Date(a.at));
  res.json(events);
});

module.exports = router;
