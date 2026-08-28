// CONQUEXT Frontend Application State & Controller

let repositories = [];
let currentRepoId = '';
let items = [];
let guardrails = [];
let selectedCategory = 'all';
let searchQuery = '';
let selectedModels = ['gpt-4o', 'claude-3-5-sonnet', 'gemini-1-5-pro'];
const API_BASE = window.location.protocol === 'file:' ? 'http://localhost:3000' : '';

function apiUrl(path) {
  return `${API_BASE}${path}`;
}

document.addEventListener('DOMContentLoaded', () => {
  setupNavigation();
  setupEventListeners();
  loadRepositories();
});

// Navigation & Tabs
function setupNavigation() {
  const navBtns = document.querySelectorAll('.nav-btn');
  const tabContents = document.querySelectorAll('.tab-content');

  navBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetTab = btn.getAttribute('data-tab');

      navBtns.forEach((b) => {
        b.classList.remove('bg-indigo-600', 'text-white', 'shadow-md', 'shadow-indigo-500/20');
        b.classList.add('text-slate-400', 'hover:text-slate-200', 'hover:bg-slate-800');
      });

      btn.classList.add('bg-indigo-600', 'text-white', 'shadow-md', 'shadow-indigo-500/20');
      btn.classList.remove('text-slate-400', 'hover:text-slate-200', 'hover:bg-slate-800');

      tabContents.forEach((tc) => tc.classList.add('hidden'));
      const activeContent = document.getElementById(`tab-${targetTab}`);
      if (activeContent) activeContent.classList.remove('hidden');
    });
  });
}

// Global Event Listeners
function setupEventListeners() {
  // Repo Select
  const repoSelect = document.getElementById('repo-select');
  if (repoSelect) {
    repoSelect.addEventListener('change', (e) => {
      currentRepoId = e.target.value;
      loadRepoData();
    });
  }

  // Category Filter Buttons
  const catBtns = document.querySelectorAll('.cat-btn');
  catBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      catBtns.forEach((b) => {
        b.classList.remove('bg-indigo-600/30', 'text-indigo-300', 'border-indigo-500/50');
        b.classList.add('bg-slate-800', 'text-slate-400', 'border-slate-700');
      });
      btn.classList.add('bg-indigo-600/30', 'text-indigo-300', 'border-indigo-500/50');
      btn.classList.remove('bg-slate-800', 'text-slate-400', 'border-slate-700');

      selectedCategory = btn.getAttribute('data-cat') || 'all';
      renderItems();
    });
  });

  // Search Input
  const searchInput = document.getElementById('item-search-input');
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      searchQuery = e.target.value.toLowerCase();
      renderItems();
    });
  }

  // Modals Open/Close
  document.getElementById('btn-open-create-item')?.addEventListener('click', () => {
    document.getElementById('form-context-item')?.reset();
    document.getElementById('form-item-id').value = '';
    document.getElementById('modal-item-title-text').innerText = 'Create Context Item';
    document.getElementById('modal-item')?.classList.remove('hidden');
  });

  document.getElementById('btn-close-modal-item')?.addEventListener('click', () => {
    document.getElementById('modal-item')?.classList.add('hidden');
  });

  document.getElementById('btn-open-create-guardrail')?.addEventListener('click', () => {
    document.getElementById('form-guardrail')?.reset();
    document.getElementById('modal-guardrail')?.classList.remove('hidden');
  });

  document.getElementById('btn-close-modal-guardrail')?.addEventListener('click', () => {
    document.getElementById('modal-guardrail')?.classList.add('hidden');
  });

  // Form Submissions
  document.getElementById('form-context-item')?.addEventListener('submit', handleSaveItem);
  document.getElementById('form-guardrail')?.addEventListener('submit', handleSaveGuardrail);

  // Model Toggle Buttons in Playground
  const modelBtns = document.querySelectorAll('.model-toggle-btn');
  modelBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const modelId = btn.getAttribute('data-model');
      if (selectedModels.includes(modelId)) {
        if (selectedModels.length > 1) {
          selectedModels = selectedModels.filter((m) => m !== modelId);
          btn.classList.remove('bg-indigo-600/30', 'border-indigo-500', 'text-indigo-200');
          btn.classList.add('bg-slate-900', 'border-slate-700', 'text-slate-400');
        }
      } else {
        selectedModels.push(modelId);
        btn.classList.add('bg-indigo-600/30', 'border-indigo-500', 'text-indigo-200');
        btn.classList.remove('bg-slate-900', 'border-slate-700', 'text-slate-400');
      }
    });
  });

  // Playground Prompt Submission
  document.getElementById('playground-form')?.addEventListener('submit', handlePlaygroundSubmit);

  // Copy buttons
  document.getElementById('btn-copy-mcp')?.addEventListener('click', async () => {
    const code = document.getElementById('mcp-config-code')?.innerText || '';
    await copyToClipboard(code, 'MCP Configuration JSON copied to clipboard!');
  });

  document.getElementById('btn-copy-python')?.addEventListener('click', async () => {
    const code = document.getElementById('python-snippet-code')?.innerText || '';
    await copyToClipboard(code, 'Python SDK integration snippet copied to clipboard!');
  });
}

async function copyToClipboard(text, successMessage) {
  if (!text) {
    alert('There is no generated content to copy yet.');
    return;
  }

  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
    } else {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      const copied = document.execCommand('copy');
      textarea.remove();
      if (!copied) throw new Error('Clipboard fallback failed');
    }
    alert(successMessage);
  } catch (err) {
    console.error('Failed to copy text', err);
    alert('Copy failed. Open the app at http://localhost:3000 and try again.');
  }
}

// Data Fetching & Rendering
async function loadRepositories() {
  try {
    const res = await fetch(apiUrl('/api/repositories'));
    if (res.ok) {
      repositories = await res.json();
      const repoSelect = document.getElementById('repo-select');
      if (repoSelect) {
        repoSelect.innerHTML = repositories
          .map(
            (r) => `<option value="${r.id}">${r.name} ${r.isDefault ? '(Default)' : ''}</option>`
          )
          .join('');
      }
      if (repositories.length > 0) {
        const def = repositories.find((r) => r.isDefault) || repositories[0];
        currentRepoId = def.id;
        loadRepoData();
      }
    }
  } catch (err) {
    console.error('Failed to load repositories', err);
  }
}

async function loadRepoData() {
  if (!currentRepoId) return;
  await Promise.all([fetchItems(), fetchGuardrails(), fetchCompiledStats()]);
}

async function fetchItems() {
  try {
    const res = await fetch(apiUrl(`/api/context-items?repositoryId=${currentRepoId}`));
    if (res.ok) {
      items = await res.json();
      renderItems();
    }
  } catch (err) {
    console.error('Error fetching items', err);
  }
}

async function fetchGuardrails() {
  try {
    const res = await fetch(apiUrl(`/api/guardrails?repositoryId=${currentRepoId}`));
    if (res.ok) {
      guardrails = await res.json();
      renderGuardrails();
    }
  } catch (err) {
    console.error('Error fetching guardrails', err);
  }
}

async function fetchCompiledStats() {
  try {
    const res = await fetch(apiUrl('/api/compile'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ repositoryId: currentRepoId })
    });
    if (res.ok) {
      const data = await res.json();
      document.getElementById('stat-items').innerText = data.stats.totalItemsIncluded;
      document.getElementById('stat-guardrails').innerText = data.stats.totalGuardrailsIncluded;
      document.getElementById('stat-tokens').innerText = data.stats.estimatedTokenCount;

      // Update Integrations view code blocks
      document.getElementById('mcp-config-code').innerText = JSON.stringify(data.mcpServerConfig, null, 2);
      document.getElementById('python-snippet-code').innerText =
`import requests

CONQUEXT_URL = "http://localhost:3001/api/compile"
payload = {"repositoryId": "${currentRepoId}"}

# Synchronize central business context
response = requests.post(CONQUEXT_URL, json=payload).json()
system_prompt = response["promptFormats"]["openaiSystemMessage"]

print("CONQUEXT Baseline Context Synchronized successfully.")`;
    }
  } catch (err) {
    console.error('Error fetching stats', err);
  }
}

// Render Context Items Grid
function renderItems() {
  const container = document.getElementById('items-grid');
  if (!container) return;

  const filtered = items.filter((item) => {
    const matchCat = selectedCategory === 'all' || item.category === selectedCategory;
    const matchSearch =
      item.title.toLowerCase().includes(searchQuery) ||
      item.content.toLowerCase().includes(searchQuery) ||
      item.tags.some((t) => t.toLowerCase().includes(searchQuery));
    return matchCat && matchSearch;
  });

  if (filtered.length === 0) {
    container.innerHTML = `<div class="col-span-full bg-slate-900 border border-slate-800 rounded-xl p-8 text-center text-slate-500 text-sm">No context items match the current filter.</div>`;
    return;
  }

  container.innerHTML = filtered
    .map((item) => {
      const iconMap = {
        document: 'fa-file-lines text-blue-400',
        customer_data: 'fa-users text-emerald-400',
        api_spec: 'fa-code text-purple-400',
        workflow: 'fa-diagram-project text-amber-400',
        guardrail: 'fa-shield-halved text-rose-400'
      };
      const iconClass = iconMap[item.category] || 'fa-box text-slate-400';

      return `
        <div class="bg-slate-800/60 rounded-xl border ${
          item.enabled ? 'border-slate-700/80 hover:border-slate-600' : 'border-slate-800 opacity-60'
        } p-5 flex flex-col justify-between transition-all">
          <div>
            <div class="flex items-start justify-between gap-2 mb-2">
              <div class="flex items-center gap-2">
                <i class="fa-solid ${iconClass}"></i>
                <h3 class="font-semibold text-slate-100 text-base">${escapeHtml(item.title)}</h3>
              </div>
              <div class="flex items-center gap-2">
                <span class="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded bg-slate-700 text-slate-300 border border-slate-600 font-mono">
                  P${item.priority} • v${item.version}
                </span>
                <button onclick="toggleItem('${item.id}', ${!item.enabled})" class="text-xs ${
        item.enabled ? 'text-emerald-400' : 'text-slate-500'
      }">
                  <i class="fa-solid fa-power-off"></i>
                </button>
              </div>
            </div>

            <pre class="text-slate-300 text-xs bg-slate-900/80 p-3 rounded-lg border border-slate-800 overflow-x-auto font-mono whitespace-pre-wrap leading-relaxed max-h-36 mb-3">${escapeHtml(
              item.content
            )}</pre>
          </div>

          <div class="flex items-center justify-between pt-2 border-t border-slate-700/50">
            <div class="flex items-center gap-1.5 flex-wrap">
              <i class="fa-solid fa-tag text-[10px] text-slate-500"></i>
              ${item.tags
                .map(
                  (t) =>
                    `<span class="text-[11px] bg-slate-700/50 text-slate-300 px-2 py-0.5 rounded border border-slate-600/50">#${escapeHtml(
                      t
                    )}</span>`
                )
                .join('')}
            </div>

            <div class="flex items-center space-x-2">
              <button onclick="editItem('${item.id}')" class="p-1 text-slate-400 hover:text-indigo-400 transition-colors">
                <i class="fa-solid fa-pen"></i>
              </button>
              <button onclick="deleteItem('${item.id}')" class="p-1 text-slate-400 hover:text-rose-400 transition-colors">
                <i class="fa-solid fa-trash"></i>
              </button>
            </div>
          </div>
        </div>
      `;
    })
    .join('');
}

// Render Guardrails
function renderGuardrails() {
  const container = document.getElementById('guardrails-list');
  if (!container) return;

  if (guardrails.length === 0) {
    container.innerHTML = `<div class="bg-slate-900 border border-slate-800 rounded-xl p-8 text-center text-slate-500 text-sm">No guardrail directives defined yet.</div>`;
    return;
  }

  container.innerHTML = guardrails
    .map((g) => {
      const typeBadges = {
        security: '<span class="bg-rose-500/20 text-rose-300 border border-rose-500/30 text-xs px-2.5 py-0.5 rounded font-mono uppercase">Security & PII</span>',
        prohibition: '<span class="bg-amber-500/20 text-amber-300 border border-amber-500/30 text-xs px-2.5 py-0.5 rounded font-mono uppercase">Prohibition</span>',
        tone: '<span class="bg-blue-500/20 text-blue-300 border border-blue-500/30 text-xs px-2.5 py-0.5 rounded font-mono uppercase">Tone & Brand</span>',
        formatting: '<span class="bg-purple-500/20 text-purple-300 border border-purple-500/30 text-xs px-2.5 py-0.5 rounded font-mono uppercase">Formatting</span>'
      };

      return `
        <div class="bg-slate-800/60 rounded-xl border ${
          g.enabled ? 'border-slate-700' : 'border-slate-800 opacity-50'
        } p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 transition-all">
          <div class="space-y-2 max-w-3xl">
            <div class="flex items-center space-x-3">
              ${typeBadges[g.type] || ''}
              <h3 class="font-semibold text-white text-base">${escapeHtml(g.name)}</h3>
            </div>
            <p class="text-slate-300 text-sm font-mono bg-slate-900/80 p-3 rounded-lg border border-slate-800">
              ${escapeHtml(g.rule)}
            </p>
          </div>

          <div class="flex items-center space-x-4 self-end md:self-center">
            <button onclick="toggleGuardrail('${g.id}')" class="px-3 py-1 rounded-lg text-xs font-medium border ${
        g.enabled ? 'bg-emerald-600/20 border-emerald-500/40 text-emerald-300' : 'bg-slate-800 border-slate-700 text-slate-400'
      }">
              ${g.enabled ? 'Active' : 'Disabled'}
            </button>
            <button onclick="deleteGuardrail('${g.id}')" class="p-1.5 text-slate-400 hover:text-rose-400 transition-colors">
              <i class="fa-solid fa-trash"></i>
            </button>
          </div>
        </div>
      `;
    })
    .join('');
}

// Item Actions
async function handleSaveItem(e) {
  e.preventDefault();
  const submitButton = e.currentTarget.querySelector('button[type="submit"]');
  const id = document.getElementById('form-item-id').value;
  const title = document.getElementById('form-item-title').value.trim();
  const category = document.getElementById('form-item-category').value;
  const priority = parseInt(document.getElementById('form-item-priority').value, 10);
  const content = document.getElementById('form-item-content').value.trim();
  const tagsStr = document.getElementById('form-item-tags').value;
  const tags = tagsStr.split(',').map((t) => t.trim()).filter(Boolean);
  const repositoryId = currentRepoId || document.getElementById('repo-select').value;

  if (!title || !content) {
    alert('Please enter both a title and content.');
    return;
  }
  if (!repositoryId) {
    alert('Please wait for the repositories to finish loading, then try again.');
    return;
  }

  const payload = { repositoryId, title, category, priority, content, tags, enabled: true };
  const url = id ? apiUrl(`/api/context-items/${id}`) : apiUrl('/api/context-items');
  const method = id ? 'PUT' : 'POST';

  if (submitButton) submitButton.disabled = true;
  try {
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (!res.ok) {
      const error = await res.json().catch(() => ({}));
      throw new Error(error.error || `Request failed (${res.status})`);
    }

    document.getElementById('modal-item').classList.add('hidden');
    await loadRepoData();
  } catch (err) {
    console.error('Error saving context item', err);
    alert(`Could not save context item: ${err.message}`);
  } finally {
    if (submitButton) submitButton.disabled = false;
  }
}

async function toggleItem(id, enabled) {
  await fetch(apiUrl(`/api/context-items/${id}`), {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ enabled })
  });
  loadRepoData();
}

async function deleteItem(id) {
  if (!confirm('Delete this context item?')) return;
  await fetch(apiUrl(`/api/context-items/${id}`), { method: 'DELETE' });
  loadRepoData();
}

function editItem(id) {
  const item = items.find((i) => i.id === id);
  if (!item) return;

  document.getElementById('form-item-id').value = item.id;
  document.getElementById('form-item-title').value = item.title;
  document.getElementById('form-item-category').value = item.category;
  document.getElementById('form-item-priority').value = item.priority;
  document.getElementById('form-item-content').value = item.content;
  document.getElementById('form-item-tags').value = item.tags.join(', ');
  document.getElementById('modal-item-title-text').innerText = 'Edit Context Item';

  document.getElementById('modal-item').classList.remove('hidden');
}

// Guardrail Actions
async function handleSaveGuardrail(e) {
  e.preventDefault();
  const name = document.getElementById('form-guardrail-name').value;
  const type = document.getElementById('form-guardrail-type').value;
  const rule = document.getElementById('form-guardrail-rule').value;

  const res = await fetch(apiUrl('/api/guardrails'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ repositoryId: currentRepoId, name, type, rule, enabled: true })
  });

  if (res.ok) {
    document.getElementById('modal-guardrail').classList.add('hidden');
    loadRepoData();
  }
}

async function toggleGuardrail(id) {
  await fetch(apiUrl(`/api/guardrails/${id}/toggle`), { method: 'PATCH' });
  loadRepoData();
}

async function deleteGuardrail(id) {
  if (!confirm('Delete this guardrail directive?')) return;
  await fetch(apiUrl(`/api/guardrails/${id}`), { method: 'DELETE' });
  loadRepoData();
}

// Playground Multi-Model Prompt Execution
async function handlePlaygroundSubmit(e) {
  e.preventDefault();
  const promptInput = document.getElementById('playground-prompt');
  const prompt = promptInput.value.trim();
  if (!prompt) return;

  const container = document.getElementById('playground-results-container');
  container.innerHTML = `
    <div class="bg-slate-800/40 rounded-xl border border-slate-700/50 p-12 text-center space-y-3">
      <i class="fa-solid fa-wand-magic-sparkles text-2xl text-indigo-400 animate-spin"></i>
      <p class="text-slate-300 font-medium text-sm">Compiling CONQUEXT Context & Synchronizing Models...</p>
    </div>
  `;

  try {
    const modelResults = await Promise.all(
      selectedModels.map(async (model) => {
        const res = await fetch(apiUrl('/api/chat'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ model, prompt, repositoryId: currentRepoId })
        });
        return res.ok ? await res.json() : null;
      })
    );

    renderPlaygroundResults(modelResults.filter(Boolean));
  } catch (err) {
    console.error('Error executing playground prompt', err);
    container.innerHTML = `<div class="text-rose-400 text-sm">Error executing cross-model chat.</div>`;
  }
}

function renderPlaygroundResults(results) {
  const container = document.getElementById('playground-results-container');
  if (!container || results.length === 0) return;

  container.innerHTML = `
    <div class="grid grid-cols-1 lg:grid-cols-${Math.min(results.length, 3)} gap-4">
      ${results
        .map(
          (res) => `
        <div class="bg-slate-800/60 rounded-xl border border-slate-700 p-5 space-y-3 flex flex-col justify-between">
          <div>
            <div class="flex items-center justify-between border-b border-slate-700 pb-2 mb-3">
              <span class="font-bold text-white text-sm flex items-center gap-2">
                <i class="fa-solid fa-robot text-indigo-400"></i> ${escapeHtml(res.model)}
              </span>
              <span class="text-[11px] bg-slate-900 text-slate-400 px-2 py-0.5 rounded font-mono">
                ${res.latencyMs}ms
              </span>
            </div>

            <div class="bg-slate-900 p-4 rounded-xl border border-slate-800 text-slate-200 text-xs whitespace-pre-wrap font-sans leading-relaxed mb-3">
              ${escapeHtml(res.response)}
            </div>
          </div>

          <div class="bg-slate-900/60 p-3 rounded-lg border border-slate-800 text-[10px] font-mono text-slate-400 space-y-1">
            <div>Provider: <strong>${escapeHtml(res.provider)}</strong></div>
            <div>Context Tokens: ${res.tokenUsage.contextTokens}</div>
            <div>Total Tokens: ${res.tokenUsage.totalTokens}</div>
          </div>
        </div>
      `
        )
        .join('')}
    </div>
  `;
}

// Helper: Escape HTML string
function escapeHtml(str) {
  if (!str) return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
