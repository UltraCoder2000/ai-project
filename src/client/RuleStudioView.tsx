import React, { useState, useEffect } from 'react';
import { Shield, Plus, Trash2, Sliders } from 'lucide-react';

export interface GuardrailRule {
  id: string;
  repositoryId: string;
  name: string;
  type: 'tone' | 'formatting' | 'prohibition' | 'security' | 'custom';
  rule: string;
  enabled: boolean;
}

interface RuleStudioViewProps {
  selectedRepoId: string;
  onRefreshData: () => void;
}

export const RuleStudioView: React.FC<RuleStudioViewProps> = ({ selectedRepoId, onRefreshData }) => {
  const [guardrails, setGuardrails] = useState<GuardrailRule[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [name, setName] = useState('');
  const [type, setType] = useState<GuardrailRule['type']>('security');
  const [ruleText, setRuleText] = useState('');

  useEffect(() => {
    fetchGuardrails();
  }, [selectedRepoId]);

  const fetchGuardrails = async () => {
    try {
      const res = await fetch(`/api/guardrails?repositoryId=${selectedRepoId}`);
      if (res.ok) {
        const data = await res.json();
        setGuardrails(data);
      }
    } catch (e) {
      console.error('Failed to fetch guardrails', e);
    }
  };

  const handleToggle = async (id: string) => {
    const res = await fetch(`/api/guardrails/${id}/toggle`, { method: 'PATCH' });
    if (res.ok) {
      fetchGuardrails();
      onRefreshData();
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this guardrail rule?')) return;
    const res = await fetch(`/api/guardrails/${id}`, { method: 'DELETE' });
    if (res.ok) {
      fetchGuardrails();
      onRefreshData();
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/guardrails', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        repositoryId: selectedRepoId,
        name,
        type,
        rule: ruleText,
        enabled: true
      })
    });
    if (res.ok) {
      setShowModal(false);
      setName('');
      setRuleText('');
      fetchGuardrails();
      onRefreshData();
    }
  };

  const getTypeBadge = (t: string) => {
    switch (t) {
      case 'security':
        return <span className="bg-rose-500/20 text-rose-300 border border-rose-500/30 text-xs px-2.5 py-0.5 rounded font-mono uppercase">Security & PII</span>;
      case 'prohibition':
        return <span className="bg-amber-500/20 text-amber-300 border border-amber-500/30 text-xs px-2.5 py-0.5 rounded font-mono uppercase">Prohibition</span>;
      case 'tone':
        return <span className="bg-blue-500/20 text-blue-300 border border-blue-500/30 text-xs px-2.5 py-0.5 rounded font-mono uppercase">Tone & Style</span>;
      default:
        return <span className="bg-purple-500/20 text-purple-300 border border-purple-500/30 text-xs px-2.5 py-0.5 rounded font-mono uppercase">Formatting</span>;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-800/80 p-5 rounded-xl border border-slate-700/60">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Shield className="w-6 h-6 text-emerald-400" /> CONQUEXT Rule Studio & Guardrails
          </h2>
          <p className="text-slate-400 text-xs mt-1">
            Enforce corporate governance, compliance requirements, security redaction, and prompt constraints across all connected AI models.
          </p>
        </div>

        <button
          onClick={() => setShowModal(true)}
          className="bg-emerald-600 hover:bg-emerald-500 text-white font-medium px-4 py-2 rounded-lg flex items-center justify-center gap-2 shadow-lg transition-colors text-sm"
        >
          <Plus className="w-4 h-4" /> Add Guardrail Rule
        </button>
      </div>

      <div className="space-y-4">
        {guardrails.map((rule) => (
          <div
            key={rule.id}
            className={`bg-slate-800/60 rounded-xl border p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 transition-all ${
              rule.enabled ? 'border-slate-700' : 'border-slate-800 opacity-50'
            }`}
          >
            <div className="space-y-2 max-w-3xl">
              <div className="flex items-center space-x-3">
                {getTypeBadge(rule.type)}
                <h3 className="font-semibold text-white text-base">{rule.name}</h3>
              </div>
              <p className="text-slate-300 text-sm font-mono bg-slate-900/80 p-3 rounded-lg border border-slate-800">
                {rule.rule}
              </p>
            </div>

            <div className="flex items-center space-x-4 self-end md:self-center">
              <label className="flex items-center space-x-2 cursor-pointer">
                <span className="text-xs text-slate-400 font-medium">
                  {rule.enabled ? 'Active' : 'Disabled'}
                </span>
                <input
                  type="checkbox"
                  checked={rule.enabled}
                  onChange={() => handleToggle(rule.id)}
                  className="sr-only peer"
                />
                <div className="w-9 h-5 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-600 relative"></div>
              </label>

              <button
                onClick={() => handleDelete(rule.id)}
                className="p-1.5 text-slate-400 hover:text-rose-400 transition-colors"
                title="Delete rule"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-800 border border-slate-700 rounded-xl max-w-lg w-full p-6 space-y-4 shadow-2xl">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <Sliders className="w-5 h-5 text-emerald-400" /> Create Guardrail Directive
            </h3>

            <form onSubmit={handleCreate} className="space-y-4 text-sm">
              <div>
                <label className="block text-slate-300 font-medium mb-1">Rule Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Financial Compliance & Disclaimer"
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-medium mb-1">Rule Type</label>
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value as any)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="security">Security & PII Redaction</option>
                  <option value="prohibition">Prohibition & Bounds</option>
                  <option value="tone">Tone & Brand Voice</option>
                  <option value="formatting">Formatting & Syntax</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-300 font-medium mb-1">Directive / Rule Definition</label>
                <textarea
                  required
                  rows={4}
                  value={ruleText}
                  onChange={(e) => setRuleText(e.target.value)}
                  placeholder="Exact prompt instruction to inject into all AI model system prompts..."
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-slate-100 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="flex justify-end space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-slate-300 rounded-lg font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-medium shadow-md"
                >
                  Add Guardrail
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
