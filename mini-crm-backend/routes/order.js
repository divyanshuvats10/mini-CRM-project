const express = require('express');
const Order = require('../models/order');
const Customer = require('../models/customer');
const { redisClient, STREAMS } = require('../redisClient');
const { processOrder } = require('../services/unifiedConsumer');
const { validObjectId } = require('../middleware/auth');

const router = express.Router();

// Queue a new order; the consumer saves it and updates the customer's totals.
router.post('/', async (req, res) => {
  const { customerEmail, amount, date, items } = req.body || {};
  const email = String(customerEmail || '').trim().toLowerCase();
  const value = Number(amount);
  if (!email || !(value > 0)) return res.status(400).json({ error: 'Customer email and an amount above zero are required.' });
  if (date && Number.isNaN(new Date(date).getTime())) return res.status(400).json({ error: 'Order date is invalid.' });
  if (!(await Customer.exists({ email }))) {
    return res.status(404).json({ error: 'No customer with that email. Add the customer first.' });
  }

  const cleanItems = (Array.isArray(items) ? items : [])
    .map((i) => String(i).trim())
    .filter(Boolean)
    .slice(0, 100);

  const fields = {
    customerEmail: email,
    amount: String(value),
    date: (date ? new Date(date) : new Date()).toISOString(),
    items: JSON.stringify(cleanItems),
  };
  // Through the Redis stream when it's up; saved directly when it isn't.
  if (redisClient.isReady) {
    await redisClient.xAdd(STREAMS.order, '*', fields);
    return res.status(202).json({ message: 'Order queued for processing.' });
  }
  await processOrder(fields);
  return res.status(201).json({ message: 'Order saved.' });
});

router.get('/', async (req, res) => {
  res.json(await Order.find().sort({ date: -1, _id: -1 }).lean());
});

router.get('/count', async (req, res) => {
  res.json({ count: await Order.countDocuments() });
});

// Empty list (not 404) when a customer has no orders yet.
router.get('/by-email/:email', async (req, res) => {
  res.json(await Order.find({ customerEmail: req.params.email.toLowerCase() }).sort({ date: -1 }).lean());
});

router.get('/:id', validObjectId(), async (req, res) => {
  const order = await Order.findById(req.params.id).lean();
  if (!order) return res.status(404).json({ error: 'Order not found.' });
  res.json(order);
});

module.exports = router;
