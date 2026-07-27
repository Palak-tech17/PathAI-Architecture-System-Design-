const db = require('../../config/database');
const { generateQuiz } = require('../../services/claude');
const { getInDegrees } = require('../../services/dagValidator');
const { getCachedQuiz, setCachedQuiz } = require('../../services/cache');
const { SubmitAnswerBodySchema } = require('../../validation/schemas');

// ─── POST /api/syllabi/:id/generate-quiz ─────────────────────────────────────
async function generateQuizForSyllabus(req, res, next) {
  const { id: syllabusId } = req.params;
  try {
    const syllabus = await db('syllabi').where('id', syllabusId).first();
    if (!syllabus) {
      return res.status(404).json({ error: 'NOT_FOUND', message: 'Syllabus not found.' });
    }
    if (syllabus.status !== 'ready') {
      return res.status(409).json({
        error: 'SYLLABUS_NOT_READY',
        message: `Syllabus must be parsed before generating a quiz. Status: ${syllabus.status}`,
      });
    }

    // Check cache
    const cached = getCachedQuiz(syllabusId);
    if (cached) {
      return res.json({ questions: cached, cached: true });
    }

    // Get concepts and edges
    const [concepts, edges] = await Promise.all([
      db('concepts').where('syllabus_id', syllabusId).orderBy('order_index'),
      db('dependencies').where('syllabus_id', syllabusId),
    ]);

    if (concepts.length === 0) {
      return res.status(400).json({ error: 'NO_CONCEPTS', message: 'No concepts found for this syllabus.' });
    }

    // Focus quiz on foundational concepts (low in-degree = fewer prerequisites = more fundamental)
    const nodeIds = concepts.map((c) => c.id);
    const edgeObjs = edges.map((e) => ({ from: e.from_concept_id, to: e.to_concept_id }));
    const inDegrees = getInDegrees(nodeIds, edgeObjs);

    // Target foundational concepts (in-degree 0 or 1) — cap at 10 to keep quiz manageable
    const foundational = concepts
      .filter((c) => (inDegrees[c.id] || 0) <= 1)
      .slice(0, 10);

    // If no foundational concepts, use the first 8
    const targetConcepts = foundational.length > 0 ? foundational : concepts.slice(0, 8);

    // Generate quiz via Claude
    let quizData;
    try {
      quizData = await generateQuiz(
        targetConcepts.map((c) => ({
          id: c.id,
          name: c.name,
          description: c.description,
          difficulty_level: c.difficulty_level,
        }))
      );
    } catch (err) {
      return res.status(502).json({
        error: err.name || 'LLM_ERROR',
        message: err.message,
      });
    }

    // Clear previous quiz questions for this syllabus, then persist
    await db.transaction(async (trx) => {
      // Soft-clear: delete quiz attempts linked to old quiz items
      const oldIds = await trx('diagnostic_quizzes')
        .where('syllabus_id', syllabusId)
        .pluck('id');
      if (oldIds.length > 0) {
        await trx('quiz_attempts').whereIn('quiz_id', oldIds).delete();
      }
      await trx('diagnostic_quizzes').where('syllabus_id', syllabusId).delete();

      for (const q of quizData.questions) {
        // Map concept_id from LLM (could be either UUID or name-based id)
        const concept = concepts.find(
          (c) => c.id === q.concept_id || c.name.toLowerCase() === q.concept_id.toLowerCase()
        );
        if (!concept) continue; // Skip if concept not found

        await trx('diagnostic_quizzes').insert({
          syllabus_id: syllabusId,
          concept_id: concept.id,
          question: q.question,
          options: JSON.stringify(q.options),
          correct_answer: q.correct_answer,
          explanation: q.explanation || '',
          difficulty: q.difficulty || 'intermediate',
        });
      }
    });

    // Fetch persisted questions to return with DB IDs
    const savedQuestions = await db('diagnostic_quizzes')
      .where('syllabus_id', syllabusId)
      .join('concepts', 'diagnostic_quizzes.concept_id', 'concepts.id')
      .select(
        'diagnostic_quizzes.id',
        'diagnostic_quizzes.concept_id',
        'concepts.name as concept_name',
        'diagnostic_quizzes.question',
        'diagnostic_quizzes.options',
        'diagnostic_quizzes.difficulty',
        // Note: correct_answer and explanation NOT returned to client here (anti-cheat)
      );

    const response = savedQuestions.map((q) => ({
      ...q,
      options: typeof q.options === 'string' ? JSON.parse(q.options) : q.options,
    }));

    setCachedQuiz(syllabusId, response);
    res.json({ questions: response, cached: false });
  } catch (err) {
    next(err);
  }
}

// ─── POST /api/quiz/:quizId/submit ────────────────────────────────────────────
async function submitAnswer(req, res, next) {
  const { quizId } = req.params;
  try {
    const body = SubmitAnswerBodySchema.parse(req.body);
    const userId = req.user?.id || body.user_id || null;

    const quiz = await db('diagnostic_quizzes').where('id', quizId).first();
    if (!quiz) {
      return res.status(404).json({ error: 'NOT_FOUND', message: 'Quiz question not found.' });
    }

    const isCorrect = body.selected_answer.trim() === quiz.correct_answer.trim();

    // Record attempt
    await db('quiz_attempts').insert({
      quiz_id: quizId,
      user_id: userId,
      selected_answer: body.selected_answer,
      is_correct: isCorrect,
    });

    // Update learning gap for this concept
    if (userId) {
      const gapStatus = isCorrect ? 'mastered' : 'gap';
      await db('learning_gaps')
        .insert({
          syllabus_id: quiz.syllabus_id,
          concept_id: quiz.concept_id,
          user_id: userId,
          status: gapStatus,
        })
        .onConflict(['syllabus_id', 'concept_id', 'user_id'])
        .merge({ status: gapStatus, updated_at: db.fn.now() });
    }

    res.json({
      quiz_id: quizId,
      selected_answer: body.selected_answer,
      is_correct: isCorrect,
      correct_answer: quiz.correct_answer,
      explanation: quiz.explanation,
      concept_id: quiz.concept_id,
    });
  } catch (err) {
    next(err);
  }
}

// ─── GET /api/quiz/syllabus/:syllabusId ───────────────────────────────────────
async function getQuizForSyllabus(req, res, next) {
  try {
    const { syllabusId } = req.params;
    const questions = await db('diagnostic_quizzes')
      .where('syllabus_id', syllabusId)
      .join('concepts', 'diagnostic_quizzes.concept_id', 'concepts.id')
      .select(
        'diagnostic_quizzes.id',
        'diagnostic_quizzes.concept_id',
        'concepts.name as concept_name',
        'diagnostic_quizzes.question',
        'diagnostic_quizzes.options',
        'diagnostic_quizzes.difficulty'
      )
      .orderBy('diagnostic_quizzes.created_at', 'asc');

    if (questions.length === 0) {
      return res.status(404).json({
        error: 'NO_QUIZ',
        message: 'No quiz found for this syllabus. Call POST /api/syllabi/:id/generate-quiz first.',
      });
    }

    res.json({
      questions: questions.map((q) => ({
        ...q,
        options: typeof q.options === 'string' ? JSON.parse(q.options) : q.options,
      })),
    });
  } catch (err) {
    next(err);
  }
}

// ─── GET /api/quiz/:syllabusId/gaps/:userId ───────────────────────────────────
// Returns gap analysis: which concepts are gaps, which are mastered, DAG propagation
async function getGapAnalysis(req, res, next) {
  try {
    const { syllabusId, userId } = req.params;

    const [gaps, concepts, edges] = await Promise.all([
      db('learning_gaps').where({ syllabus_id: syllabusId, user_id: userId }),
      db('concepts').where('syllabus_id', syllabusId),
      db('dependencies').where('syllabus_id', syllabusId),
    ]);

    const gapSet = new Set(gaps.filter((g) => g.status === 'gap').map((g) => g.concept_id));
    const masteredSet = new Set(gaps.filter((g) => g.status === 'mastered').map((g) => g.concept_id));

    // Propagate gaps downward through DAG:
    // If a concept is a gap, all concepts that depend on it (transitively) are also affected
    const affectedByGap = new Set(gapSet);
    let changed = true;
    while (changed) {
      changed = false;
      for (const edge of edges) {
        if (affectedByGap.has(edge.from_concept_id) && !affectedByGap.has(edge.to_concept_id)) {
          affectedByGap.add(edge.to_concept_id);
          changed = true;
        }
      }
    }

    const result = concepts.map((c) => ({
      concept_id: c.id,
      concept_name: c.name,
      difficulty_level: c.difficulty_level,
      gap_status: gapSet.has(c.id)
        ? 'direct_gap'
        : affectedByGap.has(c.id)
        ? 'affected_by_gap'
        : masteredSet.has(c.id)
        ? 'mastered'
        : 'untested',
    }));

    res.json({
      syllabus_id: syllabusId,
      user_id: userId,
      total_concepts: concepts.length,
      direct_gaps: [...gapSet].length,
      affected_by_gaps: affectedByGap.size - gapSet.size,
      mastered: masteredSet.size,
      concepts: result,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { generateQuizForSyllabus, submitAnswer, getQuizForSyllabus, getGapAnalysis };
