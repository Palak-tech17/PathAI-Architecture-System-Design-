const { Router } = require('express');
const { optionalAuth } = require('../../middleware/auth');
const { generateRoadmap, getRoadmap, updateNodeProgress } = require('./roadmap.controller');

const router = Router();

// Get roadmap for a syllabus (optionally scoped to a user via ?user_id=)
router.get('/syllabi/:id', optionalAuth, getRoadmap);

// Update a roadmap node's progress status
router.patch('/:nodeId/progress', optionalAuth, updateNodeProgress);

module.exports = router;
