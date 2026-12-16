// Display settings for the customer health tiers computed by the API (lib/tiers.js).
export const TIERS = {
  champion: { label: 'Champion', dot: 'bg-violet-500', chip: 'bg-violet-50 text-violet-700 ring-violet-600/20', hex: '#8b5cf6' },
  loyal: { label: 'Loyal', dot: 'bg-indigo-500', chip: 'bg-indigo-50 text-indigo-700 ring-indigo-600/20', hex: '#6366f1' },
  new: { label: 'New', dot: 'bg-sky-500', chip: 'bg-sky-50 text-sky-700 ring-sky-600/20', hex: '#0ea5e9' },
  active: { label: 'Active', dot: 'bg-emerald-500', chip: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20', hex: '#10b981' },
  atRisk: { label: 'At risk', dot: 'bg-amber-500', chip: 'bg-amber-50 text-amber-700 ring-amber-600/25', hex: '#f59e0b' },
  lost: { label: 'Lost', dot: 'bg-rose-500', chip: 'bg-rose-50 text-rose-700 ring-rose-600/20', hex: '#f43f5e' },
};
export const TIER_ORDER = ['champion', 'loyal', 'new', 'active', 'atRisk', 'lost'];
