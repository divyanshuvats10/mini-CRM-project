// Turns segment rules ({ field, operator, value }) into a MongoDB query.
// Only known fields and operators are accepted, so rules from the client or
// from the AI model can never query arbitrary fields or inject operators.

const FIELDS = ['totalSpend', 'visits', 'lastActive'];
const OPERATORS = ['>', '<', '>=', '<=', '=', '!='];
const DAY_MS = 24 * 60 * 60 * 1000;

class RuleError extends Error {
  constructor(message) {
    super(message);
    this.status = 400;
  }
}

/** Validate and normalise rules. Throws RuleError on bad input. */
function normalizeRules(rules) {
  if (!Array.isArray(rules)) throw new RuleError('Rules must be an array.');
  if (rules.length > 20) throw new RuleError('A segment can have at most 20 rules.');
  return rules.map((rule, i) => {
    const field = String(rule?.field ?? '');
    const operator = String(rule?.operator ?? '').replace('==', '=');
    const value = Number(rule?.value);
    if (!FIELDS.includes(field)) throw new RuleError(`Rule ${i + 1}: unknown field "${field}".`);
    if (!OPERATORS.includes(operator)) throw new RuleError(`Rule ${i + 1}: unknown operator "${operator}".`);
    if (!Number.isFinite(value) || value < 0) throw new RuleError(`Rule ${i + 1}: value must be a non-negative number.`);
    return { field, operator, value };
  });
}

/**
 * For lastActive the value is "days since last activity", so
 * "lastActive > 90" means inactive for more than 90 days, i.e. the
 * lastActive date is *before* now - 90 days. The comparison flips.
 */
function conditionFor({ field, operator, value }) {
  if (field === 'lastActive') {
    const cutoff = new Date(Date.now() - value * DAY_MS);
    const flipped = { '>': '$lt', '<': '$gt', '>=': '$lte', '<=': '$gte' };
    if (operator === '=') {
      // Same calendar day window
      return { lastActive: { $gt: new Date(cutoff.getTime() - DAY_MS), $lte: cutoff } };
    }
    if (operator === '!=') {
      return { $or: [{ lastActive: { $lte: new Date(cutoff.getTime() - DAY_MS) } }, { lastActive: { $gt: cutoff } }] };
    }
    return { lastActive: { [flipped[operator]]: cutoff } };
  }
  const ops = { '>': '$gt', '<': '$lt', '>=': '$gte', '<=': '$lte', '=': '$eq', '!=': '$ne' };
  return { [field]: { [ops[operator]]: value } };
}

function buildQuery(rules) {
  const clean = normalizeRules(rules);
  return clean.length ? { $and: clean.map(conditionFor) } : {};
}

module.exports = { FIELDS, OPERATORS, normalizeRules, buildQuery, RuleError };
