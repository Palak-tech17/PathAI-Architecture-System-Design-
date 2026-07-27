const db = require('../../config/database');
const { generateRemediation } = require('../../services/claude');
const { validateDAG } = require('../../services/dagValidator');

// ─── POST /api/syllabi/:id/generate-roadmap ───────────────────────────────────
async function generateRoadmap(req, res, next) {
  const { id: syllabusId } = req.params;
  const userId = req.user?.id || req.body?.user_id || null;

  try {
    const syllabus = await db('syllabi').where('id', syllabusId).first();
    if (!syllabus) {
      return res.status(404).json({ error: 'NOT_FOUND', message: 'Syllabus not found.' });
    }
    if (syllabus.status !== 'ready') {
      return res.status(409).json({
        error: 'SYLLABUS_NOT_READY',
        message: `Syllabus must be parsed before generating a roadmap. Status: ${syllabus.status}`,
      });
    }

    const [concepts, edges, gaps] = await Promise.all([
      db('concepts').where('syllabus_id', syllabusId).orderBy('order_index'),
      db('dependencies').where('syllabus_id', syllabusId),
      userId
        ? db('learning_gaps').where({ syllabus_id: syllabusId, user_id: userId })
        : Promise.resolve([]),
    ]);

    if (concepts.length === 0) {
      return res.status(400).json({ error: 'NO_CONCEPTS', message: 'No concepts found for this syllabus.' });
    }

    // Topological sort for ordering
    const nodeIds = concepts.map((c) => c.id);
    const edgeObjs = edges.map((e) => ({ from: e.from_concept_id, to: e.to_concept_id }));
    const { valid, order } = validateDAG(nodeIds, edgeObjs);

    if (!valid) {
      return res.status(422).json({ error: 'CYCLIC_GRAPH', message: 'Cannot generate roadmap: graph contains cycles.' });
    }

    // Build gap sets
    const directGaps = new Set(gaps.filter((g) => g.status === 'gap').map((g) => g.concept_id));
    const masteredSet = new Set(gaps.filter((g) => g.status === 'mastered').map((g) => g.concept_id));

    // Propagate gaps downward through DAG
    const affectedByGap = new Set(directGaps);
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

    // Determine status for each node
    function getNodeStatus(conceptId) {
      if (masteredSet.has(conceptId)) return 'completed';
      if (directGaps.has(conceptId)) return 'in_progress'; // needs remediation
      if (affectedByGap.has(conceptId)) return 'locked';   // blocked by a gap upstream
      // Check if all prerequisites are mastered
      const prereqs = edges.filter((e) => e.to_concept_id === conceptId).map((e) => e.from_concept_id);
      const allPrereqsDone = prereqs.every((p) => masteredSet.has(p));
      if (allPrereqsDone || prereqs.length === 0) return 'available';
      return 'locked';
    }

    // Generate remediation notes for gap concepts via Claude (optional, best-effort)
    const gapConcepts = concepts.filter((c) => directGaps.has(c.id) || affectedByGap.has(c.id));
    let remediationMap = {};

    if (gapConcepts.length > 0) {
      try {
        const remediationData = await generateRemediation(
          gapConcepts.slice(0, 15).map((c) => ({ id: c.id, name: c.name, description: c.description }))
        );
        for (const item of remediationData.items) {
          remediationMap[item.concept_id] = item.remediation_notes;
        }
      } catch (err) {
        // Non-fatal: continue without remediation notes
        console.warn('[Roadmap] Remediation generation failed (non-fatal):', err.message);
      }
    }

    // Build ordered roadmap nodes
    const conceptMap = {};
    for (const c of concepts) conceptMap[c.id] = c;

    const roadmapNodes = order.map((conceptId, idx) => {
      const concept = conceptMap[conceptId];
      const status = getNodeStatus(conceptId);
      return {
        concept_id: conceptId,
        name: concept.name,
        description: concept.description,
        difficulty_level: concept.difficulty_level,
        status,
        order_index: idx,
        remediation_notes: remediationMap[conceptId] || null,
        is_gap: directGaps.has(conceptId),
        is_affected_by_gap: affectedByGap.has(conceptId) && !directGaps.has(conceptId),
      };
    });

    // Persist roadmap to DB (upsert)
    if (userId) {
      await db.transaction(async (trx) => {
        for (const node of roadmapNodes) {
          await trx('roadmap_nodes')
            .insert({
              syllabus_id: syllabusId,
              concept_id: node.concept_id,
              user_id: userId,
              status: node.status,
              order_index: node.order_index,
              remediation_notes: node.remediation_notes,
            })
            .onConflict(['syllabus_id', 'concept_id', 'user_id'])
            .merge({
              status: node.status,
              order_index: node.order_index,
              remediation_notes: node.remediation_notes,
              updated_at: db.fn.now(),
            });
        }
      });
    }

    res.json({
      syllabus_id: syllabusId,
      user_id: userId,
      total_concepts: roadmapNodes.length,
      gap_count: directGaps.size,
      affected_count: affectedByGap.size - directGaps.size,
      nodes: roadmapNodes,
      edges: edges.map((e) => ({ from: e.from_concept_id, to: e.to_concept_id })),
    });
  } catch (err) {
    next(err);
  }
}

// ─── GET /api/syllabi/:id/roadmap ─────────────────────────────────────────────
async function getRoadmap(req, res, next) {
  const { id: syllabusId } = req.params;
  const userId = req.query.user_id || req.user?.id || null;

  try {
    const syllabus = await db('syllabi').where('id', syllabusId).first();
    if (!syllabus) {
      return res.status(404).json({ error: 'NOT_FOUND', message: 'Syllabus not found.' });
    }

    const [concepts, edges] = await Promise.all([
      db('concepts').where('syllabus_id', syllabusId).orderBy('order_index'),
      db('dependencies').where('syllabus_id', syllabusId),
    ]);

    let roadmapNodes;
    if (userId) {
      roadmapNodes = await db('roadmap_nodes')
        .where({ syllabus_id: syllabusId, user_id: userId })
        .join('concepts', 'roadmap_nodes.concept_id', 'concepts.id')
        .select(
          'roadmap_nodes.id',
          'roadmap_nodes.concept_id',
          'concepts.name',
          'concepts.description',
          'concepts.difficulty_level',
          'roadmap_nodes.status',
          'roadmap_nodes.order_index',
          'roadmap_nodes.remediation_notes',
          'roadmap_nodes.updated_at'
        )
        .orderBy('roadmap_nodes.order_index', 'asc');
    }

    // Fallback: return a basic ordering if no persisted roadmap found
    if (!roadmapNodes || roadmapNodes.length === 0) {
      const nodeIds = concepts.map((c) => c.id);
      const edgeObjs = edges.map((e) => ({ from: e.from_concept_id, to: e.to_concept_id }));
      const { order } = validateDAG(nodeIds, edgeObjs);
      const conceptMap = {};
      for (const c of concepts) conceptMap[c.id] = c;

      roadmapNodes = order.map((id, idx) => {
        const c = conceptMap[id];
        return {
          concept_id: id,
          name: c.name,
          description: c.description,
          difficulty_level: c.difficulty_level,
          status: 'available',
          order_index: idx,
          remediation_notes: null,
        };
      });
    }

    res.json({
      syllabus: {
        id: syllabus.id,
        title: syllabus.title,
        category: syllabus.category,
        is_preset: syllabus.is_preset,
      },
      user_id: userId,
      nodes: roadmapNodes,
      edges: edges.map((e) => ({ from: e.from_concept_id, to: e.to_concept_id })),
    });
  } catch (err) {
    next(err);
  }
}

// ─── PATCH /api/roadmap/:nodeId/progress ──────────────────────────────────────
async function updateNodeProgress(req, res, next) {
  const { nodeId } = req.params;
  const { status } = req.body;
  const userId = req.user?.id || req.body?.user_id;

  const VALID_STATUSES = ['locked', 'available', 'in_progress', 'completed'];
  if (!VALID_STATUSES.includes(status)) {
    return res.status(400).json({
      error: 'INVALID_STATUS',
      message: `Status must be one of: ${VALID_STATUSES.join(', ')}`,
    });
  }

  try {
    const node = await db('roadmap_nodes').where('id', nodeId).first();
    if (!node) {
      return res.status(404).json({ error: 'NOT_FOUND', message: 'Roadmap node not found.' });
    }

    // Auth check: only allow update if it's the user's own node
    if (userId && node.user_id && node.user_id !== userId) {
      return res.status(403).json({ error: 'FORBIDDEN', message: 'Cannot update another user\'s roadmap.' });
    }

    const [updated] = await db('roadmap_nodes')
      .where('id', nodeId)
      .update({ status, updated_at: db.fn.now() })
      .returning(['id', 'concept_id', 'status', 'order_index', 'updated_at']);

    // Mirror status change in learning_gaps table if applicable
    if (userId && node.concept_id) {
      const gapStatus = status === 'completed' ? 'mastered' : 'gap';
      if (status === 'completed' || status === 'in_progress') {
        await db('learning_gaps')
          .insert({
            syllabus_id: node.syllabus_id,
            concept_id: node.concept_id,
            user_id: userId,
            status: gapStatus,
          })
          .onConflict(['syllabus_id', 'concept_id', 'user_id'])
          .merge({ status: gapStatus, updated_at: db.fn.now() });
      }
    }

    res.json({ node: updated });
  } catch (err) {
    next(err);
  }
}

module.exports = { generateRoadmap, getRoadmap, updateNodeProgress };
