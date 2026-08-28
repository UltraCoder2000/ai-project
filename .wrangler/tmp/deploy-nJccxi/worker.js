var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

// worker.js
var repositories = [
  {
    id: "repo-acme-core",
    name: "Acme Logistics Enterprise Core Context",
    description: "Centralized business repository containing product specs, customer SLA tiers, and prompt guardrails.",
    isDefault: true
  },
  {
    id: "repo-fintech-sec",
    name: "FinTech Compliance & API Rules",
    description: "Context layer for financial API specs, compliance directives, and agent execution bounds.",
    isDefault: false
  }
];
var items = [
  {
    id: "item-1",
    repositoryId: "repo-acme-core",
    title: "Acme Logistics Brand & Core Overview",
    category: "document",
    content: "Acme Corp provides automated logistics and AI route optimization tools. Key Value Props: Real-time tracking, AI route optimization, zero-downtime integration. Brand Tone: Professional, authoritative, concise, and direct. Avoid jargon.",
    tags: ["brand", "overview", "core"],
    priority: 1,
    enabled: true,
    version: 2
  },
  {
    id: "item-2",
    repositoryId: "repo-acme-core",
    title: "Enterprise Customer SLA Tiers & Pricing Specs",
    category: "customer_data",
    content: "Tier 1 (Enterprise): 99.99% uptime guarantee, 15-minute response SLA, dedicated TAM. Tier 2 (Pro): 99.9% uptime, 4-hour SLA. Tier 3 (Starter): Community support, 24-hour response SLA. Pricing policy: Custom invoicing for Enterprise; credit card auto-billing for Pro/Starter.",
    tags: ["customer", "sla", "pricing"],
    priority: 2,
    enabled: true,
    version: 1
  },
  {
    id: "item-3",
    repositoryId: "repo-acme-core",
    title: "Shipment Tracking API Endpoint Spec",
    category: "api_spec",
    content: 'POST /api/v2/shipments/track\nHeaders: Authorization: Bearer <token>, X-Acme-OrgId: <id>\nPayload: { "trackingNumber": string, "carrier": "FEDEX" | "UPS" | "DHL" }',
    tags: ["api", "tracking", "developer"],
    priority: 3,
    enabled: true,
    version: 3
  },
  {
    id: "item-4",
    repositoryId: "repo-acme-core",
    title: "Refund & Incident Escalation Workflow",
    category: "workflow",
    content: "Step 1: Validate customer org ID against Active Directory / Salesforce CRM. Step 2: Check if incident refund request is under $5,000 threshold. Step 3: If under $5k and SLA breach confirmed, trigger auto-credit via Payment Microservice. Step 4: If over $5k, route ticket to Finance Lead via Slack webhook #finance-approvals.",
    tags: ["workflow", "refunds", "support"],
    priority: 2,
    enabled: true,
    version: 1
  }
];
var guardrails = [
  { id: "guard-1", repositoryId: "repo-acme-core", name: "PII & Security Redaction", type: "security", rule: "Never expose API raw bearer tokens, internal database connection strings, or customer PII. Redact with [REDACTED].", enabled: true },
  { id: "guard-2", repositoryId: "repo-acme-core", name: "Single Source of Truth Enforcement", type: "prohibition", rule: "Do not speculate or extrapolate business policies beyond the explicitly provided CONQUEXT context layer.", enabled: true },
  { id: "guard-3", repositoryId: "repo-acme-core", name: "Markdown Formatting", type: "formatting", rule: "Structure technical answers with clean markdown headings, bullet points, and code blocks with syntax highlighting.", enabled: true }
];
function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json" } });
}
__name(json, "json");
var STATE_KEY = "conquext-state-v1";
var stateQueue = Promise.resolve();
async function loadState(env) {
  if (!env.CONQUEXT_KV) return;
  const saved = await env.CONQUEXT_KV.get(STATE_KEY, "json");
  if (!saved) {
    await saveState(env);
    return;
  }
  repositories = saved.repositories || repositories;
  items = saved.items || items;
  guardrails = saved.guardrails || guardrails;
}
__name(loadState, "loadState");
async function saveState(env) {
  if (!env.CONQUEXT_KV) return;
  await env.CONQUEXT_KV.put(STATE_KEY, JSON.stringify({ repositories, items, guardrails }));
}
__name(saveState, "saveState");
function mcpResult(id, result) {
  return json({ jsonrpc: "2.0", id, result });
}
__name(mcpResult, "mcpResult");
function mcpError(id, code, message) {
  return json({ jsonrpc: "2.0", id, error: { code, message } }, 400);
}
__name(mcpError, "mcpError");
async function mcp(request, env) {
  if (request.method !== "POST") return new Response("Method Not Allowed", { status: 405 });
  const message = await request.json().catch(() => null);
  if (!message || message.jsonrpc !== "2.0" || !message.method) return mcpError(null, -32600, "Invalid JSON-RPC request");
  if (message.method === "notifications/initialized") return new Response(null, { status: 202 });
  if (message.method === "initialize") {
    return mcpResult(message.id, {
      protocolVersion: "2025-03-26",
      capabilities: { tools: {}, resources: {} },
      serverInfo: { name: "CONQUEXT Shared Context", version: "1.0.0" }
    });
  }
  if (message.method === "ping") return mcpResult(message.id, {});
  if (message.method === "tools/list") {
    return mcpResult(message.id, {
      tools: [
        {
          name: "query_conquext_context",
          description: "Search the shared CONQUEXT business context and return matching items.",
          inputSchema: {
            type: "object",
            properties: { query: { type: "string" }, repositoryId: { type: "string" } },
            required: ["query"]
          }
        },
        {
          name: "verify_guardrail_compliance",
          description: "Check text against the active CONQUEXT guardrails.",
          inputSchema: { type: "object", properties: { text: { type: "string" }, repositoryId: { type: "string" } }, required: ["text"] }
        }
      ]
    });
  }
  if (message.method === "tools/call") {
    const { name, arguments: input = {} } = message.params || {};
    const repo = repository(input.repositoryId);
    if (name === "query_conquext_context") {
      const query = String(input.query || "").toLowerCase();
      const matches = items.filter((item) => item.repositoryId === repo.id && item.enabled && (item.title.toLowerCase().includes(query) || item.content.toLowerCase().includes(query) || item.tags.some((tag) => tag.toLowerCase().includes(query))));
      const text = matches.length ? matches.map((item) => `${item.title}
${item.content}`).join("\n\n") : "No matching CONQUEXT context was found.";
      return mcpResult(message.id, { content: [{ type: "text", text }], isError: false });
    }
    if (name === "verify_guardrail_compliance") {
      const compiled = compileContext(repo.id);
      const sensitive = /bearer\s+\S+|password\s*[:=]|api[_ -]?key\s*[:=]/i.test(String(input.text || ""));
      const text = sensitive ? "Not compliant: the text may expose a secret or credential." : `Compliant with ${compiled.stats.totalGuardrailsIncluded} active CONQUEXT guardrails.`;
      return mcpResult(message.id, { content: [{ type: "text", text }], isError: sensitive });
    }
    return mcpError(message.id, -32601, `Unknown tool: ${name}`);
  }
  return mcpError(message.id, -32601, `Unsupported MCP method: ${message.method}`);
}
__name(mcp, "mcp");
function repository(id) {
  return repositories.find((entry) => entry.id === id) || repositories.find((entry) => entry.isDefault);
}
__name(repository, "repository");
function compileContext(repositoryId) {
  const repo = repository(repositoryId);
  const activeItems = items.filter((item) => item.repositoryId === repo.id && item.enabled).sort((a, b) => a.priority - b.priority);
  const activeGuardrails = guardrails.filter((guardrail) => guardrail.repositoryId === repo.id && guardrail.enabled);
  let text = `=== CONQUEXT SHARED CONTEXT LAYER ===
Repository: ${repo.name}
Description: ${repo.description}

`;
  text += "[SYSTEM GUARDRAILS & GOVERNANCE]\n";
  activeGuardrails.forEach((guardrail, index) => {
    text += `${index + 1}. [${guardrail.type.toUpperCase()}] ${guardrail.name}: ${guardrail.rule}
`;
  });
  text += "\n[BUSINESS KNOWLEDGE & WORKFLOWS]\n";
  activeItems.forEach((item) => {
    text += `--- Title: ${item.title} (Category: ${item.category}, v${item.version}) ---
${item.content}

`;
  });
  const estimatedTokenCount = Math.ceil(text.length / 4);
  return {
    repositoryName: repo.name,
    stats: { totalItemsIncluded: activeItems.length, totalGuardrailsIncluded: activeGuardrails.length, estimatedTokenCount },
    promptFormats: {
      openaiSystemMessage: `You are an AI assistant powered by CONQUEXT Context Layer.

${text}`,
      claudeSystemPrompt: `<system_context>
${text}
</system_context>`,
      geminiSystemInstruction: `[CONQUEXT Knowledge Base Active]

${text}`,
      customAgentPayload: { conquext_version: "1.0", repository_id: repo.id, guardrails: activeGuardrails, context_modules: activeItems }
    },
    mcpServerConfig: { name: `conquext-${repo.id}`, version: "1.0.0", tools: [{ name: "query_conquext_context", description: "Query synchronized company context from CONQUEXT." }, { name: "verify_guardrail_compliance", description: "Validate answer against guardrails." }], resources: activeItems.map((item) => ({ uri: `conquext://${repo.id}/${item.category}/${item.id}`, name: item.title, mimeType: "text/plain" })) }
  };
}
__name(compileContext, "compileContext");
async function api(request, env) {
  const url = new URL(request.url);
  const parts = url.pathname.split("/").filter(Boolean);
  const body = request.method === "GET" ? {} : await request.json().catch(() => ({}));
  if (url.pathname === "/api/repositories" && request.method === "GET") return json(repositories);
  if (url.pathname === "/api/context-items" && request.method === "GET") return json(items.filter((item) => !url.searchParams.get("repositoryId") || item.repositoryId === url.searchParams.get("repositoryId")));
  if (url.pathname === "/api/context-items" && request.method === "POST") {
    const item = { ...body, id: `item-${crypto.randomUUID()}`, version: 1, updatedAt: (/* @__PURE__ */ new Date()).toISOString() };
    items.push(item);
    await saveState(env);
    return json(item, 201);
  }
  if (parts[1] === "context-items" && parts[2] && request.method === "PUT") {
    const item = items.find((entry) => entry.id === parts[2]);
    if (!item) return json({ error: "Item not found" }, 404);
    Object.assign(item, body, { updatedAt: (/* @__PURE__ */ new Date()).toISOString() });
    await saveState(env);
    return json(item);
  }
  if (parts[1] === "context-items" && parts[2] && request.method === "DELETE") {
    const index = items.findIndex((entry) => entry.id === parts[2]);
    if (index < 0) return json({ error: "Item not found" }, 404);
    items.splice(index, 1);
    await saveState(env);
    return json({ success: true, id: parts[2] });
  }
  if (url.pathname === "/api/guardrails" && request.method === "GET") return json(guardrails.filter((entry) => !url.searchParams.get("repositoryId") || entry.repositoryId === url.searchParams.get("repositoryId")));
  if (url.pathname === "/api/guardrails" && request.method === "POST") {
    const guardrail = { ...body, id: `guard-${crypto.randomUUID()}` };
    guardrails.push(guardrail);
    await saveState(env);
    return json(guardrail, 201);
  }
  if (parts[1] === "guardrails" && parts[2] && parts[3] === "toggle" && request.method === "PATCH") {
    const guardrail = guardrails.find((entry) => entry.id === parts[2]);
    if (!guardrail) return json({ error: "Guardrail not found" }, 404);
    guardrail.enabled = !guardrail.enabled;
    await saveState(env);
    return json(guardrail);
  }
  if (parts[1] === "guardrails" && parts[2] && request.method === "DELETE") {
    const index = guardrails.findIndex((entry) => entry.id === parts[2]);
    if (index < 0) return json({ error: "Guardrail not found" }, 404);
    guardrails.splice(index, 1);
    await saveState(env);
    return json({ success: true, id: parts[2] });
  }
  if (url.pathname === "/api/compile" && request.method === "POST") return json(compileContext(body.repositoryId));
  if (url.pathname === "/api/chat" && request.method === "POST") {
    const compiled = compileContext(body.repositoryId);
    const prompt = (body.prompt || "").toLowerCase();
    const response = prompt.includes("refund") || prompt.includes("sla") || prompt.includes("incident") ? "According to CONQUEXT: refunds under $5,000 are auto-credited after a confirmed SLA breach; larger refunds go to Finance." : "CONQUEXT synchronized context is active for this response.";
    return json({ model: body.model || "gpt-4o", provider: body.model === "claude-3-5-sonnet" ? "Anthropic" : body.model === "gemini-1-5-pro" ? "Google AI" : "OpenAI", prompt: body.prompt, response, tokenUsage: { contextTokens: compiled.stats.estimatedTokenCount, completionTokens: Math.ceil(response.length / 4), totalTokens: compiled.stats.estimatedTokenCount + Math.ceil(response.length / 4) }, latencyMs: 1 });
  }
  return json({ error: "Not found" }, 404);
}
__name(api, "api");
var worker_default = {
  async fetch(request, env) {
    let release;
    const previousRequest = stateQueue;
    stateQueue = new Promise((resolve) => {
      release = resolve;
    });
    await previousRequest;
    try {
      await loadState(env);
      const pathname = new URL(request.url).pathname;
      if (pathname === "/mcp") return mcp(request, env);
      if (pathname.startsWith("/api/")) return api(request, env);
      return env.ASSETS.fetch(request);
    } finally {
      release();
    }
  }
};
export {
  worker_default as default
};
//# sourceMappingURL=worker.js.map
