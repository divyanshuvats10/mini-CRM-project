const express = require('express');
const Customer = require('../models/customer');
const { redisClient, requireRedis, STREAMS } = require('../redisClient');
const { validObjectId } = require('../middleware/auth');

const router = express.Router();
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Queue a new customer on the Redis stream; the consumer saves it.
router.post('/', requireRedis, async (req, res) => {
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

  await redisClient.xAdd(STREAMS.customer, '*', {
    name: name.trim(),
    email: normalizedEmail,
    totalSpend: String(spend),
    lastActive: lastActive ? new Date(lastActive).toISOString() : '',
    visits: String(Math.floor(visitCount)),
  });
  res.status(202).json({ message: 'Customer queued for processing.' });
});

router.get('/', async (req, res) => {
  const customers = await Customer.find().sort({ createdAt: -1, _id: -1 }).lean();
  res.json(customers);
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
  res.json(customer);
});

module.exports = router;
