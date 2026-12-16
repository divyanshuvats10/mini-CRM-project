const { geminiApiKey, geminiModel } = require('./config');

class AIError extends Error {
  constructor(message, status = 502) {
    super(message);
    this.status = status;
  }
}

/**
 * Ask Gemini for JSON that matches `schema`. Returns the parsed value.
 * The key goes in a header (not the URL) so it never ends up in access logs.
 */
async function generateJson(prompt, schema) {
  if (!geminiApiKey) throw new AIError('AI features are not configured (GEMINI_API_KEY is missing).', 503);

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(geminiModel)}:generateContent`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': geminiApiKey },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: {
        responseMimeType: 'application/json',
        responseSchema: schema,
        temperature: 0.4,
      },
    }),
    signal: AbortSignal.timeout(30_000),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => '');
    console.error(`Gemini ${res.status}:`, body.slice(0, 500));
    throw new AIError('The AI service returned an error. Please try again.');
  }

  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('') || '';
  try {
    // Strip a markdown fence just in case the model adds one.
    return JSON.parse(text.replace(/^```(?:json)?\s*|\s*```$/g, ''));
  } catch {
    console.error('Gemini returned non-JSON:', text.slice(0, 500));
    throw new AIError('The AI response could not be understood. Please rephrase and try again.');
  }
}

module.exports = { generateJson, AIError };
