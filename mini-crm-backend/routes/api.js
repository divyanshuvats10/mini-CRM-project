// AI helpers backed by Google Gemini.
const express = require('express');
const { generateJson } = require('../lib/gemini');
const { normalizeRules, FIELDS, OPERATORS } = require('../lib/segmentQuery');

const router = express.Router();

const RULES_SCHEMA = {
  type: 'ARRAY',
  items: {
    type: 'OBJECT',
    properties: {
      field: { type: 'STRING', enum: FIELDS },
      operator: { type: 'STRING', enum: OPERATORS },
      value: { type: 'NUMBER' },
    },
    required: ['field', 'operator', 'value'],
  },
};

router.post('/generate-rules', async (req, res) => {
  const prompt = String(req.body?.prompt || '').trim();
  if (!prompt) return res.status(400).json({ error: 'Describe the audience you want.' });
  if (prompt.length > 500) return res.status(400).json({ error: 'Please keep the description under 500 characters.' });

  const raw = await generateJson(
    `You convert a plain-English description of a customer audience into CRM segment rules.
Available fields:
- totalSpend: total amount the customer has spent (number, in rupees; "5K" = 5000, "1 lakh" = 100000)
- visits: number of visits (number)
- lastActive: number of DAYS since the customer was last active. "inactive for 6 months" => lastActive > 180; "active in the last 30 days" => lastActive < 30
Operators: ${OPERATORS.join(' ')}
Return only the rules needed. If the description has nothing usable, return [].

Description: """${prompt}"""`,
    RULES_SCHEMA
  );

  let rules;
  try {
    rules = normalizeRules(Array.isArray(raw) ? raw : []);
  } catch {
    return res.status(502).json({ error: 'The AI suggested rules we could not use. Try rephrasing.' });
  }
  if (!rules.length) return res.status(422).json({ error: "Couldn't find any spend, visit or activity conditions in that description." });
  res.json({ rules });
});

router.post('/generate-messages', async (req, res) => {
  const objective = String(req.body?.objective || '').trim();
  if (!objective) return res.status(400).json({ error: 'Describe the campaign goal.' });
  if (objective.length > 300) return res.status(400).json({ error: 'Please keep the goal under 300 characters.' });

  const raw = await generateJson(
    `Write 3 short, friendly marketing messages (each under 160 characters) for this campaign goal.
Each message must include the placeholder {name} exactly once, where the customer's first name goes.
Vary the tone: one warm, one urgent, one playful. No hashtags.

Campaign goal: """${objective}"""`,
    { type: 'ARRAY', items: { type: 'STRING' } }
  );

  const messages = (Array.isArray(raw) ? raw : [])
    .filter((m) => typeof m === 'string' && m.trim())
    .map((m) => m.trim())
    .slice(0, 5);
  if (!messages.length) return res.status(502).json({ error: 'No suggestions came back. Please try again.' });
  res.json({ messages });
});

module.exports = router;
