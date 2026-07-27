const path = require('path');
const express = require('express');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const env = require('./config/env');

// Route modules
const authRoutes = require('./modules/auth/auth.routes');
const syllabiRoutes = require('./modules/syllabi/syllabi.routes');
const quizRoutes = require('./modules/quiz/quiz.routes');
const roadmapRoutes = require('./modules/roadmap/roadmap.routes');
const errorHandler = require('./middleware/errorHandler');

const app = express();

// ─── Trust proxy (for rate limiter behind reverse proxies) ───────────────────
app.set('trust proxy', 1);

// ─── CORS ─────────────────────────────────────────────────────────────────────
app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (like mobile apps, curl, or same-origin)
      if (!origin) return callback(null, true);
      return callback(null, true);
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
  })
);

// ─── Body parsers ─────────────────────────────────────────────────────────────
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));

// ─── Serve Frontend Static Files ──────────────────────────────────────────────
const frontendPath = path.join(__dirname, '../../frontend');
app.use(express.static(frontendPath));

// ─── Global rate limiter ──────────────────────────────────────────────────────
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'RATE_LIMITED', message: 'Too many requests. Please try again later.' },
});
app.use('/api', globalLimiter);

// ─── LLM-specific rate limiter (tighter) ─────────────────────────────────────
const llmLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'LLM_RATE_LIMITED', message: 'Too many AI requests. Please wait a moment.' },
});
app.use('/api/syllabi/:id/parse', llmLimiter);
app.use('/api/syllabi/:id/generate-quiz', llmLimiter);
app.use('/api/syllabi/:id/generate-roadmap', llmLimiter);

// ─── Health check ─────────────────────────────────────────────────────────────
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'PathAI Backend',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
  });
});

// ─── API Routes ───────────────────────────────────────────────────────────────
app.use('/api/auth', authRoutes);
app.use('/api/syllabi', syllabiRoutes);
app.use('/api/quiz', quizRoutes);
app.use('/api/roadmap', roadmapRoutes);

// generate-quiz and generate-roadmap are mounted on syllabi routes
app.post('/api/syllabi/:id/generate-quiz', require('./middleware/auth').optionalAuth, require('./modules/quiz/quiz.controller').generateQuizForSyllabus);
app.post('/api/syllabi/:id/generate-roadmap', require('./middleware/auth').optionalAuth, require('./modules/roadmap/roadmap.controller').generateRoadmap);

// ─── Fallback to index.html for SPA / root ────────────────────────────────────
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api')) {
    return res.status(404).json({
      error: 'NOT_FOUND',
      message: `Route ${req.method} ${req.path} does not exist.`,
    });
  }
  res.sendFile(path.join(frontendPath, 'index.html'));
});

// ─── Central error handler ────────────────────────────────────────────────────
app.use(errorHandler);

// ─── Start server ─────────────────────────────────────────────────────────────
const PORT = env.port;
app.listen(PORT, () => {
  console.log(`\n🚀 PathAI Application running on http://localhost:${PORT}`);
  console.log(`   Environment : ${env.nodeEnv}`);
  console.log(`   Health check: http://localhost:${PORT}/health\n`);
});

module.exports = app;

