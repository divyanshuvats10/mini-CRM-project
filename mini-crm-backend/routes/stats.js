const express = require('express');
const Customer = require('../models/customer');
const Order = require('../models/order');
const Segment = require('../models/segment');
const Campaign = require('../models/campaign');
const { TIERS, tierExpression } = require('../lib/tiers');

const router = express.Router();
const DAY_MS = 24 * 60 * 60 * 1000;
const PERIOD_DAYS = 30;

/** Revenue and order count for orders dated in [from, to). */
async function orderTotals(from, to) {
  const [r] = await Order.aggregate([
    { $match: { date: { $gte: from, $lt: to } } },
    { $group: { _id: null, revenue: { $sum: '$amount' }, orders: { $sum: 1 }, buyers: { $addToSet: '$customerEmail' } } },
  ]);
  return { revenue: r?.revenue || 0, orders: r?.orders || 0, buyers: r?.buyers.length || 0 };
}

// Everything the dashboard needs in one request.
router.get('/', async (req, res) => {
  const now = new Date();
  const since = new Date(now.getTime() - PERIOD_DAYS * DAY_MS);
  const prevSince = new Date(now.getTime() - 2 * PERIOD_DAYS * DAY_MS);

  const [
    customers, orders, segments, campaigns, revenueAgg, campaignAgg, recentCampaigns, topCustomers, revenueByDay,
    current, previous, newCustomers, prevNewCustomers, tierAgg, recentOrders, topItems,
  ] = await Promise.all([
    Customer.countDocuments(),
    Order.countDocuments(),
    Segment.countDocuments(),
    Campaign.countDocuments(),
    Order.aggregate([{ $group: { _id: null, total: { $sum: '$amount' } } }]),
    Campaign.aggregate([{ $group: { _id: null, sent: { $sum: '$stats.sent' }, failed: { $sum: '$stats.failed' } } }]),
    Campaign.find().sort({ createdAt: -1 }).limit(5).populate('segmentId', 'name').lean(),
    Customer.find().sort({ totalSpend: -1 }).limit(5).select('name email totalSpend visits lastActive').lean(),
    Order.aggregate([
      { $match: { date: { $gte: since } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$date' } }, total: { $sum: '$amount' }, count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]),
    orderTotals(since, now),
    orderTotals(prevSince, since),
    Customer.countDocuments({ createdAt: { $gte: since } }),
    Customer.countDocuments({ createdAt: { $gte: prevSince, $lt: since } }),
    Customer.aggregate([{ $group: { _id: tierExpression(now), count: { $sum: 1 }, spend: { $sum: '$totalSpend' } } }]),
    Order.aggregate([
      { $sort: { date: -1, _id: -1 } },
      { $limit: 6 },
      { $lookup: { from: 'customers', localField: 'customerEmail', foreignField: 'email', as: 'customer', pipeline: [{ $project: { name: 1 } }] } },
      { $project: { amount: 1, date: 1, items: 1, customerEmail: 1, customer: { $first: '$customer' } } },
    ]),
    Order.aggregate([
      { $match: { date: { $gte: since } } },
      { $unwind: '$items' },
      { $group: { _id: '$items', count: { $sum: 1 } } },
      { $sort: { count: -1, _id: 1 } },
      { $limit: 5 },
    ]),
  ]);

  const tierCounts = Object.fromEntries(tierAgg.map((t) => [t._id, { count: t.count, spend: t.spend }]));
  const aov = (t) => (t.orders ? t.revenue / t.orders : 0);

  res.json({
    counts: { customers, orders, segments, campaigns },
    revenue: revenueAgg[0]?.total || 0,
    messages: { sent: campaignAgg[0]?.sent || 0, failed: campaignAgg[0]?.failed || 0 },
    period: {
      days: PERIOD_DAYS,
      revenue: { current: current.revenue, previous: previous.revenue },
      orders: { current: current.orders, previous: previous.orders },
      buyers: { current: current.buyers, previous: previous.buyers },
      newCustomers: { current: newCustomers, previous: prevNewCustomers },
      averageOrder: { current: aov(current), previous: aov(previous) },
    },
    tiers: Object.entries(TIERS).map(([key, t]) => ({
      key, label: t.label, description: t.description,
      count: tierCounts[key]?.count || 0, spend: tierCounts[key]?.spend || 0,
    })),
    recentCampaigns,
    topCustomers,
    recentOrders: recentOrders.map((o) => ({ ...o, customerName: o.customer?.name || null, customer: undefined })),
    topItems: topItems.map((i) => ({ name: i._id, count: i.count })),
    revenueByDay: revenueByDay.map((d) => ({ date: d._id, total: d.total, count: d.count })),
  });
});

module.exports = router;
