import { Router } from 'express';
import { store } from './store.js';
import { compileContext } from './compiler.js';
import { processCrossModelChat } from './adapters.js';

export const apiRouter = Router();

// Repositories API
apiRouter.get('/repositories', (req, res) => {
  res.json(store.getRepositories());
});

apiRouter.post('/repositories', (req, res) => {
  const { name, description, isDefault } = req.body;
  if (!name) {
    res.status(400).json({ error: 'Repository name is required' });
    return;
  }
  const repo = store.createRepository({
    name,
    description: description || '',
    isDefault: Boolean(isDefault)
  });
  res.status(201).json(repo);
});

// Context Items API
apiRouter.get('/context-items', (req, res) => {
  const repositoryId = req.query.repositoryId as string | undefined;
  res.json(store.getItems(repositoryId));
});

apiRouter.post('/context-items', (req, res) => {
  const { repositoryId, title, category, content, tags, priority, enabled } = req.body;
  if (!repositoryId || !title || !category || !content) {
    res.status(400).json({ error: 'repositoryId, title, category, content are required' });
    return;
  }

  const item = store.createItem({
    repositoryId,
    title,
    category,
    content,
    tags: Array.isArray(tags) ? tags : [],
    priority: typeof priority === 'number' ? priority : 5,
    enabled: enabled !== undefined ? Boolean(enabled) : true
  });

  res.status(201).json(item);
});

apiRouter.put('/context-items/:id', (req, res) => {
  const { id } = req.params;
  const updated = store.updateItem(id, req.body);
  if (!updated) {
    res.status(404).json({ error: 'Context item not found' });
    return;
  }
  res.json(updated);
});

apiRouter.delete('/context-items/:id', (req, res) => {
  const { id } = req.params;
  const success = store.deleteItem(id);
  if (!success) {
    res.status(404).json({ error: 'Context item not found' });
    return;
  }
  res.json({ success: true, id });
});

// Guardrails API
apiRouter.get('/guardrails', (req, res) => {
  const repositoryId = req.query.repositoryId as string | undefined;
  res.json(store.getGuardrails(repositoryId));
});

apiRouter.post('/guardrails', (req, res) => {
  const { repositoryId, name, type, rule, enabled } = req.body;
  if (!repositoryId || !name || !type || !rule) {
    res.status(400).json({ error: 'repositoryId, name, type, rule are required' });
    return;
  }

  const guardrail = store.createGuardrail({
    repositoryId,
    name,
    type,
    rule,
    enabled: enabled !== undefined ? Boolean(enabled) : true
  });

  res.status(201).json(guardrail);
});

apiRouter.patch('/guardrails/:id/toggle', (req, res) => {
  const { id } = req.params;
  const updated = store.toggleGuardrail(id);
  if (!updated) {
    res.status(404).json({ error: 'Guardrail not found' });
    return;
  }
  res.json(updated);
});

apiRouter.delete('/guardrails/:id', (req, res) => {
  const { id } = req.params;
  const success = store.deleteGuardrail(id);
  if (!success) {
    res.status(404).json({ error: 'Guardrail not found' });
    return;
  }
  res.json({ success: true, id });
});

// Compiler & Multi-model APIs
apiRouter.post('/compile', (req, res) => {
  const { repositoryId, categoryFilter, tagsFilter } = req.body;
  const compiled = compileContext({
    repositoryId,
    categoryFilter,
    tagsFilter
  });
  res.json(compiled);
});

apiRouter.post('/chat', async (req, res) => {
  const { model, prompt, repositoryId } = req.body;
  if (!prompt) {
    res.status(400).json({ error: 'Prompt is required' });
    return;
  }

  try {
    const chatResult = await processCrossModelChat({
      model: model || 'gpt-4o',
      prompt,
      repositoryId
    });
    res.json(chatResult);
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Error processing cross-model chat' });
  }
});

apiRouter.get('/export/mcp', (req, res) => {
  const repositoryId = req.query.repositoryId as string | undefined;
  const compiled = compileContext({ repositoryId });
  res.json(compiled.mcpServerConfig);
});
