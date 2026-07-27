const { Router } = require('express');
const { optionalAuth, requireAuth } = require('../../middleware/auth');
const {
  generateQuizForSyllabus,
  submitAnswer,
  getQuizForSyllabus,
  getGapAnalysis,
} = require('./quiz.controller');

const router = Router();

// Get quiz for a syllabus
router.get('/syllabus/:syllabusId', optionalAuth, getQuizForSyllabus);

// Get gap analysis for a user on a syllabus
router.get('/syllabus/:syllabusId/gaps/:userId', optionalAuth, getGapAnalysis);

// Submit an answer for a quiz question
router.post('/:quizId/submit', optionalAuth, submitAnswer);

module.exports = router;
