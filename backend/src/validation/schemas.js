const { z } = require('zod');

// ─── DAG schema (returned by Claude for /parse) ───────────────────────────────
const ConceptNodeSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  description: z.string().default(''),
  difficulty: z.enum(['beginner', 'intermediate', 'advanced']).default('intermediate'),
});

const DependencyEdgeSchema = z.object({
  from: z.string().min(1), // concept id
  to: z.string().min(1),   // concept id
});

const DagSchema = z.object({
  concepts: z.array(ConceptNodeSchema).min(1),
  dependencies: z.array(DependencyEdgeSchema).default([]),
});

// ─── Quiz schema (returned by Claude for /generate-quiz) ──────────────────────
const QuizQuestionSchema = z.object({
  concept_id: z.string().min(1),
  question: z.string().min(5),
  options: z.array(z.string().min(1)).min(2).max(6),
  correct_answer: z.string().min(1),
  explanation: z.string().default(''),
  difficulty: z.enum(['beginner', 'intermediate', 'advanced']).default('intermediate'),
});

const QuizSchema = z.object({
  questions: z.array(QuizQuestionSchema).min(1),
});

// ─── Remediation schema (returned by Claude for /generate-roadmap) ────────────
const RemediationItemSchema = z.object({
  concept_id: z.string().min(1),
  remediation_notes: z.string().default(''),
});

const RemediationSchema = z.object({
  items: z.array(RemediationItemSchema),
});

// ─── Route body schemas ───────────────────────────────────────────────────────
const SignupBodySchema = z.object({
  email: z.string().email(),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  display_name: z.string().max(100).optional(),
});

const LoginBodySchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const UploadTextBodySchema = z.object({
  title: z.string().min(1).max(500),
  raw_text: z.string().min(10, 'Syllabus text is too short'),
});

const SubmitAnswerBodySchema = z.object({
  selected_answer: z.string().min(1),
  user_id: z.string().uuid().optional(),
});

module.exports = {
  DagSchema,
  QuizSchema,
  RemediationSchema,
  SignupBodySchema,
  LoginBodySchema,
  UploadTextBodySchema,
  SubmitAnswerBodySchema,
};
