// Customer health tiers, from recency (days since last activity), spend, visits and age.
// The same rules exist twice: tierOf() for single documents, and tierExpression()
// for MongoDB aggregations. Keep them in step.

const DAY_MS = 24 * 60 * 60 * 1000;

const TIERS = {
  champion: { label: 'Champion', description: 'Active in the last 30 days and spent ₹25,000 or more' },
  loyal: { label: 'Loyal', description: 'Active in the last 60 days with 5 or more visits' },
  new: { label: 'New', description: 'Joined in the last 30 days' },
  active: { label: 'Active', description: 'Active in the last 60 days' },
  atRisk: { label: 'At risk', description: 'No activity for 60–120 days' },
  lost: { label: 'Lost', description: 'No activity for more than 120 days' },
};

const RULES = { championSpend: 25000, championDays: 30, loyalVisits: 5, activeDays: 60, lostDays: 120, newDays: 30 };

function tierOf(customer, now = Date.now()) {
  const last = customer.lastActive ? new Date(customer.lastActive).getTime() : 0;
  const days = (now - last) / DAY_MS;
  const ageDays = customer.createdAt ? (now - new Date(customer.createdAt).getTime()) / DAY_MS : Infinity;
  if (days > RULES.lostDays) return 'lost';
  if (days > RULES.activeDays) return 'atRisk';
  if (days <= RULES.championDays && (customer.totalSpend || 0) >= RULES.championSpend) return 'champion';
  if ((customer.visits || 0) >= RULES.loyalVisits) return 'loyal';
  if (ageDays <= RULES.newDays) return 'new';
  return 'active';
}

/** A $switch expression that yields the tier key for a customer document. */
function tierExpression(now = new Date()) {
  const daysAgo = (n) => new Date(now.getTime() - n * DAY_MS);
  const last = { $ifNull: ['$lastActive', new Date(0)] };
  return {
    $switch: {
      branches: [
        { case: { $lt: [last, daysAgo(RULES.lostDays)] }, then: 'lost' },
        { case: { $lt: [last, daysAgo(RULES.activeDays)] }, then: 'atRisk' },
        {
          case: { $and: [{ $gte: [last, daysAgo(RULES.championDays)] }, { $gte: ['$totalSpend', RULES.championSpend] }] },
          then: 'champion',
        },
        { case: { $gte: ['$visits', RULES.loyalVisits] }, then: 'loyal' },
        { case: { $gte: [{ $ifNull: ['$createdAt', new Date(0)] }, daysAgo(RULES.newDays)] }, then: 'new' },
      ],
      default: 'active',
    },
  };
}

const withTier = (customer, now = Date.now()) => ({ ...customer, tier: tierOf(customer, now) });

module.exports = { TIERS, RULES, tierOf, tierExpression, withTier };
