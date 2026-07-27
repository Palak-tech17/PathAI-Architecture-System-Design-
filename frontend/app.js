
 
// Pre-packaged Preset Syllabi Datasets
const PRESET_SYLLABI = {
  dsa: {
    id: 'dsa',
    title: 'Data Structures & Algorithms',
    category: 'CS CORE',
    categoryClass: 'cyan',
    desc: 'Memory allocation, arrays, linked lists, stacks/queues, BSTs, and dynamic programming dependencies.',
    nodeCount: 6,
    nodes: [
      { id: 'n1', label: 'Memory Allocation', depth: 'Level 1', type: 'mastered', desc: 'Stack vs Heap allocation, pointers, and memory layout.' },
      { id: 'n2', label: 'Arrays & Strings', depth: 'Level 1', type: 'mastered', desc: 'Contiguous memory indexing, string mutation, two-pointer approach.' },
      { id: 'n3', label: 'Linked Lists', depth: 'Level 2', type: 'active', desc: 'Singly/doubly linked nodes, pointer manipulation, Floyd cycle detection.' },
      { id: 'n4', label: 'Stacks & Queues', depth: 'Level 2', type: 'mastered', desc: 'LIFO & FIFO primitives, evaluation of postfix expressions.' },
      { id: 'n5', label: 'Binary Search Trees', depth: 'Level 3', type: 'gap', desc: 'Tree traversal, BST insertion/deletion, self-balancing rotations.' },
      { id: 'n6', label: 'Dynamic Programming', depth: 'Level 4', type: 'locked', desc: 'Optimal substructure, overlapping subproblems, memoization vs tabulation.' }
    ],
    edges: [
      { from: 'n1', to: 'n3' },
      { from: 'n2', to: 'n3' },
      { from: 'n3', to: 'n4' },
      { from: 'n3', to: 'n5' },
      { from: 'n5', to: 'n6' }
    ],
    quiz: {
      question: 'Which condition indicates a prerequisite gap before learning Binary Search Trees (BST)?',
      options: [
        { text: 'A. Inability to allocate dynamic nodes with pointer references', correct: true },
        { text: 'B. Lack of familiarity with matrix multiplication', correct: false },
        { text: 'C. Not knowing how to run a Docker container', correct: false },
        { text: 'D. Ignorance of HTTP status codes', correct: false }
      ],
      explanation: 'BST nodes rely fundamentally on dynamic memory allocation and pointer links (Node* left, Node* right).'
    }
  },
  compiler: {
    id: 'compiler',
    title: 'Compiler Design & Program Analysis',
    category: 'SYSTEMS',
    categoryClass: 'purple',
    desc: 'Lexing, symbol table hash maps, context-free parsing, type checking, and IR code generation.',
    nodeCount: 6,
    nodes: [
      { id: 'c1', label: 'Lexical Analysis', depth: 'Level 1', type: 'mastered', desc: 'DFA state machines, regex tokenization, source character streaming.' },
      { id: 'c2', label: 'Symbol Table Maps', depth: 'Level 1', type: 'mastered', desc: 'Scoped hash table lookups for identifier resolution.' },
      { id: 'c3', label: 'Context-Free Grammar', depth: 'Level 2', type: 'active', desc: 'EBNF rules, LL(1) and LR(1) parsing tables.' },
      { id: 'c4', label: 'Abstract Syntax Trees', depth: 'Level 3', type: 'mastered', desc: 'AST node construction, tree traversal visitor patterns.' },
      { id: 'c5', label: 'Type Checker', depth: 'Level 3', type: 'gap', desc: 'Semantic analysis, type unification, scope validation.' },
      { id: 'c6', label: 'IR Code Generation', depth: 'Level 4', type: 'locked', desc: 'Three-address code, LLVM IR emission, register allocation.' }
    ],
    edges: [
      { from: 'c1', to: 'c3' },
      { from: 'c2', to: 'c3' },
      { from: 'c3', to: 'c4' },
      { from: 'c4', to: 'c5' },
      { from: 'c5', to: 'c6' }
    ],
    quiz: {
      question: 'What is required prior to building a Type Checking pass in a compiler pipeline?',
      options: [
        { text: 'A. Constructing an Abstract Syntax Tree (AST) from Context-Free Parsing', correct: true },
        { text: 'B. Performing Peephole Assembly Optimization', correct: false },
        { text: 'C. Executing the program binary', correct: false }
      ],
      explanation: 'Type checking walks the AST nodes to verify operator signatures against symbol table types.'
    }
  },
  ml: {
    id: 'ml',
    title: 'Machine Learning & Neural Architectures',
    category: 'AI & MATH',
    categoryClass: 'violet',
    desc: 'Linear algebra, gradient descent, backpropagation, CNNs/RNNs, and transformer self-attention.',
    nodeCount: 6,
    nodes: [
      { id: 'm1', label: 'Vector & Matrix Math', depth: 'Level 1', type: 'mastered', desc: 'Dot products, matrix multiplication, rank, and eigenvalues.' },
      { id: 'm2', label: 'Multivariate Calculus', depth: 'Level 1', type: 'mastered', desc: 'Partial derivatives, Jacobians, and gradients.' },
      { id: 'm3', label: 'Gradient Descent', depth: 'Level 2', type: 'mastered', desc: 'Loss functions, learning rate schedules, SGD vs Adam.' },
      { id: 'm4', label: 'Backpropagation', depth: 'Level 3', type: 'active', desc: 'Computational graphs, chain rule propagation for neural weights.' },
      { id: 'm5', label: 'Convolutional Nets', depth: 'Level 4', type: 'mastered', desc: '2D Kernels, stride, padding, feature map pooling.' },
      { id: 'm6', label: 'Transformer Attention', depth: 'Level 5', type: 'gap', desc: 'Scaled dot-product Query, Key, Value matrix self-attention.' }
    ],
    edges: [
      { from: 'm1', to: 'm3' },
      { from: 'm2', to: 'm3' },
      { from: 'm3', to: 'm4' },
      { from: 'm4', to: 'm5' },
      { from: 'm4', to: 'm6' }
    ],
    quiz: {
      question: 'In Transformer Self-Attention, which matrix operation forms the attention weights score matrix?',
      options: [
        { text: 'A. Scaled dot-product of Query (Q) and transposed Key (K) matrices', correct: true },
        { text: 'B. Simple scalar addition of biases', correct: false },
        { text: 'C. Discrete Fourier Transform of inputs', correct: false }
      ],
      explanation: 'Attention weights are computed via Softmax( (Q · K^T) / sqrt(d_k) ).'
    }
  }
};
 
// Application State
let currentInputMode = 'pdf'; // 'pdf' | 'text'
let selectedFile = null;
let activeSyllabiLibrary = [];
let activePresetId = 'dsa';
let currentSyllabusData = null; // the exact syllabus object currently shown in the DAG/quiz modals
 
// Initialize App
document.addEventListener('DOMContentLoaded', () => {
  if (window.lucide) {
    lucide.createIcons();
  }
  loadStoredLibrary();
  renderLibraryUI();
});
 
// UI Navigation Tab Switcher
function switchNavTab(tabName) {
  document.querySelectorAll('.nav-tab').forEach(tab => tab.classList.remove('active'));
  const targetTab = document.getElementById(`tab-${tabName}`);
  if (targetTab) {
    targetTab.classList.add('active');
  }
 
  if (tabName === 'roadmap') {
    openRoadmapModal();
  } else if (tabName === 'quiz') {
    openQuizModal();
  }
}
 
// Input Mode Toggle (PDF vs Raw Text)
function toggleInputMode(mode) {
  currentInputMode = mode;
  const pdfBtn = document.getElementById('btn-pdf-mode');
  const textBtn = document.getElementById('btn-text-mode');
  const pdfContainer = document.getElementById('pdf-upload-container');
  const textContainer = document.getElementById('raw-text-container');
 
  if (mode === 'pdf') {
    pdfBtn.classList.add('active');
    textBtn.classList.remove('active');
    pdfContainer.style.display = 'block';
    textContainer.style.display = 'none';
  } else {
    textBtn.classList.add('active');
    pdfBtn.classList.remove('active');
    pdfContainer.style.display = 'none';
    textContainer.style.display = 'block';
  }
}
 
// File Drag & Drop Handlers
function triggerFileInput() {
  document.getElementById('file-input').click();
}
 
function handleDragOver(e) {
  e.preventDefault();
  e.stopPropagation();
  document.getElementById('dropzone').classList.add('dragover');
}
 
function handleDragLeave(e) {
  e.preventDefault();
  e.stopPropagation();
  document.getElementById('dropzone').classList.remove('dragover');
}
 
function handleDrop(e) {
  e.preventDefault();
  e.stopPropagation();
  document.getElementById('dropzone').classList.remove('dragover');
  if (e.dataTransfer.files && e.dataTransfer.files[0]) {
    processFileSelection(e.dataTransfer.files[0]);
  }
}
 
function handleFileSelected(e) {
  if (e.target.files && e.target.files[0]) {
    processFileSelection(e.target.files[0]);
  }
}
 
function processFileSelection(file) {
  selectedFile = file;
  const badge = document.getElementById('file-badge');
  const text = document.getElementById('file-name-text');
  text.textContent = file.name;
  badge.style.display = 'inline-flex';
  showToast(`Selected file: ${file.name}`);
}
 
// Preset Loader
function loadPreset(presetKey) {
  const preset = PRESET_SYLLABI[presetKey];
  if (!preset) return;
 
  activePresetId = presetKey;
  
  // Check if already in library
  const exists = activeSyllabiLibrary.some(item => item.id === preset.id);
  if (!exists) {
    activeSyllabiLibrary.unshift({
      id: preset.id,
      title: preset.title,
      category: preset.category,
      categoryClass: preset.categoryClass,
      desc: preset.desc,
      nodeCount: preset.nodeCount,
      parsedAt: 'Just now',
      data: preset
    });
    saveLibraryToStorage();
    renderLibraryUI();
  }
 
  showToast(`Loaded preset roadmap: ${preset.title}`);
  currentSyllabusData = preset;
  renderDAG(preset);
  openRoadmapModal();
}
 
// Generate Custom Adaptive Roadmap
function generateRoadmapFromInput() {
  const titleInput = document.getElementById('syllabus-title').value.trim();
  const rawText = document.getElementById('raw-syllabus-text').value.trim();
 
  if (currentInputMode === 'pdf' && !selectedFile && !titleInput) {
    showToast('Please select a syllabus PDF or enter a title!');
    return;
  }
  if (currentInputMode === 'text' && !rawText && !titleInput) {
    showToast('Please paste syllabus text or enter a title!');
    return;
  }
 
  const btn = document.getElementById('btn-generate');
  const originalHtml = btn.innerHTML;
  btn.disabled = true;
  btn.innerHTML = `
    <i data-lucide="loader" class="spin" style="width:18px; height:18px;"></i>
    <span>Extracting Concepts & Building DAG...</span>
  `;
  if (window.lucide) lucide.createIcons();
 
  setTimeout(() => {
    btn.disabled = false;
    btn.innerHTML = originalHtml;
    if (window.lucide) lucide.createIcons();
 
    const title = titleInput || (selectedFile ? selectedFile.name.replace(/\.[^/.]+$/, "") : 'Parsed Custom Syllabus');
    
    // Generate dynamic mock DAG
    const customSyllabus = {
      id: 'custom-' + Date.now(),
      title: title,
      category: 'CUSTOM',
      categoryClass: 'cyan',
      desc: 'Extracted concept topology with prerequisite gap analysis.',
      nodeCount: 5,
      nodes: [
        { id: 'k1', label: 'Foundational Concepts', depth: 'Level 1', type: 'mastered', desc: 'Core principles and definitions.' },
        { id: 'k2', label: 'Intermediate Architecture', depth: 'Level 2', type: 'mastered', desc: 'Structural components and interface design.' },
        { id: 'k3', label: 'Advanced Implementation', depth: 'Level 3', type: 'active', desc: 'Deep implementation patterns.' },
        { id: 'k4', label: 'Prerequisite Gap Node', depth: 'Level 3', type: 'gap', desc: 'Detected gap requiring diagnostic review.' },
        { id: 'k5', label: 'Capstone Integration', depth: 'Level 4', type: 'locked', desc: 'Full system synthesis and deployment.' }
      ],
      edges: [
        { from: 'k1', to: 'k2' },
        { from: 'k2', to: 'k3' },
        { from: 'k2', to: 'k4' },
        { from: 'k3', to: 'k5' },
        { from: 'k4', to: 'k5' }
      ],
      quiz: {
        question: `Diagnostic check for ${title}: What is the primary prerequisite for Capstone Integration?`,
        options: [
          { text: 'A. Resolving the identified Prerequisite Gap Node in Level 3', correct: true },
          { text: 'B. Skipping directly to final exam', correct: false },
          { text: 'C. Re-installing the operating system', correct: false }
        ],
        explanation: 'Dependency analysis shows Level 4 Capstone depends directly on completing the Prerequisite Gap Node.'
      }
    };
 
    activeSyllabiLibrary.unshift({
      id: customSyllabus.id,
      title: customSyllabus.title,
      category: customSyllabus.category,
      categoryClass: customSyllabus.categoryClass,
      desc: customSyllabus.desc,
      nodeCount: customSyllabus.nodeCount,
      parsedAt: 'Just now',
      data: customSyllabus
    });
 
    saveLibraryToStorage();
    renderLibraryUI();
    currentSyllabusData = customSyllabus;
    renderDAG(customSyllabus);
    openRoadmapModal();
    showToast('Successfully generated adaptive roadmap!');
  }, 1200);
}
 
// Render SVG Directed Acyclic Graph (DAG)
function renderDAG(syllabusData) {
  const svg = document.getElementById('dag-svg-canvas');
  document.getElementById('modal-roadmap-title').textContent = `${syllabusData.title} — Dependency DAG`;
 
  // Clear existing nodes/edges except defs
  const defs = svg.querySelector('defs').outerHTML;
  svg.innerHTML = defs;
 
  const nodes = syllabusData.nodes;
  const edges = syllabusData.edges;
 
  // Calculate coordinates for nodes
  const width = svg.clientWidth || 900;
  const height = 440;
  
  // Arrange nodes horizontally by depth / levels
  const nodeCoords = {};
  const totalNodes = nodes.length;
 
  nodes.forEach((node, idx) => {
    // Simple spatial layout
    const col = idx % 3;
    const row = Math.floor(idx / 3);
    const x = 160 + col * 280;
    const y = 100 + row * 180;
    nodeCoords[node.id] = { x, y, width: 220, height: 75 };
  });
 
  // Render Edges
  edges.forEach(edge => {
    const src = nodeCoords[edge.from];
    const target = nodeCoords[edge.to];
    if (src && target) {
      const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
      
      const x1 = src.x + src.width / 2;
      const y1 = src.y + src.height / 2;
      const x2 = target.x - target.width / 2;
      const y2 = target.y + target.height / 2;
 
      const controlX1 = x1 + 80;
      const controlX2 = x2 - 80;
 
      const d = `M ${x1} ${y1} C ${controlX1} ${y1}, ${controlX2} ${y2}, ${x2} ${y2}`;
      
      path.setAttribute("d", d);
      path.setAttribute("class", "dag-edge");
      path.setAttribute("marker-end", "url(#arrowhead)");
      svg.appendChild(path);
    }
  });
 
  // Render Nodes
  nodes.forEach(node => {
    const coords = nodeCoords[node.id];
    const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
    g.setAttribute("class", "dag-node");
    g.onclick = () => selectDAGNode(node, syllabusData);
 
    const rect = document.createElementNS("http://www.w3.org/2000/svg", "rect");
    rect.setAttribute("x", coords.x - coords.width / 2);
    rect.setAttribute("y", coords.y);
    rect.setAttribute("width", coords.width);
    rect.setAttribute("height", coords.height);
    rect.setAttribute("class", `dag-node-bg ${node.type}`);
 
    const textLabel = document.createElementNS("http://www.w3.org/2000/svg", "text");
    textLabel.setAttribute("x", coords.x);
    textLabel.setAttribute("y", coords.y + 32);
    textLabel.setAttribute("class", "dag-node-text");
    textLabel.textContent = node.label;
 
    const textDepth = document.createElementNS("http://www.w3.org/2000/svg", "text");
    textDepth.setAttribute("x", coords.x);
    textDepth.setAttribute("y", coords.y + 54);
    textDepth.setAttribute("font-size", "11px");
    textDepth.setAttribute("fill", node.type === 'gap' ? '#f43f5e' : (node.type === 'mastered' ? '#10b981' : '#22d3ee'));
    textDepth.setAttribute("text-anchor", "middle");
    textDepth.setAttribute("font-weight", "700");
    textDepth.textContent = `${node.depth.toUpperCase()} • ${node.type.toUpperCase()}`;
 
    g.appendChild(rect);
    g.appendChild(textLabel);
    g.appendChild(textDepth);
    svg.appendChild(g);
  });
}
 
function selectDAGNode(node, syllabus) {
  const box = document.getElementById('node-detail-box');
  box.style.display = 'block';
  document.getElementById('detail-node-name').textContent = node.label;
  document.getElementById('detail-node-desc').textContent = node.desc;
  document.getElementById('detail-node-prereqs').textContent = node.type === 'gap' ? 'Prerequisite Gap Detected!' : 'Satisfied';
  document.getElementById('detail-node-depth').textContent = node.depth;
}
 
// Modal Toggle Handlers
function openRoadmapModal() {
  document.getElementById('roadmap-modal').classList.add('active');
  // Render whatever syllabus is currently active; fall back to a preset default only if nothing has been loaded yet
  const current = currentSyllabusData || PRESET_SYLLABI[activePresetId] || PRESET_SYLLABI.dsa;
  currentSyllabusData = current;
  renderDAG(current);
}
 
function closeRoadmapModal() {
  document.getElementById('roadmap-modal').classList.remove('active');
}
 
function openQuizModal() {
  const modal = document.getElementById('quiz-modal');
  modal.classList.add('active');
  
  const currentSyllabus = currentSyllabusData || PRESET_SYLLABI[activePresetId] || PRESET_SYLLABI.dsa;
  const quiz = currentSyllabus.quiz;
 
  document.getElementById('quiz-title').textContent = `${currentSyllabus.title} — Gap Diagnostic`;
  document.getElementById('quiz-question-text').textContent = quiz.question;
 
  const optionsContainer = document.getElementById('quiz-options-list');
  optionsContainer.innerHTML = '';
 
  const feedback = document.getElementById('quiz-feedback');
  feedback.style.display = 'none';
 
  quiz.options.forEach(opt => {
    const btn = document.createElement('button');
    btn.className = 'quiz-option-btn';
    btn.innerHTML = `<span>${opt.text}</span>`;
    btn.onclick = () => {
      optionsContainer.querySelectorAll('.quiz-option-btn').forEach(b => {
        b.disabled = true;
        b.style.pointerEvents = 'none';
      });
      if (opt.correct) {
        btn.classList.add('selected-correct');
        feedback.style.display = 'block';
        feedback.style.background = 'rgba(16, 185, 129, 0.15)';
        feedback.style.border = '1px solid #10b981';
        feedback.style.color = '#34d399';
        feedback.innerHTML = `<strong>✓ Correct!</strong> ${quiz.explanation}`;
        showToast('Prerequisite verified! Concept marked as Mastered.');
      } else {
        btn.classList.add('selected-wrong');
        feedback.style.display = 'block';
        feedback.style.background = 'rgba(244, 63, 94, 0.15)';
        feedback.style.border = '1px solid #f43f5e';
        feedback.style.color = '#fb7185';
        feedback.innerHTML = `<strong>⚠️ Gap Detected!</strong> ${quiz.explanation}`;
        showToast('Prerequisite gap flagged in DAG topology.');
      }
    };
    optionsContainer.appendChild(btn);
  });
}
 
function closeQuizModal() {
  document.getElementById('quiz-modal').classList.remove('active');
}
 
function openSettingsModal() {
  document.getElementById('settings-modal').classList.add('active');
}
 
function closeSettingsModal() {
  document.getElementById('settings-modal').classList.remove('active');
}
 
// Library Persistence & UI Rendering
function loadStoredLibrary() {
  try {
    const data = localStorage.getItem('pathai_library');
    if (data) {
      activeSyllabiLibrary = JSON.parse(data);
    }
  } catch (e) {
    activeSyllabiLibrary = [];
  }
}
 
function saveLibraryToStorage() {
  try {
    localStorage.setItem('pathai_library', JSON.stringify(activeSyllabiLibrary));
  } catch (e) {}
}
 
function renderLibraryUI() {
  const emptyState = document.getElementById('library-empty-state');
  const grid = document.getElementById('library-grid');
  const countBadge = document.getElementById('library-count-badge');
 
  if (activeSyllabiLibrary.length === 0) {
    emptyState.style.display = 'block';
    grid.style.display = 'none';
    countBadge.style.display = 'none';
    return;
  }
 
  emptyState.style.display = 'none';
  grid.style.display = 'grid';
  countBadge.style.display = 'inline-block';
  countBadge.textContent = `${activeSyllabiLibrary.length} LOADED`;
 
  grid.innerHTML = '';
 
  activeSyllabiLibrary.forEach(item => {
    const card = document.createElement('div');
    card.className = 'library-card';
    card.innerHTML = `
      <div>
        <div class="library-card-header">
          <span class="pill-tag ${item.categoryClass || 'cyan'}">${item.category || 'SYLLABUS'}</span>
          <span style="font-size: 0.7rem; color: var(--text-muted);">${item.parsedAt}</span>
        </div>
        <h3 class="library-card-title" style="margin-top: 8px;">${item.title}</h3>
        <p class="sample-desc" style="margin-top: 4px;">${item.desc}</p>
        <div class="library-card-meta">
          <span>🎯 ${item.nodeCount || 6} Concepts</span>
          <span>⚡ DAG Status: Ready</span>
        </div>
      </div>
      <div class="library-actions">
        <button class="btn-secondary" onclick="viewLibraryDAG('${item.id}')">
          <i data-lucide="git-fork" style="width:14px; height:14px;"></i>
          <span>View DAG</span>
        </button>
        <button class="btn-secondary" onclick="removeLibraryItem('${item.id}')" title="Delete">
          <i data-lucide="trash-2" style="width:14px; height:14px; color:#f43f5e;"></i>
        </button>
      </div>
    `;
    grid.appendChild(card);
  });
 
  if (window.lucide) lucide.createIcons();
}
 
function viewLibraryDAG(itemId) {
  const found = activeSyllabiLibrary.find(i => i.id === itemId);
  if (found && found.data) {
    currentSyllabusData = found.data;
    if (PRESET_SYLLABI[itemId]) {
      activePresetId = itemId; // keep preset-based fallbacks in sync too
    }
    renderDAG(found.data);
    openRoadmapModal();
  }
}
 
function removeLibraryItem(itemId) {
  activeSyllabiLibrary = activeSyllabiLibrary.filter(i => i.id !== itemId);
  saveLibraryToStorage();
  renderLibraryUI();
  showToast('Removed syllabus from library.');
}
 
// Toast Helper
function showToast(msg) {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.innerHTML = `
    <i data-lucide="info" style="width:16px; height:16px; color:var(--cyan-primary);"></i>
    <span>${msg}</span>
  `;
  container.appendChild(toast);
  if (window.lucide) lucide.createIcons();
 
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(10px)';
    toast.style.transition = 'all 0.3s ease';
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}