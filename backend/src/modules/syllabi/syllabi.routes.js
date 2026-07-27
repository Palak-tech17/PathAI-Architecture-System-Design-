const { Router } = require('express');
const { optionalAuth } = require('../../middleware/auth');
const { upload, handleMulterError } = require('../../middleware/upload');
const {
  uploadPdf,
  uploadText,
  parseSyllabus,
  getGraph,
  listSyllabi,
  listPresets,
  loadPreset,
} = require('./syllabi.controller');

const router = Router();

// Preset routes (must come before :id routes)
router.get('/presets', listPresets);
router.post('/presets/:presetKey/load', loadPreset);

// Syllabus library
router.get('/', optionalAuth, listSyllabi);

// Upload PDF
router.post(
  '/upload/pdf',
  optionalAuth,
  upload.single('file'),
  handleMulterError,
  uploadPdf
);

// Upload raw text
router.post('/upload/text', optionalAuth, uploadText);

// Parse a syllabus with Claude
router.post('/:id/parse', optionalAuth, parseSyllabus);

// Get DAG graph
router.get('/:id/graph', optionalAuth, getGraph);

module.exports = router;
