import { describe, it, expect } from 'vitest';
import { store } from './store.js';
import { compileContext } from './compiler.js';
import { processCrossModelChat } from './adapters.js';

describe('CONQUEXT Backend Core & Compiler Tests', () => {
  it('should initialize default repository and items in store', () => {
    const repos = store.getRepositories();
    expect(repos.length).toBeGreaterThan(0);
    const defaultRepo = repos.find((r) => r.isDefault);
    expect(defaultRepo).toBeDefined();

    const items = store.getItems(defaultRepo?.id);
    expect(items.length).toBeGreaterThan(0);
  });

  it('should compile context into OpenAI, Claude, Gemini, and Custom Agent formats', () => {
    const compiled = compileContext();
    expect(compiled.repositoryName).toBeTruthy();
    expect(compiled.promptFormats.openaiSystemMessage).toContain('=== CONQUEXT SHARED CONTEXT LAYER ===');
    expect(compiled.promptFormats.claudeSystemPrompt).toContain('<system_context>');
    expect(compiled.promptFormats.geminiSystemInstruction).toContain('[CONQUEXT Knowledge Base Active]');
    expect(compiled.promptFormats.customAgentPayload.conquext_version).toBe('1.0');
    expect(compiled.mcpServerConfig.name).toContain('conquext-');
  });

  it('should process cross-model chat request using compiled context', async () => {
    const response = await processCrossModelChat({
      model: 'gpt-4o',
      prompt: 'How do I track a shipment via API?'
    });

    expect(response.model).toBe('gpt-4o');
    expect(response.response).toContain('POST /api/v2/shipments/track');
    expect(response.tokenUsage.contextTokens).toBeGreaterThan(0);
  });

  it('should create and update new context items', () => {
    const repos = store.getRepositories();
    const repoId = repos[0].id;

    const newItem = store.createItem({
      repositoryId: repoId,
      title: 'Test Security Protocol',
      category: 'guardrail',
      content: 'Strict encryption for all data payload.',
      tags: ['test', 'security'],
      priority: 1,
      enabled: true
    });

    expect(newItem.id).toBeTruthy();
    expect(newItem.version).toBe(1);

    const updated = store.updateItem(newItem.id, {
      content: 'Strict encryption for all data payload v2.'
    });

    expect(updated?.version).toBe(2);
  });
});
