// Segment rule metadata shared by the rule builder and summaries.
export const FIELDS = {
  totalSpend: { label: 'Total spend', unit: '₹', placeholder: '5000', describe: (op, v) => `spent ${opText[op]} ₹${Number(v).toLocaleString('en-IN')}` },
  visits: { label: 'Visits', unit: 'visits', placeholder: '3', describe: (op, v) => `visited ${opText[op]} ${v} time${Number(v) === 1 ? '' : 's'}` },
  lastActive: { label: 'Days since last active', unit: 'days', placeholder: '90', describe: (op, v) => `were last active ${opText[op]} ${v} day${Number(v) === 1 ? '' : 's'} ago` },
};

const opText = { '>': 'more than', '<': 'less than', '>=': 'at least', '<=': 'at most', '=': 'exactly', '!=': 'not' };
export const OPERATORS = [
  { value: '>', label: 'is more than' },
  { value: '>=', label: 'is at least' },
  { value: '<', label: 'is less than' },
  { value: '<=', label: 'is at most' },
  { value: '=', label: 'is exactly' },
  { value: '!=', label: 'is not' },
];

export const isCompleteRule = (r) => r.field in FIELDS && opText[r.operator] && r.value !== '' && Number(r.value) >= 0;

/** Plain-English summary of the rules, e.g. "Customers who spent more than ₹5,000 and visited…" */
export function describeRules(rules) {
  const parts = rules.filter(isCompleteRule).map((r) => FIELDS[r.field].describe(r.operator, r.value));
  if (!parts.length) return 'All customers';
  return `Customers who ${parts.join(' and ')}`;
}

