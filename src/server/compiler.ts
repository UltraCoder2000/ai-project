import { store, ContextItem, GuardrailRule } from './store.js';

export interface CompilationOptions {
  repositoryId?: string;
  categoryFilter?: string[];
  tagsFilter?: string[];
  maxTokensApprox?: number;
}

export interface CompiledContextPayload {
  repositoryName: string;
  compiledAt: string;
  stats: {
    totalItemsIncluded: number;
    totalGuardrailsIncluded: number;
    estimatedTokenCount: number;
  };
  promptFormats: {
    openaiSystemMessage: string;
    claudeSystemPrompt: string;
    geminiSystemInstruction: string;
    customAgentPayload: Record<string, any>;
  };
  mcpServerConfig: {
    name: string;
    version: string;
    tools: Array<{ name: string; description: string }>;
    resources: Array<{ uri: string; name: string; mimeType: string }>;
  };
}

export function compileContext(options: CompilationOptions = {}): CompiledContextPayload {
  const repos = store.getRepositories();
  const targetRepo = options.repositoryId
    ? store.getRepositoryById(options.repositoryId) || repos[0]
    : repos.find((r) => r.isDefault) || repos[0];

  let items = store.getItems(targetRepo.id).filter((item) => item.enabled);

  if (options.categoryFilter && options.categoryFilter.length > 0) {
    items = items.filter((item) => options.categoryFilter!.includes(item.category));
  }

  if (options.tagsFilter && options.tagsFilter.length > 0) {
    items = items.filter((item) => item.tags.some((tag) => options.tagsFilter!.includes(tag)));
  }

  // Sort by priority ascending (1 = highest)
  items.sort((a, b) => a.priority - b.priority);

  const guardrails = store.getGuardrails(targetRepo.id).filter((g) => g.enabled);

  // Group items by category
  const categoriesMap: Record<string, ContextItem[]> = {
    document: [],
    customer_data: [],
    api_spec: [],
    workflow: [],
    guardrail: []
  };

  items.forEach((item) => {
    if (!categoriesMap[item.category]) categoriesMap[item.category] = [];
    categoriesMap[item.category].push(item);
  });

  // Build Context Sections
  let rawContextText = `=== CONQUEXT SHARED CONTEXT LAYER ===\n`;
  rawContextText += `Repository: ${targetRepo.name}\n`;
  rawContextText += `Description: ${targetRepo.description}\n\n`;

  if (guardrails.length > 0) {
    rawContextText += `[SYSTEM GUARDRAILS & GOVERNANCE]\n`;
    guardrails.forEach((g, idx) => {
      rawContextText += `${idx + 1}. [${g.type.toUpperCase()}] ${g.name}: ${g.rule}\n`;
    });
    rawContextText += `\n`;
  }

  const categoryHeadings: Record<string, string> = {
    document: 'COMPANY DOCUMENTS & BRAND GUIDELINES',
    customer_data: 'CUSTOMER DATA & SERVICE TIERS',
    api_spec: 'API SPECIFICATIONS & SCHEMAS',
    workflow: 'BUSINESS WORKFLOWS & OPERATIONAL RULES'
  };

  Object.entries(categoriesMap).forEach(([catKey, catItems]) => {
    if (catItems.length === 0) return;
    const heading = categoryHeadings[catKey] || catKey.toUpperCase();
    rawContextText += `[${heading}]\n`;
    catItems.forEach((item) => {
      rawContextText += `--- Title: ${item.title} (v${item.version}) ---\n`;
      rawContextText += `Priority: ${item.priority} | Tags: ${item.tags.join(', ')}\n`;
      rawContextText += `${item.content}\n\n`;
    });
  });

  const charCount = rawContextText.length;
  const estimatedTokenCount = Math.ceil(charCount / 4);

  // Format 1: OpenAI System Message
  const openaiSystemMessage = `You are an AI assistant operating with the CONQUEXT Unified Intelligence Layer.\nUse the following synchronized business context and rules to handle user requests accurately.\n\n${rawContextText}`;

  // Format 2: Claude System Prompt (Anthropic structure)
  const claudeSystemPrompt = `<system_context>\n<repository name="${targetRepo.name}">\n${rawContextText}\n</repository>\n</system_context>\n\nInstruction: Always adhere to the guardrails defined above when crafting responses.`;

  // Format 3: Gemini System Instruction (Google format)
  const geminiSystemInstruction = `[CONQUEXT Knowledge Base Active]\n\n${rawContextText}\n\nEnsure answers prioritize Tier 1 business logic and exact API schemas described above.`;

  // Format 4: Custom AI Agent JSON payload
  const customAgentPayload = {
    conquext_version: '1.0',
    repository_id: targetRepo.id,
    repository_name: targetRepo.name,
    guardrails: guardrails.map((g) => ({ name: g.name, type: g.type, directive: g.rule })),
    context_modules: items.map((i) => ({
      id: i.id,
      title: i.title,
      category: i.category,
      tags: i.tags,
      priority: i.priority,
      body: i.content,
      version: i.version
    }))
  };

  // Model Context Protocol (MCP) structure definition
  const mcpServerConfig = {
    name: `conquext-${targetRepo.id}`,
    version: '1.0.0',
    tools: [
      {
        name: 'query_conquext_context',
        description: 'Queries synchronized company context, API specs, and workflows from CONQUEXT.'
      },
      {
        name: 'verify_guardrail_compliance',
        description: 'Validates model response against CONQUEXT governance and prohibition rules.'
      }
    ],
    resources: items.map((item) => ({
      uri: `conquext://${targetRepo.id}/${item.category}/${item.id}`,
      name: item.title,
      mimeType: 'text/markdown'
    }))
  };

  return {
    repositoryName: targetRepo.name,
    compiledAt: new Date().toISOString(),
    stats: {
      totalItemsIncluded: items.length,
      totalGuardrailsIncluded: guardrails.length,
      estimatedTokenCount
    },
    promptFormats: {
      openaiSystemMessage,
      claudeSystemPrompt,
      geminiSystemInstruction,
      customAgentPayload
    },
    mcpServerConfig
  };
}
