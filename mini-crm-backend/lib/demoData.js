// Realistic sample data for demos: customers with different buying patterns,
// six months of orders, segments, and campaigns with delivery logs.
// All demo customers use the @demo.crmora.dev domain, and demo segments and
// campaigns belong to the demo user, so they can be removed without touching real data.

const Customer = require('../models/customer');
const Order = require('../models/order');
const Segment = require('../models/segment');
const Campaign = require('../models/campaign');
const CommunicationLog = require('../models/communicationLog');
const User = require('../models/user');

const DEMO_DOMAIN = 'demo.crmora.dev';
const DEMO_USER = { googleId: 'demo:crmora', name: 'Demo Explorer', email: `explorer@${DEMO_DOMAIN}` };
const DAY_MS = 24 * 60 * 60 * 1000;

const FIRST = ['Aarav', 'Ananya', 'Vihaan', 'Diya', 'Arjun', 'Ishita', 'Kabir', 'Meera', 'Rohan', 'Saanvi', 'Aditya', 'Kavya',
  'Reyansh', 'Myra', 'Karan', 'Riya', 'Siddharth', 'Tara', 'Dev', 'Nisha', 'Yash', 'Pooja', 'Aryan', 'Sneha', 'Rahul',
  'Priya', 'Nikhil', 'Aditi', 'Varun', 'Zoya', 'Manav', 'Simran', 'Harsh', 'Neha', 'Kunal', 'Anika'];
const LAST = ['Sharma', 'Verma', 'Gupta', 'Iyer', 'Reddy', 'Nair', 'Mehta', 'Kapoor', 'Singh', 'Joshi', 'Malhotra', 'Bose',
  'Chopra', 'Desai', 'Kulkarni', 'Pillai', 'Saxena', 'Bhatt', 'Agarwal', 'Menon'];
const CATALOG = [
  ['Wireless earbuds', 2499], ['Running shoes', 3999], ['Cotton kurta', 1299], ['Smartwatch', 6999], ['Backpack', 1899],
  ['Yoga mat', 899], ['Coffee beans 1kg', 1150], ['Desk lamp', 1499], ['Bluetooth speaker', 3299], ['Denim jacket', 2799],
  ['Skincare kit', 1999], ['Mechanical keyboard', 5499], ['Water bottle', 599], ['Sunglasses', 1799], ['Novel set', 999],
];

// Each profile describes how a kind of customer buys: when they joined, how often they order, and when they stopped.
const PROFILES = [
  { kind: 'champion', count: 9, joinedDaysAgo: [120, 200], gapDays: [5, 14], stopDaysAgo: [0, 10], basket: [2, 4] },
  { kind: 'loyal', count: 14, joinedDaysAgo: [90, 190], gapDays: [10, 22], stopDaysAgo: [5, 45], basket: [1, 2] },
  { kind: 'regular', count: 16, joinedDaysAgo: [40, 180], gapDays: [20, 45], stopDaysAgo: [5, 55], basket: [1, 2] },
  { kind: 'new', count: 11, joinedDaysAgo: [2, 28], gapDays: [6, 15], stopDaysAgo: [0, 6], basket: [1, 2] },
  { kind: 'atRisk', count: 12, joinedDaysAgo: [120, 200], gapDays: [12, 30], stopDaysAgo: [65, 115], basket: [1, 3] },
  { kind: 'lost', count: 10, joinedDaysAgo: [170, 210], gapDays: [15, 30], stopDaysAgo: [125, 165], basket: [1, 2] },
];

const SEGMENTS = [
  { name: 'High-value customers', description: 'Spent more than ₹25,000 in total', rules: [{ field: 'totalSpend', operator: '>', value: 25000 }] },
  { name: 'Win-back: quiet for 60+ days', description: 'No activity for over two months', rules: [{ field: 'lastActive', operator: '>', value: 60 }] },
  { name: 'Loyal regulars', description: 'Six or more visits and active in the last 45 days', rules: [{ field: 'visits', operator: '>=', value: 6 }, { field: 'lastActive', operator: '<', value: 45 }] },
  { name: 'One-time buyers', description: 'Visited once or twice', rules: [{ field: 'visits', operator: '<=', value: 2 }] },
];

const CAMPAIGNS = [
  { name: 'Diwali VIP early access', segment: 0, daysAgo: 38, message: 'Hi {name}, as one of our favourite customers you get 48-hour early access to the Diwali sale. Enjoy 20% off with code VIPDIWALI.' },
  { name: 'We miss you: 15% off', segment: 1, daysAgo: 21, message: "Hi {name}, it's been a while! Here's 15% off your next order with code COMEBACK15, valid for 7 days." },
  { name: 'Thank-you points for regulars', segment: 2, daysAgo: 9, message: 'Hi {name}, thanks for shopping with us so often. We just added 500 bonus points to your account.' },
  { name: 'Second-order nudge', segment: 3, daysAgo: 3, message: 'Hi {name}, loved your first order? Get free shipping on your next one this week.' },
];

/** Small seeded PRNG (mulberry32) so the demo data is the same on every run. */
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildDemoData(now = Date.now(), seed = 42) {
  const rand = rng(seed);
  const between = ([lo, hi]) => lo + rand() * (hi - lo);
  const pick = (arr) => arr[Math.floor(rand() * arr.length)];
  const used = new Set();
  const customers = [];
  const orders = [];

  for (const profile of PROFILES) {
    for (let i = 0; i < profile.count; i += 1) {
      let name;
      do name = `${pick(FIRST)} ${pick(LAST)}`; while (used.has(name));
      used.add(name);
      const email = `${name.toLowerCase().replace(/\s+/g, '.')}@${DEMO_DOMAIN}`;
      const joined = now - between(profile.joinedDaysAgo) * DAY_MS;
      const stop = now - between(profile.stopDaysAgo) * DAY_MS;

      // First order on the day they joined, then one every gapDays until they stop.
      let t = joined;
      const end = Math.min(Math.max(stop, joined), now);
      const mine = [];
      while (t <= end) {
        const items = [];
        const n = Math.round(between(profile.basket));
        for (let k = 0; k < n; k += 1) items.push(pick(CATALOG));
        const amount = items.reduce((s, [, price]) => s + price, 0);
        mine.push({ customerEmail: email, amount, date: new Date(t), items: items.map(([item]) => item) });
        t += between(profile.gapDays) * DAY_MS;
      }
      orders.push(...mine);
      customers.push({
        name,
        email,
        totalSpend: mine.reduce((s, o) => s + o.amount, 0),
        visits: mine.length,
        lastActive: mine[mine.length - 1].date,
        createdAt: new Date(joined),
        updatedAt: mine[mine.length - 1].date,
      });
    }
  }
  return { customers, orders };
}

async function removeDemoData() {
  const user = await User.findOne({ googleId: DEMO_USER.googleId }).lean();
  const domain = new RegExp(`@${DEMO_DOMAIN.replace(/\./g, '\\.')}$`);
  await Promise.all([Customer.deleteMany({ email: domain }), Order.deleteMany({ customerEmail: domain })]);
  if (user) {
    const campaigns = await Campaign.find({ createdBy: user._id }).select('_id').lean();
    await CommunicationLog.deleteMany({ campaignId: { $in: campaigns.map((c) => c._id) } });
    await Promise.all([Campaign.deleteMany({ createdBy: user._id }), Segment.deleteMany({ createdBy: user._id })]);
  }
}

/** Insert the demo dataset. Returns counts. Pass reset to remove earlier demo data first. */
async function seedDemoData({ reset = false, now = Date.now() } = {}) {
  if (reset) await removeDemoData();
  const user = await User.findOneAndUpdate({ googleId: DEMO_USER.googleId }, DEMO_USER, {
    upsert: true, returnDocument: 'after', setDefaultsOnInsert: true,
  });
  const { customers, orders } = buildDemoData(now);

  // Insert through the driver so the generated createdAt dates are kept instead of "now".
  await Customer.collection.insertMany(customers.map((c) => ({ ...c, __v: 0 })));
  await Order.collection.insertMany(orders.map((o) => ({ ...o, createdAt: o.date, updatedAt: o.date, __v: 0 })));
  const demoEmails = customers.map((c) => c.email);

  const segments = await Segment.insertMany(SEGMENTS.map((s) => ({ ...s, createdBy: user._id })));

  const { buildQuery } = require('./segmentQuery');
  const rand = rng(7);
  let campaignCount = 0;
  for (const c of CAMPAIGNS) {
    const segment = segments[c.segment];
    const audience = await Customer.find({ $and: [buildQuery(segment.rules), { email: { $in: demoEmails } }] })
      .select('name').lean();
    if (!audience.length) continue;
    const createdAt = new Date(now - c.daysAgo * DAY_MS);
    const logs = audience.map((cust) => ({
      customerId: cust._id,
      status: rand() < 0.92 ? 'SENT' : 'FAILED',
      message: c.message.replace(/\{\s*name\s*\}/gi, cust.name.split(' ')[0]),
      sentAt: new Date(createdAt.getTime() + rand() * 60 * 60 * 1000),
    }));
    const sent = logs.filter((l) => l.status === 'SENT').length;
    const campaign = await Campaign.create({
      name: c.name, segmentId: segment._id, message: c.message, createdBy: user._id, createdAt,
      stats: { sent, failed: logs.length - sent, audienceSize: logs.length },
    });
    await CommunicationLog.insertMany(logs.map((l) => ({ ...l, campaignId: campaign._id })));
    campaignCount += 1;
  }

  return { customers: customers.length, orders: orders.length, segments: segments.length, campaigns: campaignCount, user };
}

module.exports = { DEMO_DOMAIN, DEMO_USER, buildDemoData, seedDemoData, removeDemoData };
