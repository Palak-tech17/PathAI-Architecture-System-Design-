const crypto = require('crypto');
const db = require('../../config/database');
const { extractTextFromPdf, chunkForLLM, PdfParseError } = require('../../services/pdfParser');
const { parseSyllabusToDAG } = require('../../services/claude');
const { validateDAG, removeCycleEdges, getInDegrees } = require('../../services/dagValidator');
const { getCachedGraph, setCachedGraph, invalidateGraph } = require('../../services/cache');
const { UploadTextBodySchema } = require('../../validation/schemas');

// ─── POST /api/syllabi/upload (PDF) ──────────────────────────────────────────
async function uploadPdf(req, res, next) {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'NO_FILE', message: 'No PDF file was uploaded.' });
    }

    let rawText;
    try {
      rawText = await extractTextFromPdf(req.file.buffer);
    } catch (err) {
      if (err instanceof PdfParseError) {
        return res.status(400).json({ error: 'PDF_PARSE_ERROR', message: err.message });
      }
      throw err;
    }

    const title = req.body.title || req.file.originalname.replace(/\.pdf$/i, '') || 'Untitled Syllabus';
    const userId = req.user?.id || null;
    const syllabusId = crypto.randomUUID();
    const createdAt = new Date().toISOString();

    await db('syllabi').insert({
      id: syllabusId,
      user_id: userId,
      title,
      source_type: 'pdf',
      raw_text: rawText,
      status: 'pending',
      is_preset: false,
    });

    res.status(201).json({
      syllabus_id: syllabusId,
      title,
      source_type: 'pdf',
      status: 'pending',
      created_at: createdAt,
      text_preview: rawText.slice(0, 300) + (rawText.length > 300 ? '...' : ''),
    });
  } catch (err) {
    next(err);
  }
}

// ─── POST /api/syllabi/upload (raw text) ─────────────────────────────────────
async function uploadText(req, res, next) {
  try {
    const body = UploadTextBodySchema.parse(req.body);
    const userId = req.user?.id || null;
    const syllabusId = crypto.randomUUID();
    const createdAt = new Date().toISOString();

    await db('syllabi').insert({
      id: syllabusId,
      user_id: userId,
      title: body.title,
      source_type: 'raw_text',
      raw_text: body.raw_text,
      status: 'pending',
      is_preset: false,
    });

    res.status(201).json({
      syllabus_id: syllabusId,
      title: body.title,
      source_type: 'raw_text',
      status: 'pending',
      created_at: createdAt,
    });
  } catch (err) {
    next(err);
  }
}

// ─── POST /api/syllabi/:id/parse ──────────────────────────────────────────────
async function parseSyllabus(req, res, next) {
  const { id } = req.params;
  try {
    const syllabus = await db('syllabi').where('id', id).first();
    if (!syllabus) {
      return res.status(404).json({ error: 'NOT_FOUND', message: 'Syllabus not found.' });
    }

    if (syllabus.is_preset) {
      // Presets are already parsed — just return the graph
      return getCachedOrFetchGraph(id, res, next);
    }

    if (syllabus.status === 'parsing') {
      return res.status(409).json({ error: 'PARSE_IN_PROGRESS', message: 'This syllabus is already being parsed. Please wait.' });
    }

    if (!syllabus.raw_text) {
      return res.status(400).json({ error: 'NO_TEXT', message: 'Syllabus has no text to parse. Please upload again.' });
    }

    // Mark as parsing
    await db('syllabi').where('id', id).update({ status: 'parsing', parse_error: null });

    // Chunk text if too long
    const text = chunkForLLM(syllabus.raw_text);

    let dagData;
    try {
      dagData = await parseSyllabusToDAG(text);
    } catch (err) {
      await db('syllabi').where('id', id).update({
        status: 'error',
        parse_error: err.message,
      });
      const statusCode = err.statusCode || 502;
      return res.status(statusCode).json({
        error: err.name || 'LLM_ERROR',
        message: err.message,
      });
    }

    // Validate DAG is acyclic
    const nodeIds = dagData.concepts.map((c) => c.id);
    const edges = dagData.dependencies;
    const dagCheck = validateDAG(nodeIds, edges);

    let finalEdges = edges;
    let cyclesRemoved = 0;

    if (!dagCheck.valid) {
      const fixed = removeCycleEdges(nodeIds, edges);
      finalEdges = fixed.edges;
      cyclesRemoved = fixed.removedCount;

      if (!fixed.valid) {
        await db('syllabi').where('id', id).update({
          status: 'error',
          parse_error: 'Could not resolve cyclic dependencies in the generated graph.',
        });
        return res.status(422).json({
          error: 'CYCLIC_GRAPH',
          message: 'The extracted concept graph contains unresolvable cycles. Please try parsing again or simplify the syllabus.',
        });
      }
    }

    // Persist in a transaction
    await db.transaction(async (trx) => {
      // Clear previous concepts/edges for this syllabus
      await trx('dependencies').where('syllabus_id', id).delete();
      await trx('concepts').where('syllabus_id', id).delete();

      // Insert concepts and collect LLM-id → DB-id mapping
      const llmToDbId = {};
      for (const concept of dagData.concepts) {
        const conceptId = crypto.randomUUID();
        await trx('concepts').insert({
          id: conceptId,
          syllabus_id: id,
          name: concept.name,
          description: concept.description || '',
          difficulty_level: concept.difficulty || 'intermediate',
        });
        llmToDbId[concept.id] = conceptId;
      }

      // Insert edges (translate LLM IDs to DB UUIDs)
      const edgeRows = finalEdges
        .filter((e) => llmToDbId[e.from] && llmToDbId[e.to])
        .map((e) => ({
          id: crypto.randomUUID(),
          syllabus_id: id,
          from_concept_id: llmToDbId[e.from],
          to_concept_id: llmToDbId[e.to],
        }));

      if (edgeRows.length > 0) {
        await trx('dependencies').insert(edgeRows);
      }

      await trx('syllabi').where('id', id).update({ status: 'ready', parse_error: null });
    });

    // Invalidate cache so next GET fetches fresh data
    invalidateGraph(id);

    // Fetch and return the full graph
    const graph = await buildGraphResponse(id);
    res.json({
      ...graph,
      cycles_removed: cyclesRemoved,
    });

  } catch (err) {
    // Ensure status is reset on unexpected error
    await db('syllabi').where('id', id).update({ status: 'error', parse_error: err.message }).catch(() => {});
    next(err);
  }
}

// ─── GET /api/syllabi/:id/graph ───────────────────────────────────────────────
async function getGraph(req, res, next) {
  try {
    return getCachedOrFetchGraph(req.params.id, res, next);
  } catch (err) {
    next(err);
  }
}

async function getCachedOrFetchGraph(syllabusId, res, next) {
  try {
    const cached = getCachedGraph(syllabusId);
    if (cached) {
      return res.json({ ...cached, cached: true });
    }

    const syllabus = await db('syllabi').where('id', syllabusId).first();
    if (!syllabus) {
      return res.status(404).json({ error: 'NOT_FOUND', message: 'Syllabus not found.' });
    }

    if (syllabus.status !== 'ready') {
      return res.status(409).json({
        error: 'NOT_READY',
        message: `Syllabus is not yet parsed. Current status: ${syllabus.status}`,
        status: syllabus.status,
        parse_error: syllabus.parse_error || null,
      });
    }

    const graph = await buildGraphResponse(syllabusId);
    setCachedGraph(syllabusId, graph);
    res.json({ ...graph, cached: false });
  } catch (err) {
    next(err);
  }
}

async function buildGraphResponse(syllabusId) {
  const [syllabus, concepts, edges] = await Promise.all([
    db('syllabi').where('id', syllabusId).select('id', 'title', 'category', 'is_preset', 'preset_key', 'status', 'created_at').first(),
    db('concepts').where('syllabus_id', syllabusId).orderBy('order_index', 'asc'),
    db('dependencies').where('syllabus_id', syllabusId),
  ]);

  const nodeIds = concepts.map((c) => c.id);
  const edgeObjs = edges.map((e) => ({ from: e.from_concept_id, to: e.to_concept_id }));
  const inDegrees = getInDegrees(nodeIds, edgeObjs);

  return {
    syllabus: {
      id: syllabus.id,
      title: syllabus.title,
      category: syllabus.category,
      is_preset: syllabus.is_preset,
      preset_key: syllabus.preset_key,
      status: syllabus.status,
      created_at: syllabus.created_at,
    },
    nodes: concepts.map((c) => ({
      id: c.id,
      name: c.name,
      description: c.description,
      difficulty_level: c.difficulty_level,
      order_index: c.order_index,
      in_degree: inDegrees[c.id] || 0,
    })),
    edges: edges.map((e) => ({
      id: e.id,
      from: e.from_concept_id,
      to: e.to_concept_id,
    })),
  };
}

// ─── GET /api/syllabi ─────────────────────────────────────────────────────────
async function listSyllabi(req, res, next) {
  try {
    const userId = req.user?.id || null;
    const page = Math.max(1, parseInt(req.query.page || '1'));
    const limit = Math.min(50, parseInt(req.query.limit || '20'));
    const offset = (page - 1) * limit;

    const query = db('syllabi')
      .select('id', 'title', 'source_type', 'status', 'category', 'is_preset', 'preset_key', 'created_at', 'parse_error')
      .where('is_preset', false)
      .orderBy('created_at', 'desc')
      .limit(limit)
      .offset(offset);

    if (userId) {
      query.where('user_id', userId);
    }

    const syllabi = await query;
    const [{ count }] = await db('syllabi').where('is_preset', false).count('id as count');

    res.json({
      syllabi,
      pagination: { page, limit, total: parseInt(count), pages: Math.ceil(count / limit) },
    });
  } catch (err) {
    next(err);
  }
}

// ─── GET /api/syllabi/presets ─────────────────────────────────────────────────
async function listPresets(req, res, next) {
  try {
    const presets = await db('syllabi')
      .where('is_preset', true)
      .select('id', 'title', 'category', 'preset_key', 'status', 'created_at');

    // Attach concept counts
    const withCounts = await Promise.all(
      presets.map(async (p) => {
        const [{ count }] = await db('concepts').where('syllabus_id', p.id).count('id as count');
        return { ...p, concept_count: parseInt(count) };
      })
    );

    res.json({ presets: withCounts });
  } catch (err) {
    next(err);
  }
}

// ─── POST /api/syllabi/presets/:presetKey/load ────────────────────────────────
async function loadPreset(req, res, next) {
  try {
    const { presetKey } = req.params;
    const syllabus = await db('syllabi').where('preset_key', presetKey).where('is_preset', true).first();

    if (!syllabus) {
      return res.status(404).json({
        error: 'PRESET_NOT_FOUND',
        message: `Preset '${presetKey}' not found. Available presets: dsa, compiler, ml`,
      });
    }

    const graph = await buildGraphResponse(syllabus.id);
    setCachedGraph(syllabus.id, graph);

    res.json({ ...graph, loaded_from_preset: true });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  uploadPdf,
  uploadText,
  parseSyllabus,
  getGraph,
  listSyllabi,
  listPresets,
  loadPreset,
};
