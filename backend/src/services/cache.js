const { LRUCache } = require('lru-cache');

// Cache parsed DAGs — keyed by syllabus_id
const graphCache = new LRUCache({
  max: 200,         // max 200 entries
  ttl: 1000 * 60 * 60 * 6, // 6 hours TTL
});

// Cache quiz sets — keyed by syllabus_id
const quizCache = new LRUCache({
  max: 200,
  ttl: 1000 * 60 * 60 * 2, // 2 hours
});

module.exports = {
  graphCache,
  quizCache,

  getCachedGraph(syllabusId) {
    return graphCache.get(syllabusId) || null;
  },

  setCachedGraph(syllabusId, graph) {
    graphCache.set(syllabusId, graph);
  },

  invalidateGraph(syllabusId) {
    graphCache.delete(syllabusId);
  },

  getCachedQuiz(syllabusId) {
    return quizCache.get(syllabusId) || null;
  },

  setCachedQuiz(syllabusId, quiz) {
    quizCache.set(syllabusId, quiz);
  },

  invalidateQuiz(syllabusId) {
    quizCache.delete(syllabusId);
  },
};
