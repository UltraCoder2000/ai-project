import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(__dirname));

// In-Memory CONQUEXT Business Knowledge Store
class ConquextStore {
  constructor() {
    this.seedDefaults();
  }

  seedDefaults() {
    const defaultRepoId = 'repo-acme-core';

    this.repositories = [
      {
        id: defaultRepoId,
        name: 'Acme Logistics Enterprise Core Context',
        description: 'Centralized business repository containing product specs, customer SLA tiers, and prompt guardrails.',
        isDefault: true,
        createdAt: new Date().toISOString()
      },
      {
        id: 'repo-fintech-sec',
        name: 'FinTech Compliance & API Rules',
        description: 'Context layer for financial API specs, compliance directives, and agent execution bounds.',
        isDefault: false,
        createdAt: new Date().toISOString()
      }
    ];

    this.items = [
      {
        id: 'item-1',
        repositoryId: defaultRepoId,
        title: 'Acme Logistics Brand & Core Overview',
        category: 'document',
        content: `Acme Corp provides automated logistics and AI route optimization tools.
Key Value Props: Real-time tracking, AI route optimization, zero-downtime integration.
Brand Tone: Professional, authoritative, concise, and direct. Avoid jargon.`,
        tags: ['brand', 'overview', 'core'],
        priority: 1,
        enabled: true,
        version: 2,
        updatedAt: new Date().toISOString()
      },
      {
        id: 'item-2',
        repositoryId: defaultRepoId,
        title: 'Enterprise Customer SLA Tiers & Pricing Specs',
        category: 'customer_data',
        content: `Tier 1 (Enterprise): 99.99% uptime guarantee, 15-minute response SLA, dedicated TAM.
Tier 2 (Pro): 99.9% uptime, 4-hour SLA.
Tier 3 (Starter): Community support, 24-hour response SLA.
Pricing policy: Custom invoicing for Enterprise; credit card auto-billing for Pro/Starter.`,
        tags: ['customer', 'sla', 'pricing'],
        priority: 2,
        enabled: true,
        version: 1,
        updatedAt: new Date().toISOString()
      },
      {
        id: 'item-3',
        repositoryId: defaultRepoId,
        title: 'Shipment Tracking API Endpoint Spec',
        category: 'api_spec',
        content: `POST /api/v2/shipments/track
Headers: Authorization: Bearer <token>, X-Acme-OrgId: <id>
Payload: { "trackingNumber": string, "carrier": "FEDEX" | "UPS" | "DHL" }
Response: { "status": "IN_TRANSIT", "eta": "2025-03-01T14:00:00Z", "coordinates": { "lat": 37.7749, "lng": -122.4194 } }`,
        tags: ['api', 'tracking', 'developer'],
        priority: 3,
        enabled: true,
        version: 3,
        updatedAt: new Date().toISOString()
      },
      {
        id: 'item-4',
        repositoryId: defaultRepoId,
        title: 'Refund & Incident Escalation Workflow',
        category: 'workflow',
        content: `Step 1: Validate customer org ID against Active Directory / Salesforce CRM.
Step 2: Check if incident refund request is under $5,000 threshold.
Step 3: If under $5k and SLA breach confirmed, trigger auto-credit via Payment Microservice.
Step 4: If over $5k, route ticket to Finance Lead via Slack webhook #finance-approvals.`,
        tags: ['workflow', 'refunds', 'support'],
        priority: 2,
        enabled: true,
        version: 1,
        updatedAt: new Date().toISOString()
      }
    ];

    this.guardrails = [
      {
        id: 'guard-1',
        repositoryId: defaultRepoId,
        name: 'PII & Security Redaction',
        type: 'security',
        rule: 'Never expose API raw bearer tokens, internal database connection strings, or customer PII. Redact with [REDACTED].',
        enabled: true
      },
      {
        id: 'guard-2',
        repositoryId: defaultRepoId,
        name: 'Single Source of Truth Enforcement',
        type: 'prohibition',
        rule: 'Do not speculate or extrapolate business policies beyond the explicitly provided CONQUEXT context layer.',
        enabled: true
      },
      {
        id: 'guard-3',
        repositoryId: defaultRepoId,
        name: 'Markdown Formatting',
        type: 'formatting',
        rule: 'Structure technical answers with clean markdown headings, bullet points, and code blocks with syntax highlighting.',
        enabled: true
      }
    ];
  }

  getRepositories() { return this.repositories; }
  getRepositoryById(id) { return this.repositories.find(r => r.id === id); }

  getItems(repoId) {
    return repoId ? this.items.filter(i => i.repositoryId === repoId) : this.items;
  }
  createItem(itemData) {
    const newItem = { ...itemData, id: `item-${Date.now()}`, version: 1, updatedAt: new Date().toISOString() };
    this.items.push(newItem);
    return newItem;
  }
  updateItem(id, updates) {
    const idx = this.items.findIndex(i => i.id === id);
    if (idx === -1) return null;
    this.items[idx] = { ...this.items[idx], ...updates, updatedAt: new Date().toISOString() };
    return this.items[idx];
  }
  deleteItem(id) {
    const idx = this.items.findIndex(i => i.id === id);
    if (idx === -1) return false;
    this.items.splice(idx, 1);
    return true;
  }

  getGuardrails(repoId) {
    return repoId ? this.guardrails.filter(g => g.repositoryId === repoId) : this.guardrails;
  }
  createGuardrail(data) {
    const g = { ...data, id: `guard-${Date.now()}` };
    this.guardrails.push(g);
    return g;
  }
  toggleGuardrail(id) {
    const g = this.guardrails.find(r => r.id === id);
    if (g) g.enabled = !g.enabled;
    return g;
  }
  deleteGuardrail(id) {
    const idx = this.guardrails.findIndex(r => r.id === id);
    if (idx === -1) return false;
    this.guardrails.splice(idx, 1);
    return true;
  }
}

const store = new ConquextStore();

// CONQUEXT Context Compiler
function compileContext(repositoryId) {
  const repos = store.getRepositories();
  const repo = repositoryId ? store.getRepositoryById(repositoryId) || repos[0] : repos.find(r => r.isDefault) || repos[0];
  const items = store.getItems(repo.id).filter(i => i.enabled);
  items.sort((a, b) => a.priority - b.priority);

  const guardrails = store.getGuardrails(repo.id).filter(g => g.enabled);

  let text = `=== CONQUEXT SHARED CONTEXT LAYER ===\nRepository: ${repo.name}\nDescription: ${repo.description}\n\n`;

  if (guardrails.length > 0) {
    text += `[SYSTEM GUARDRAILS & GOVERNANCE]\n`;
    guardrails.forEach((g, idx) => {
      text += `${idx + 1}. [${g.type.toUpperCase()}] ${g.name}: ${g.rule}\n`;
    });
    text += `\n`;
  }

  text += `[BUSINESS KNOWLEDGE & WORKFLOWS]\n`;
  items.forEach(item => {
    text += `--- Title: ${item.title} (Category: ${item.category}, v${item.version}) ---\n${item.content}\n\n`;
  });

  const estimatedTokenCount = Math.ceil(text.length / 4);

  return {
    repositoryName: repo.name,
    stats: {
      totalItemsIncluded: items.length,
      totalGuardrailsIncluded: guardrails.length,
      estimatedTokenCount
    },
    promptFormats: {
      openaiSystemMessage: `You are an AI assistant powered by CONQUEXT Context Layer.\n\n${text}`,
      claudeSystemPrompt: `<system_context>\n<repository name="${repo.name}">\n${text}\n</repository>\n</system_context>`,
      geminiSystemInstruction: `[CONQUEXT Knowledge Base Active]\n\n${text}`,
      customAgentPayload: { conquext_version: '1.0', repository_id: repo.id, guardrails, context_modules: items }
    },
    mcpServerConfig: {
      name: `conquext-${repo.id}`,
      version: '1.0.0',
      tools: [
        { name: 'query_conquext_context', description: 'Query synchronized company context from CONQUEXT.' },
        { name: 'verify_guardrail_compliance', description: 'Validate answer against guardrails.' }
      ],
      resources: items.map(i => ({ uri: `conquext://${repo.id}/${i.category}/${i.id}`, name: i.title, mimeType: 'text/plain' }))
    }
  };
}

// REST API Endpoints
app.get('/api/repositories', (req, res) => {
  res.json(store.getRepositories());
});

app.get('/api/context-items', (req, res) => {
  res.json(store.getItems(req.query.repositoryId));
});

app.post('/api/context-items', (req, res) => {
  const item = store.createItem(req.body);
  res.status(201).json(item);
});

app.put('/api/context-items/:id', (req, res) => {
  const updated = store.updateItem(req.params.id, req.body);
  if (!updated) return res.status(404).json({ error: 'Item not found' });
  res.json(updated);
});

app.delete('/api/context-items/:id', (req, res) => {
  const success = store.deleteItem(req.params.id);
  if (!success) return res.status(404).json({ error: 'Item not found' });
  res.json({ success: true, id: req.params.id });
});

app.get('/api/guardrails', (req, res) => {
  res.json(store.getGuardrails(req.query.repositoryId));
});

app.post('/api/guardrails', (req, res) => {
  const guard = store.createGuardrail(req.body);
  res.status(201).json(guard);
});

app.patch('/api/guardrails/:id/toggle', (req, res) => {
  const g = store.toggleGuardrail(req.params.id);
  if (!g) return res.status(404).json({ error: 'Guardrail not found' });
  res.json(g);
});

app.delete('/api/guardrails/:id', (req, res) => {
  const success = store.deleteGuardrail(req.params.id);
  if (!success) return res.status(404).json({ error: 'Guardrail not found' });
  res.json({ success: true, id: req.params.id });
});

app.post('/api/compile', (req, res) => {
  const compiled = compileContext(req.body.repositoryId);
  res.json(compiled);
});

app.post('/api/chat', async (req, res) => {
  const { model, prompt, repositoryId } = req.body;
  const compiled = compileContext(repositoryId);

  let responseText = '';
  const lowerPrompt = (prompt || '').toLowerCase();

  if (lowerPrompt.includes('track') || lowerPrompt.includes('shipment') || lowerPrompt.includes('api')) {
    responseText = `According to active **CONQUEXT API Specs**:\n\n` +
      `Endpoint: \`POST /api/v2/shipments/track\`\n` +
      `Headers:\n - \`Authorization: Bearer <token>\`\n - \`X-Acme-OrgId: <id>\`\n\n` +
      `Payload:\n\`\`\`json\n{\n  "trackingNumber": "1Z9999999999999999",\n  "carrier": "FEDEX"\n}\n\`\`\``;
  } else if (lowerPrompt.includes('refund') || lowerPrompt.includes('sla') || lowerPrompt.includes('incident')) {
    responseText = `According to **CONQUEXT Incident Workflow & Tier Specs**:\n\n` +
      `1. **Tier 1 Enterprise SLA**: 99.99% uptime, 15-min response.\n` +
      `2. **Refund Rules**: Refunds under $5,000 are automatically credited via Payment Microservice; refunds over $5,000 are escalated to Finance Lead via Slack.`;
  } else {
    responseText = `[CONQUEXT Synchronized Context Active]\n\n` +
      `Operating under **${compiled.repositoryName}** baseline context. All outputs obey system guardrails (PII redaction & single source of truth enforcement).`;
  }

  const contextTokens = compiled.stats.estimatedTokenCount;
  const completionTokens = Math.ceil(responseText.length / 4);

  // Simulate latency
  await new Promise(resolve => setTimeout(resolve, 200));

  res.json({
    model: model || 'gpt-4o',
    provider: model === 'claude-3-5-sonnet' ? 'Anthropic' : model === 'gemini-1-5-pro' ? 'Google AI' : 'OpenAI',
    prompt,
    response: responseText,
    tokenUsage: {
      contextTokens,
      completionTokens,
      totalTokens: contextTokens + completionTokens
    },
    latencyMs: 220
  });
});

if (process.env.NODE_ENV !== 'test') {
  app.listen(PORT, () => {
    console.log(`[CONQUEXT Engine] Running at http://localhost:${PORT}`);
  });
}
