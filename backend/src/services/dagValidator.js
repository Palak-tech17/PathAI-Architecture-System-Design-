/**
 * DAG validation using Kahn's algorithm (BFS topological sort).
 * Returns { valid, order } where order is the topological sort.
 */

/**
 * @param {string[]} nodeIds - array of node IDs
 * @param {Array<{from: string, to: string}>} edges - directed edges
 * @returns {{ valid: boolean, order: string[], cycleEdges: Array<{from,to}> }}
 */
function validateDAG(nodeIds, edges) {
  const inDegree = {};
  const adjList = {};

  for (const id of nodeIds) {
    inDegree[id] = 0;
    adjList[id] = [];
  }

  for (const edge of edges) {
    if (!adjList[edge.from]) adjList[edge.from] = [];
    adjList[edge.from].push(edge.to);
    inDegree[edge.to] = (inDegree[edge.to] || 0) + 1;
  }

  // BFS queue with all zero-in-degree nodes
  const queue = Object.keys(inDegree).filter((id) => inDegree[id] === 0);
  const order = [];

  while (queue.length > 0) {
    const node = queue.shift();
    order.push(node);
    for (const neighbor of adjList[node] || []) {
      inDegree[neighbor]--;
      if (inDegree[neighbor] === 0) queue.push(neighbor);
    }
  }

  const valid = order.length === nodeIds.length;

  // Find which edges form cycles (nodes never reached)
  const unreached = new Set(nodeIds.filter((id) => !order.includes(id)));
  const cycleEdges = edges.filter(
    (e) => unreached.has(e.from) || unreached.has(e.to)
  );

  return { valid, order, cycleEdges };
}

/**
 * Remove cycle-causing edges and return a clean set.
 * Removes edges where both endpoints are in the unreached (cycle) set.
 */
function removeCycleEdges(nodeIds, edges) {
  let currentEdges = [...edges];
  let result = validateDAG(nodeIds, currentEdges);
  let iterations = 0;

  while (!result.valid && iterations < 100) {
    // Remove the first problematic edge
    if (result.cycleEdges.length === 0) break;
    const toRemove = result.cycleEdges[0];
    currentEdges = currentEdges.filter(
      (e) => !(e.from === toRemove.from && e.to === toRemove.to)
    );
    result = validateDAG(nodeIds, currentEdges);
    iterations++;
  }

  return {
    edges: currentEdges,
    valid: result.valid,
    order: result.order,
    removedCount: edges.length - currentEdges.length,
  };
}

/**
 * Get in-degree of each node (number of prerequisites).
 */
function getInDegrees(nodeIds, edges) {
  const inDeg = {};
  for (const id of nodeIds) inDeg[id] = 0;
  for (const e of edges) {
    inDeg[e.to] = (inDeg[e.to] || 0) + 1;
  }
  return inDeg;
}

module.exports = { validateDAG, removeCycleEdges, getInDegrees };
