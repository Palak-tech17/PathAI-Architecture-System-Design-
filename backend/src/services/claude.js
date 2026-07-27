const Anthropic = require('@anthropic-ai/sdk');
const Bottleneck = require('bottleneck');
const env = require('../config/env');
const { DagSchema, QuizSchema, RemediationSchema } = require('../validation/schemas');

// ─── Typed errors ──────────────────────────────────────────────────────────────
class LLMInvalidJsonError extends Error {
  constructor(message, raw) {
    super(message);
    this.name = 'LLMInvalidJsonError';
    this.statusCode = 502;
    this.raw = raw;
  }
}

class LLMCycleError extends Error {
  constructor(message) {
    super(message);
    this.name = 'LLMCycleError';
    this.statusCode = 422;
  }
}

// ─── Client setup ─────────────────────────────────────────────────────────────
const client = new Anthropic({ apiKey: env.anthropicApiKey });

// ─── Rate limiter (Bottleneck) ────────────────────────────────────────────────
const limiter = new Bottleneck({
  maxConcurrent: env.claude.maxConcurrent,
  minTime: env.claude.minTimeMs,
});

const MODEL = 'claude-3-5-sonnet-20241022';
const MAX_TOKENS = 4096;

// ─── Core LLM call ────────────────────────────────────────────────────────────
async function callClaude(systemPrompt, userMessage) {
  return limiter.schedule(() =>
    client.messages.create({
      model: MODEL,
      max_tokens: MAX_TOKENS,
      system: systemPrompt,
      messages: [{ role: 'user', content: userMessage }],
    })
  );
}

/**
 * Extract raw text from Anthropic response and parse as JSON.
 * Strips markdown fences if Claude sneaks them in.
 */
function extractJson(response) {
  const raw = response.content?.[0]?.text || '';
  const cleaned = raw
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    throw new LLMInvalidJsonError(`LLM returned non-JSON content: ${cleaned.slice(0, 200)}`, cleaned);
  }
}

const DAG_SYSTEM_PROMPT = `You are a structured-data API for an educational platform.
Your ONLY job is to analyze course syllabi and return a concept dependency graph as strict JSON.
Respond ONLY with valid JSON — no markdown fences, no explanations, no preamble.
The JSON must match this exact schema:
{
  "concepts": [
    { "id": "<snake_case_identifier>", "name": "<human readable name>", "description": "<1-2 sentence description>", "difficulty": "beginner|intermediate|advanced" }
  ],
  "dependencies": [
    { "from": "<concept id that is a prerequisite>", "to": "<concept id that depends on it>" }
  ]
}
Rules:
- Concept IDs must be unique snake_case strings (e.g. "binary_search", "linked_lists")
- Only list a dependency if the from-concept is a genuine prerequisite for the to-concept
- The dependency graph MUST be acyclic (no circular dependencies)
- Include all major topics found in the syllabus
- Difficulty must be exactly one of: beginner, intermediate, advanced`;

const QUIZ_SYSTEM_PROMPT = `You are a structured-data API for an educational platform.
Your ONLY job is to generate diagnostic multiple-choice quiz questions and return them as strict JSON.
Respond ONLY with valid JSON — no markdown fences, no explanations, no preamble.
The JSON must match this exact schema:
{
  "questions": [
    {
      "concept_id": "<the concept id being tested>",
      "question": "<clear question text>",
      "options": ["A) option text", "B) option text", "C) option text", "D) option text"],
      "correct_answer": "<exact text of the correct option>",
      "explanation": "<brief explanation of why the answer is correct>",
      "difficulty": "beginner|intermediate|advanced"
    }
  ]
}
Rules:
- Generate 2-3 questions per concept provided
- Each question must have exactly 4 options labeled A) B) C) D)
- The correct_answer must exactly match one of the options strings
- Questions should test genuine understanding, not memorization
- Difficulty must be exactly one of: beginner, intermediate, advanced`;

const REMEDIATION_SYSTEM_PROMPT = `You are a structured-data API for an educational platform.
Your ONLY job is to generate remediation notes for identified knowledge gaps and return them as strict JSON.
Respond ONLY with valid JSON — no markdown fences, no explanations, no preamble.
The JSON must match this exact schema:
{
  "items": [
    {
      "concept_id": "<concept id>",
      "remediation_notes": "<2-4 sentence explanation of the concept, what to study, and suggested resources>"
    }
  ]
}
`;

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * Parse a syllabus into a concept DAG.
 * @param {string} syllabusText - extracted text from syllabus
 * @returns {Promise<{concepts, dependencies}>} validated DAG
 */
async function parseSyllabusToDAG(syllabusText) {
  let lastError;
  for (let attempt = 1; attempt <= 3; attempt++) {
    let response;
    try {
      response = await callClaude(
        DAG_SYSTEM_PROMPT,
        `Parse this course syllabus and return the concept dependency graph as JSON:\n\n${syllabusText}`
      );
    } catch (err) {
      throw new Error(`Anthropic API error: ${err.message}`);
    }

    let parsed;
    try {
      parsed = extractJson(response);
    } catch (err) {
      lastError = err;
      if (attempt < 3) continue;
      throw err;
    }

    const validation = DagSchema.safeParse(parsed);
    if (!validation.success) {
      lastError = new LLMInvalidJsonError(
        `DAG schema validation failed: ${validation.error.message}`,
        JSON.stringify(parsed)
      );
      if (attempt < 3) continue;
      throw lastError;
    }

    return validation.data;
  }
  throw lastError;
}

/**
 * Generate diagnostic quiz questions for a list of concepts.
 * @param {Array<{id, name, description, difficulty}>} concepts
 * @returns {Promise<{questions}>}
 */
async function generateQuiz(concepts) {
  const conceptList = concepts
    .map((c) => `- id: "${c.id}"\n  name: "${c.name}"\n  description: "${c.description || c.name}"\n  difficulty: "${c.difficulty_level || c.difficulty || 'intermediate'}"`)
    .join('\n');

  let lastError;
  for (let attempt = 1; attempt <= 3; attempt++) {
    let response;
    try {
      response = await callClaude(
        QUIZ_SYSTEM_PROMPT,
        `Generate diagnostic quiz questions for these concepts:\n\n${conceptList}\n\nReturn 2-3 multiple-choice questions per concept.`
      );
    } catch (err) {
      throw new Error(`Anthropic API error: ${err.message}`);
    }

    let parsed;
    try {
      parsed = extractJson(response);
    } catch (err) {
      lastError = err;
      if (attempt < 3) continue;
      throw err;
    }

    const validation = QuizSchema.safeParse(parsed);
    if (!validation.success) {
      lastError = new LLMInvalidJsonError(
        `Quiz schema validation failed: ${validation.error.message}`,
        JSON.stringify(parsed)
      );
      if (attempt < 3) continue;
      throw lastError;
    }

    return validation.data;
  }
  throw lastError;
}

/**
 * Generate remediation notes for gap concepts.
 * @param {Array<{id, name, description}>} gapConcepts
 * @returns {Promise<{items}>}
 */
async function generateRemediation(gapConcepts) {
  if (!gapConcepts || gapConcepts.length === 0) {
    return { items: [] };
  }

  const conceptList = gapConcepts
    .map((c) => `- id: "${c.id}"\n  name: "${c.name}"\n  description: "${c.description || c.name}"`)
    .join('\n');

  let lastError;
  for (let attempt = 1; attempt <= 3; attempt++) {
    let response;
    try {
      response = await callClaude(
        REMEDIATION_SYSTEM_PROMPT,
        `Generate remediation notes for these knowledge gaps:\n\n${conceptList}`
      );
    } catch (err) {
      throw new Error(`Anthropic API error: ${err.message}`);
    }

    let parsed;
    try {
      parsed = extractJson(response);
    } catch (err) {
      lastError = err;
      if (attempt < 3) continue;
      throw err;
    }

    const validation = RemediationSchema.safeParse(parsed);
    if (!validation.success) {
      lastError = new LLMInvalidJsonError(
        `Remediation schema validation failed: ${validation.error.message}`,
        JSON.stringify(parsed)
      );
      if (attempt < 3) continue;
      throw lastError;
    }

    return validation.data;
  }
  throw lastError;
}

module.exports = {
  parseSyllabusToDAG,
  generateQuiz,
  generateRemediation,
  LLMInvalidJsonError,
  LLMCycleError,
};
