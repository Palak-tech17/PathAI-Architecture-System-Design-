const crypto = require('crypto');

/**
 * Seed: preset syllabi with pre-built concept DAGs.
 * These are loaded instantly via GET /api/syllabi/presets without LLM calls.
 */
exports.seed = async function (knex) {
  // Clear existing preset data (cascade handles concepts/deps)
  await knex('syllabi').where('is_preset', true).delete();

  const presets = [
    {
      key: 'dsa',
      title: 'Data Structures & Algorithms',
      category: 'Computer Science',
      concepts: [
        { name: 'Variables & Data Types', description: 'Primitive types, type casting, memory layout', difficulty: 'beginner' },
        { name: 'Arrays', description: 'Static arrays, indexing, traversal, multi-dimensional arrays', difficulty: 'beginner' },
        { name: 'Strings', description: 'String manipulation, immutability, common operations', difficulty: 'beginner' },
        { name: 'Recursion', description: 'Base cases, recursive calls, call stack, tail recursion', difficulty: 'intermediate' },
        { name: 'Linked Lists', description: 'Singly/doubly linked lists, insertion, deletion, traversal', difficulty: 'intermediate' },
        { name: 'Stacks', description: 'LIFO principle, push/pop, applications (balancing brackets, undo)', difficulty: 'intermediate' },
        { name: 'Queues', description: 'FIFO principle, enqueue/dequeue, circular queues, deque', difficulty: 'intermediate' },
        { name: 'Hash Tables', description: 'Hash functions, collision resolution, load factor, open addressing', difficulty: 'intermediate' },
        { name: 'Trees', description: 'Binary trees, traversals (in/pre/post/level-order), height, depth', difficulty: 'intermediate' },
        { name: 'Binary Search Trees', description: 'BST property, insertion, deletion, search, balancing', difficulty: 'intermediate' },
        { name: 'Heaps', description: 'Min/max heap, heapify, heap sort, priority queues', difficulty: 'intermediate' },
        { name: 'Graphs', description: 'Directed/undirected, adjacency list/matrix, weighted graphs', difficulty: 'advanced' },
        { name: 'BFS & DFS', description: 'Breadth-first and depth-first search, visited tracking, applications', difficulty: 'intermediate' },
        { name: 'Sorting Algorithms', description: 'Bubble, selection, insertion, merge sort, quick sort, stability', difficulty: 'intermediate' },
        { name: 'Binary Search', description: 'Divide-and-conquer search, sorted arrays, O(log n) complexity', difficulty: 'intermediate' },
        { name: 'Dynamic Programming', description: 'Memoization, tabulation, overlapping subproblems, optimal substructure', difficulty: 'advanced' },
        { name: 'Greedy Algorithms', description: 'Greedy choice property, local optimum, activity selection, Huffman coding', difficulty: 'advanced' },
        { name: 'Shortest Path Algorithms', description: 'Dijkstra, Bellman-Ford, Floyd-Warshall, negative weights', difficulty: 'advanced' },
        { name: 'Minimum Spanning Trees', description: 'Kruskal, Prim, union-find, applications in network design', difficulty: 'advanced' },
        { name: 'Big-O Notation', description: 'Time & space complexity, asymptotic analysis, best/worst/average cases', difficulty: 'beginner' },
      ],
      edges: [
        ['Variables & Data Types', 'Arrays'],
        ['Variables & Data Types', 'Strings'],
        ['Variables & Data Types', 'Big-O Notation'],
        ['Arrays', 'Linked Lists'],
        ['Arrays', 'Binary Search'],
        ['Arrays', 'Sorting Algorithms'],
        ['Arrays', 'Hash Tables'],
        ['Big-O Notation', 'Sorting Algorithms'],
        ['Big-O Notation', 'Binary Search'],
        ['Recursion', 'Trees'],
        ['Recursion', 'Sorting Algorithms'],
        ['Recursion', 'Dynamic Programming'],
        ['Linked Lists', 'Stacks'],
        ['Linked Lists', 'Queues'],
        ['Arrays', 'Stacks'],
        ['Arrays', 'Queues'],
        ['Stacks', 'BFS & DFS'],
        ['Queues', 'BFS & DFS'],
        ['Trees', 'Binary Search Trees'],
        ['Trees', 'Heaps'],
        ['Trees', 'BFS & DFS'],
        ['Binary Search Trees', 'Graphs'],
        ['BFS & DFS', 'Graphs'],
        ['BFS & DFS', 'Shortest Path Algorithms'],
        ['BFS & DFS', 'Minimum Spanning Trees'],
        ['Heaps', 'Greedy Algorithms'],
        ['Sorting Algorithms', 'Dynamic Programming'],
        ['Graphs', 'Shortest Path Algorithms'],
        ['Graphs', 'Minimum Spanning Trees'],
        ['Dynamic Programming', 'Shortest Path Algorithms'],
      ],
    },
    {
      key: 'compiler',
      title: 'Compiler Design',
      category: 'Systems Programming',
      concepts: [
        { name: 'Formal Languages', description: 'Alphabets, strings, languages, closure operations', difficulty: 'beginner' },
        { name: 'Regular Expressions', description: 'Pattern syntax, kleene star, alternation, practical regex engines', difficulty: 'beginner' },
        { name: 'Finite Automata', description: 'DFA, NFA, epsilon transitions, Thompson construction, subset construction', difficulty: 'intermediate' },
        { name: 'Context-Free Grammars', description: 'Productions, derivations, parse trees, ambiguity', difficulty: 'intermediate' },
        { name: 'Lexical Analysis', description: 'Tokenization, lexer design, DFA-based scanning, symbol table basics', difficulty: 'intermediate' },
        { name: 'Parsing Theory', description: 'Top-down vs bottom-up, predictive parsing, FIRST/FOLLOW sets', difficulty: 'intermediate' },
        { name: 'LL Parsers', description: 'LL(1) grammars, recursive descent, parse table construction', difficulty: 'intermediate' },
        { name: 'LR Parsers', description: 'SLR, LALR(1), LR(1), shift-reduce conflicts, parser generators (Yacc/Bison)', difficulty: 'advanced' },
        { name: 'Abstract Syntax Tree', description: 'AST vs parse tree, node types, tree construction during parsing', difficulty: 'intermediate' },
        { name: 'Semantic Analysis', description: 'Type checking, scope resolution, symbol tables, attribute grammars', difficulty: 'advanced' },
        { name: 'Intermediate Representation', description: 'Three-address code, SSA form, control flow graphs', difficulty: 'advanced' },
        { name: 'Code Optimization', description: 'Constant folding, dead code elimination, loop optimizations, inlining', difficulty: 'advanced' },
        { name: 'Register Allocation', description: 'Graph coloring, liveness analysis, spilling, interference graphs', difficulty: 'advanced' },
        { name: 'Code Generation', description: 'Instruction selection, target architecture, calling conventions, assembly output', difficulty: 'advanced' },
        { name: 'Error Recovery', description: 'Panic mode, phrase-level, error productions, global correction', difficulty: 'intermediate' },
      ],
      edges: [
        ['Formal Languages', 'Regular Expressions'],
        ['Formal Languages', 'Context-Free Grammars'],
        ['Regular Expressions', 'Finite Automata'],
        ['Finite Automata', 'Lexical Analysis'],
        ['Context-Free Grammars', 'Parsing Theory'],
        ['Lexical Analysis', 'Parsing Theory'],
        ['Parsing Theory', 'LL Parsers'],
        ['Parsing Theory', 'LR Parsers'],
        ['LL Parsers', 'Abstract Syntax Tree'],
        ['LR Parsers', 'Abstract Syntax Tree'],
        ['LL Parsers', 'Error Recovery'],
        ['LR Parsers', 'Error Recovery'],
        ['Abstract Syntax Tree', 'Semantic Analysis'],
        ['Semantic Analysis', 'Intermediate Representation'],
        ['Intermediate Representation', 'Code Optimization'],
        ['Code Optimization', 'Register Allocation'],
        ['Register Allocation', 'Code Generation'],
        ['Intermediate Representation', 'Code Generation'],
      ],
    },
    {
      key: 'ml',
      title: 'ML Architecture & Deep Learning',
      category: 'Machine Learning',
      concepts: [
        { name: 'Linear Algebra Foundations', description: 'Vectors, matrices, dot products, eigenvectors, SVD', difficulty: 'beginner' },
        { name: 'Calculus & Optimization', description: 'Derivatives, chain rule, gradient descent, learning rate schedules', difficulty: 'beginner' },
        { name: 'Probability & Statistics', description: 'Distributions, Bayes theorem, MLE, MAP estimation', difficulty: 'beginner' },
        { name: 'Linear Regression', description: 'Least squares, closed form, normal equation, regularization (L1/L2)', difficulty: 'beginner' },
        { name: 'Logistic Regression', description: 'Sigmoid, cross-entropy loss, binary/multi-class, decision boundaries', difficulty: 'intermediate' },
        { name: 'Feature Engineering', description: 'Normalization, encoding, dimensionality reduction (PCA), feature selection', difficulty: 'intermediate' },
        { name: 'Neural Network Basics', description: 'Perceptron, activation functions, forward pass, multi-layer perceptrons', difficulty: 'intermediate' },
        { name: 'Backpropagation', description: 'Chain rule applied to networks, gradient flow, vanishing/exploding gradients', difficulty: 'intermediate' },
        { name: 'Regularization Techniques', description: 'Dropout, batch normalization, weight decay, data augmentation', difficulty: 'intermediate' },
        { name: 'Convolutional Neural Networks', description: 'Convolution, pooling, receptive field, classic architectures (VGG, ResNet)', difficulty: 'advanced' },
        { name: 'Recurrent Neural Networks', description: 'RNN, LSTM, GRU, sequence modeling, vanishing gradient problem', difficulty: 'advanced' },
        { name: 'Attention Mechanism', description: 'Self-attention, query/key/value, scaled dot-product attention, multi-head attention', difficulty: 'advanced' },
        { name: 'Transformer Architecture', description: 'Encoder-decoder, positional encoding, layer normalization, BERT, GPT families', difficulty: 'advanced' },
        { name: 'Training Strategies', description: 'Batch vs SGD, momentum, Adam optimizer, learning rate warmup, mixed precision', difficulty: 'intermediate' },
        { name: 'Transfer Learning & Fine-tuning', description: 'Pre-trained models, frozen layers, task-specific heads, LoRA, PEFT', difficulty: 'advanced' },
        { name: 'Evaluation & Metrics', description: 'Accuracy, precision/recall, F1, ROC-AUC, confusion matrix, perplexity', difficulty: 'intermediate' },
        { name: 'Model Deployment', description: 'Serving infrastructure, ONNX, TensorRT, quantization, latency vs throughput', difficulty: 'advanced' },
      ],
      edges: [
        ['Linear Algebra Foundations', 'Linear Regression'],
        ['Linear Algebra Foundations', 'Neural Network Basics'],
        ['Calculus & Optimization', 'Linear Regression'],
        ['Calculus & Optimization', 'Backpropagation'],
        ['Calculus & Optimization', 'Training Strategies'],
        ['Probability & Statistics', 'Linear Regression'],
        ['Probability & Statistics', 'Logistic Regression'],
        ['Linear Regression', 'Logistic Regression'],
        ['Linear Regression', 'Feature Engineering'],
        ['Logistic Regression', 'Neural Network Basics'],
        ['Neural Network Basics', 'Backpropagation'],
        ['Neural Network Basics', 'Convolutional Neural Networks'],
        ['Neural Network Basics', 'Recurrent Neural Networks'],
        ['Backpropagation', 'Regularization Techniques'],
        ['Backpropagation', 'Training Strategies'],
        ['Training Strategies', 'Convolutional Neural Networks'],
        ['Training Strategies', 'Recurrent Neural Networks'],
        ['Regularization Techniques', 'Convolutional Neural Networks'],
        ['Regularization Techniques', 'Recurrent Neural Networks'],
        ['Convolutional Neural Networks', 'Attention Mechanism'],
        ['Recurrent Neural Networks', 'Attention Mechanism'],
        ['Attention Mechanism', 'Transformer Architecture'],
        ['Transformer Architecture', 'Transfer Learning & Fine-tuning'],
        ['Feature Engineering', 'Evaluation & Metrics'],
        ['Convolutional Neural Networks', 'Evaluation & Metrics'],
        ['Transfer Learning & Fine-tuning', 'Model Deployment'],
        ['Evaluation & Metrics', 'Model Deployment'],
      ],
    },
  ];

  for (const preset of presets) {
    const syllabusId = crypto.randomUUID();
    await knex('syllabi').insert({
      id: syllabusId,
      title: preset.title,
      source_type: 'preset',
      raw_text: `Preset syllabus: ${preset.title}`,
      status: 'ready',
      category: preset.category,
      is_preset: true,
      preset_key: preset.key,
    });

    const nameToId = {};
    const conceptRows = preset.concepts.map((c, idx) => {
      const conceptId = crypto.randomUUID();
      nameToId[c.name] = conceptId;
      return {
        id: conceptId,
        syllabus_id: syllabusId,
        name: c.name,
        description: c.description,
        difficulty_level: c.difficulty,
        order_index: idx,
      };
    });

    await knex('concepts').insert(conceptRows);

    const edgeRows = preset.edges
      .filter(([from, to]) => nameToId[from] && nameToId[to])
      .map(([from, to]) => ({
        id: crypto.randomUUID(),
        syllabus_id: syllabusId,
        from_concept_id: nameToId[from],
        to_concept_id: nameToId[to],
      }));

    if (edgeRows.length > 0) {
      await knex('dependencies').insert(edgeRows);
    }

    console.log(`[Seed] Preset '${preset.key}' seeded with ${conceptRows.length} concepts and ${edgeRows.length} edges.`);
  }
};

