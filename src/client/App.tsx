import React, { useState, useEffect } from 'react';
import { Database, Shield, Sparkles, Share2, Layers, Cpu, Zap, Activity } from 'lucide-react';
import { KnowledgeBaseView, Repository } from './KnowledgeBaseView';
import { RuleStudioView } from './RuleStudioView';
import { PlaygroundView } from './PlaygroundView';
import { IntegrationsView } from './IntegrationsView';

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'knowledge' | 'rules' | 'playground' | 'integrations'>('knowledge');
  const [repositories, setRepositories] = useState<Repository[]>([]);
  const [selectedRepoId, setSelectedRepoId] = useState<string>('');
  const [compiledStats, setCompiledStats] = useState<{ totalItemsIncluded: number; totalGuardrailsIncluded: number; estimatedTokenCount: number } | null>(null);

  useEffect(() => {
    fetchRepositories();
  }, []);

  useEffect(() => {
    if (selectedRepoId) {
      fetchCompiledStats(selectedRepoId);
    }
  }, [selectedRepoId]);

  const fetchRepositories = async () => {
    try {
      const res = await fetch('/api/repositories');
      if (res.ok) {
        const data = await res.json();
        setRepositories(data);
        if (data.length > 0) {
          const def = data.find((r: Repository) => r.isDefault) || data[0];
          setSelectedRepoId(def.id);
        }
      }
    } catch (e) {
      console.error('Failed to fetch repositories', e);
    }
  };

  const fetchCompiledStats = async (repoId: string) => {
    try {
      const res = await fetch('/api/compile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ repositoryId: repoId })
      });
      if (res.ok) {
        const data = await res.json();
        setCompiledStats(data.stats);
      }
    } catch (e) {
      console.error('Failed to fetch compiled stats', e);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans flex flex-col">
      {/* Top Navbar */}
      <header className="border-b border-slate-800 bg-slate-900/90 backdrop-blur sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="bg-gradient-to-tr from-indigo-600 via-purple-600 to-emerald-500 p-2 rounded-xl shadow-lg shadow-indigo-500/20">
              <Layers className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="font-extrabold text-lg tracking-tight bg-gradient-to-r from-white via-slate-200 to-indigo-300 bg-clip-text text-transparent">
                CONQUEXT
              </h1>
              <p className="text-[10px] text-slate-400 font-mono tracking-wider uppercase">
                Shared Context Layer for AI Models & Workflows
              </p>
            </div>
          </div>

          {/* Quick Stats Pill */}
          {compiledStats && (
            <div className="hidden md:flex items-center space-x-4 bg-slate-800/80 px-3.5 py-1.5 rounded-full border border-slate-700/60 text-xs text-slate-300 font-mono">
              <span className="flex items-center gap-1">
                <Database className="w-3.5 h-3.5 text-indigo-400" /> {compiledStats.totalItemsIncluded} Items
              </span>
              <span className="text-slate-600">•</span>
              <span className="flex items-center gap-1">
                <Shield className="w-3.5 h-3.5 text-emerald-400" /> {compiledStats.totalGuardrailsIncluded} Guardrails
              </span>
              <span className="text-slate-600">•</span>
              <span className="flex items-center gap-1">
                <Zap className="w-3.5 h-3.5 text-amber-400" /> ~{compiledStats.estimatedTokenCount} Tokens
              </span>
            </div>
          )}

          {/* Navigation Tabs */}
          <nav className="flex space-x-1 sm:space-x-2">
            {[
              { id: 'knowledge', label: 'Knowledge Base', icon: Database },
              { id: 'rules', label: 'Rule Studio', icon: Shield },
              { id: 'playground', label: 'Playground', icon: Sparkles },
              { id: 'integrations', label: 'Integrations', icon: Share2 }
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`px-3 py-1.5 sm:px-4 sm:py-2 rounded-lg text-xs sm:text-sm font-medium flex items-center space-x-2 transition-all ${
                    isActive
                      ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/20'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span className="hidden sm:inline">{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Main Content Body */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeTab === 'knowledge' && (
          <KnowledgeBaseView
            repositories={repositories}
            selectedRepoId={selectedRepoId}
            onSelectRepo={(id) => setSelectedRepoId(id)}
            onRefreshData={() => fetchCompiledStats(selectedRepoId)}
          />
        )}

        {activeTab === 'rules' && (
          <RuleStudioView
            selectedRepoId={selectedRepoId}
            onRefreshData={() => fetchCompiledStats(selectedRepoId)}
          />
        )}

        {activeTab === 'playground' && (
          <PlaygroundView selectedRepoId={selectedRepoId} />
        )}

        {activeTab === 'integrations' && (
          <IntegrationsView selectedRepoId={selectedRepoId} />
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800/80 bg-slate-900/50 py-4 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>CONQUEXT Shared Intelligence Layer v1.0.0</span>
          <span className="flex items-center gap-2">
            <Activity className="w-3.5 h-3.5 text-emerald-400" /> All Models Synchronized (ChatGPT, Claude, Gemini, Agents)
          </span>
        </div>
      </footer>
    </div>
  );
};
