const asyncHandler = require('../utils/asyncHandler');
const httpError = require('../utils/httpError');
const { answerBusinessQuestion } = require('../services/aiService');
const { answerFromRules } = require('../services/advisorRules');
const { buildBusinessSnapshot, quickFacts } = require('../services/advisorService');

const clampInt = (value, min, max, fallback) => {
  const n = parseInt(value, 10);
  return Number.isFinite(n) ? Math.min(Math.max(n, min), max) : fallback;
};

// Keeps only the last few well-formed messages so follow-up questions work
const cleanHistory = (history) => {
  if (!Array.isArray(history)) return [];
  const cleaned = history
    .filter(
      (m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.text === 'string' && m.text.trim()
    )
    .slice(-6)
    .map((m) => ({ role: m.role, text: m.text.trim().slice(0, 1500) }));
  while (cleaned.length && cleaned[0].role !== 'user') cleaned.shift();
  return cleaned;
};

// POST /api/ai/advisor   body: { question, history, tzOffset, useAi }
const askAdvisor = asyncHandler(async (req, res) => {
  const question = typeof req.body.question === 'string' ? req.body.question.trim() : '';
  if (question.length < 2) throw httpError(400, 'Please type a question.');
  if (question.length > 500) throw httpError(400, 'Please keep your question under 500 characters.');

  const history = cleanHistory(req.body.history);
  const tzOffset = clampInt(req.body.tzOffset, -840, 840, 0);

  // Every number comes from your database, calculated here, not by the AI
  const snapshot = await buildBusinessSnapshot(req.user._id, tzOffset);

  // Common questions are answered instantly from the data, with no AI call.
  // The owner can still choose "Ask the AI instead" (useAi: true).
  if (req.body.useAi !== true) {
    const instant = answerFromRules(question, snapshot);
    if (instant) return res.json({ answer: instant, source: 'instant', canAskAi: true });
  }

  try {
    const answer = await answerBusinessQuestion({ question, history, snapshot });
    res.json({ answer, source: 'ai', canAskAi: false });
  } catch (error) {
    console.error('Advisor error:', error.message);

    // The AI is unavailable: still answer, using facts worked out from the saved data
    const facts = quickFacts(snapshot);
    const answer = ['The AI is busy right now, but here is what your saved data shows:', ...facts.map((f) => `- ${f}`)].join('\n');
    res.json({ answer, source: 'instant', canAskAi: true });
  }
});

module.exports = { askAdvisor };