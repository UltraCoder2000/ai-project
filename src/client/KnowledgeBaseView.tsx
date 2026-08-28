import React, { useState, useEffect } from 'react';
import { Database, Plus, Trash2, Edit3, Tag, FileText, Code2, Users, GitBranch, ShieldAlert } from 'lucide-react';

export interface ContextItem {
  id: string;
  repositoryId: string;
  title: string;
  category: 'document' | 'customer_data' | 'api_spec' | 'workflow' | 'guardrail';
  content: string;
  tags: string[];
  priority: number;
  enabled: boolean;
  version: number;
  updatedAt: string;
}

export interface Repository {
  id: string;
  name: string;
  description: string;
  isDefault: boolean;
}

interface KnowledgeBaseViewProps {
  repositories: Repository[];
  selectedRepoId: string;
  onSelectRepo: (id: string) => void;
  onRefreshData: () => void;
}

export const KnowledgeBaseView: React.FC<KnowledgeBaseViewProps> = ({
  repositories,
  selectedRepoId,
  onSelectRepo,
  onRefreshData
}) => {
  const [items, setItems] = useState<ContextItem[]>([]);
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingItem, setEditingItem] = useState<ContextItem | null>(null);

  // New item form state
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ContextItem['category']>('document');
  const [content, setContent] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [priority, setPriority] = useState<number>(3);

  useEffect(() => {
    fetchItems();
  }, [selectedRepoId]);

  const fetchItems = async () => {
    try {
      const res = await fetch(`/api/context-items?repositoryId=${selectedRepoId}`);
      if (res.ok) {
        const data = await res.json();
        setItems(data);
      }
    } catch (e) {
      console.error('Failed to fetch context items', e);
    }
  };

  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    const tagArray = tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter((t) => t.length > 0);

    if (editingItem) {
      // Update
      const res = await fetch(`/api/context-items/${editingItem.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          category,
          content,
          tags: tagArray,
          priority
        })
      });
      if (res.ok) {
        setEditingItem(null);
        fetchItems();
        onRefreshData();
      }
    } else {
      // Create
      const res = await fetch('/api/context-items', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          repositoryId: selectedRepoId,
          title,
          category,
          content,
          tags: tagArray,
          priority,
          enabled: true
        })
      });
      if (res.ok) {
        setShowCreateModal(false);
        resetForm();
        fetchItems();
        onRefreshData();
      }
    }
  };

  const handleDeleteItem = async (id: string) => {
    if (!confirm('Are you sure you want to delete this context item?')) return;
    const res = await fetch(`/api/context-items/${id}`, { method: 'DELETE' });
    if (res.ok) {
      fetchItems();
      onRefreshData();
    }
  };

  const handleToggleEnable = async (item: ContextItem) => {
    const res = await fetch(`/api/context-items/${item.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ enabled: !item.enabled })
    });
    if (res.ok) {
      fetchItems();
      onRefreshData();
    }
  };

  const resetForm = () => {
    setTitle('');
    setCategory('document');
    setContent('');
    setTagsInput('');
    setPriority(3);
    setEditingItem(null);
  };

  const startEdit = (item: ContextItem) => {
    setEditingItem(item);
    setTitle(item.title);
    setCategory(item.category);
    setContent(item.content);
    setTagsInput(item.tags.join(', '));
    setPriority(item.priority);
    setShowCreateModal(true);
  };

  const filteredItems = items.filter((item) => {
    const matchesCategory = activeCategory === 'all' || item.category === activeCategory;
    const matchesSearch =
      item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.tags.some((t) => t.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesCategory && matchesSearch;
  });

  const getCategoryIcon = (cat: string) => {
    switch (cat) {
      case 'document':
        return <FileText className="w-4 h-4 text-blue-400" />;
      case 'customer_data':
        return <Users className="w-4 h-4 text-emerald-400" />;
      case 'api_spec':
        return <Code2 className="w-4 h-4 text-purple-400" />;
      case 'workflow':
        return <GitBranch className="w-4 h-4 text-amber-400" />;
      default:
        return <Database className="w-4 h-4 text-slate-400" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-800/80 p-5 rounded-xl border border-slate-700/60 backdrop-blur">
        <div>
          <div className="flex items-center space-x-3">
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <Database className="w-6 h-6 text-indigo-400" /> CONQUEXT Repository
            </h2>
            <select
              value={selectedRepoId}
              onChange={(e) => onSelectRepo(e.target.value)}
              className="bg-slate-900 border border-slate-700 text-slate-200 text-sm rounded-lg p-2 focus:ring-2 focus:ring-indigo-500 outline-none"
            >
              {repositories.map((repo) => (
                <option key={repo.id} value={repo.id}>
                  {repo.name} {repo.isDefault ? '(Default)' : ''}
                </option>
              ))}
            </select>
          </div>
          <p className="text-slate-400 text-xs mt-1">
            Centralized business context synchronized across all AI models, tools, and workflows.
          </p>
        </div>

        <button
          onClick={() => {
            resetForm();
            setShowCreateModal(true);
          }}
          className="bg-indigo-600 hover:bg-indigo-500 text-white font-medium px-4 py-2 rounded-lg flex items-center justify-center gap-2 shadow-lg transition-colors text-sm"
        >
          <Plus className="w-4 h-4" /> Add Context Item
        </button>
      </div>

      {/* Categories & Search */}
      <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
        <div className="flex flex-wrap gap-2 w-full sm:w-auto">
          {[
            { id: 'all', label: 'All Items' },
            { id: 'document', label: 'Documents' },
            { id: 'customer_data', label: 'Customer Data' },
            { id: 'api_spec', label: 'API Specs' },
            { id: 'workflow', label: 'Workflows' }
          ].map((cat) => (
            <button
              key={cat.id}
              onClick={() => setActiveCategory(cat.id)}
              className={`px-3 py-1.5 text-xs rounded-lg font-medium transition-colors ${
                activeCategory === cat.id
                  ? 'bg-indigo-600/30 text-indigo-300 border border-indigo-500/50'
                  : 'bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-slate-200 border border-slate-700'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <input
          type="text"
          placeholder="Search context items, tags, or contents..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full sm:w-72 bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
        />
      </div>

      {/* Grid of context items */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredItems.map((item) => (
          <div
            key={item.id}
            className={`bg-slate-800/60 rounded-xl border p-5 flex flex-col justify-between transition-all ${
              item.enabled ? 'border-slate-700/80 hover:border-slate-600' : 'border-slate-800 opacity-60'
            }`}
          >
            <div>
              <div className="flex items-start justify-between gap-2 mb-2">
                <div className="flex items-center gap-2">
                  {getCategoryIcon(item.category)}
                  <h3 className="font-semibold text-slate-100 text-base">{item.title}</h3>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded bg-slate-700 text-slate-300 border border-slate-600 font-mono">
                    P{item.priority} • v{item.version}
                  </span>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={item.enabled}
                      onChange={() => handleToggleEnable(item)}
                      className="sr-only peer"
                    />
                    <div className="w-7 h-4 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:bg-indigo-600"></div>
                  </label>
                </div>
              </div>

              <pre className="text-slate-300 text-xs bg-slate-900/80 p-3 rounded-lg border border-slate-800 overflow-x-auto font-mono whitespace-pre-wrap leading-relaxed max-h-36 mb-3">
                {item.content}
              </pre>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-700/50">
              <div className="flex items-center gap-1.5 flex-wrap">
                <Tag className="w-3 h-3 text-slate-500" />
                {item.tags.map((tag) => (
                  <span
                    key={tag}
                    className="text-[11px] bg-slate-700/50 text-slate-300 px-2 py-0.5 rounded border border-slate-600/50"
                  >
                    #{tag}
                  </span>
                ))}
              </div>

              <div className="flex items-center space-x-2">
                <button
                  onClick={() => startEdit(item)}
                  className="p-1 text-slate-400 hover:text-indigo-400 transition-colors"
                  title="Edit item"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
                <button
                  onClick={() => handleDeleteItem(item.id)}
                  className="p-1 text-slate-400 hover:text-rose-400 transition-colors"
                  title="Delete item"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Create / Edit Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-800 border border-slate-700 rounded-xl max-w-lg w-full p-6 space-y-4 shadow-2xl">
            <h3 className="text-lg font-bold text-white">
              {editingItem ? 'Edit Context Item' : 'Create Context Item'}
            </h3>

            <form onSubmit={handleSaveItem} className="space-y-4 text-sm">
              <div>
                <label className="block text-slate-300 font-medium mb-1">Title</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Enterprise SLA & Escalation Policy"
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-300 font-medium mb-1">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as any)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="document">Document / Brand</option>
                    <option value="customer_data">Customer Data</option>
                    <option value="api_spec">API Specification</option>
                    <option value="workflow">Workflow & Process</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-300 font-medium mb-1">Priority (1 = Highest)</label>
                  <input
                    type="number"
                    min="1"
                    max="10"
                    value={priority}
                    onChange={(e) => setPriority(parseInt(e.target.value))}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-medium mb-1">Content / Business Logic</label>
                <textarea
                  required
                  rows={5}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Enter exact operational context, pricing rules, API endpoints, or specifications..."
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-slate-100 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-medium mb-1">Tags (comma separated)</label>
                <input
                  type="text"
                  value={tagsInput}
                  onChange={(e) => setTagsInput(e.target.value)}
                  placeholder="e.g. support, sla, billing"
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="flex justify-end space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowCreateModal(false);
                    resetForm();
                  }}
                  className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-slate-300 rounded-lg font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg font-medium shadow-md"
                >
                  Save Context Item
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
