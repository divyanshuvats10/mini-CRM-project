const express = require('express');
const Customer = require('../models/customer');
const Order = require('../models/order');
const Segment = require('../models/segment');
const Campaign = require('../models/campaign');

const router = express.Router();

// Everything the dashboard needs in one request.
router.get('/', async (req, res) => {
  const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const [customers, orders, segments, campaigns, revenueAgg, campaignAgg, recentCampaigns, topCustomers, revenueByDay] =
    await Promise.all([
      Customer.countDocuments(),
      Order.countDocuments(),
      Segment.countDocuments(),
      Campaign.countDocuments(),
      Order.aggregate([{ $group: { _id: null, total: { $sum: '$amount' } } }]),
      Campaign.aggregate([{ $group: { _id: null, sent: { $sum: '$stats.sent' }, failed: { $sum: '$stats.failed' } } }]),
      Campaign.find().sort({ createdAt: -1 }).limit(5).populate('segmentId', 'name').lean(),
      Customer.find().sort({ totalSpend: -1 }).limit(5).select('name email totalSpend visits').lean(),
      Order.aggregate([
        { $match: { date: { $gte: since } } },
        { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$date' } }, total: { $sum: '$amount' }, count: { $sum: 1 } } },
        { $sort: { _id: 1 } },
      ]),
    ]);

  res.json({
    counts: { customers, orders, segments, campaigns },
    revenue: revenueAgg[0]?.total || 0,
    messages: { sent: campaignAgg[0]?.sent || 0, failed: campaignAgg[0]?.failed || 0 },
    recentCampaigns,
    topCustomers,
    revenueByDay: revenueByDay.map((d) => ({ date: d._id, total: d.total, count: d.count })),
  });
});

module.exports = router;
