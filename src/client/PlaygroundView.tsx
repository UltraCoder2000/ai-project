import React, { useState } from 'react';
import { Bot, Send, Sparkles, Layers, Cpu, CheckCircle2, ArrowRight } from 'lucide-react';

interface PlaygroundViewProps {
  selectedRepoId: string;
}

export const PlaygroundView: React.FC<PlaygroundViewProps> = ({ selectedRepoId }) => {
  const [prompt, setPrompt] = useState('How do I track a shipment using the API and what is our SLA tier for Enterprise customers?');
  const [loading, setLoading] = useState(false);
  const [selectedModels, setSelectedModels] = useState<string[]>(['gpt-4o', 'claude-3-5-sonnet', 'gemini-1-5-pro']);
  const [results, setResults] = useState<Record<string, any>>({});
  const [activeTabModel, setActiveTabModel] = useState<string>('gpt-4o');

  const modelConfigs = [
    { id: 'gpt-4o', name: 'ChatGPT (GPT-4o)', provider: 'OpenAI', badge: 'bg-green-500/20 text-green-300 border-green-500/30' },
    { id: 'claude-3-5-sonnet', name: 'Claude 3.5 Sonnet', provider: 'Anthropic', badge: 'bg-amber-500/20 text-amber-300 border-amber-500/30' },
    { id: 'gemini-1-5-pro', name: 'Gemini 1.5 Pro', provider: 'Google AI', badge: 'bg-blue-500/20 text-blue-300 border-blue-500/30' },
    { id: 'custom-agent', name: 'Custom AI Agent Framework', provider: 'CONQUEXT SDK', badge: 'bg-purple-500/20 text-purple-300 border-purple-500/30' }
  ];

  const handleToggleModel = (modelId: string) => {
    if (selectedModels.includes(modelId)) {
      if (selectedModels.length > 1) {
        setSelectedModels(selectedModels.filter((m) => m !== modelId));
      }
    } else {
      setSelectedModels([...selectedModels, modelId]);
    }
  };

  const handleRunCrossModelPrompt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim()) return;

    setLoading(true);
    const newResults: Record<string, any> = {};

    try {
      await Promise.all(
        selectedModels.map(async (model) => {
          const res = await fetch('/api/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              model,
              prompt,
              repositoryId: selectedRepoId
            })
          });
          if (res.ok) {
            const data = await res.json();
            newResults[model] = data;
          }
        })
      );
      setResults(newResults);
      if (!selectedModels.includes(activeTabModel)) {
        setActiveTabModel(selectedModels[0]);
      }
    } catch (err) {
      console.error('Error executing cross-model playground prompt', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-slate-800/80 p-5 rounded-xl border border-slate-700/60 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-purple-400" /> Cross-Model Synchronization Playground
          </h2>
          <p className="text-slate-400 text-xs mt-1">
            Test a single prompt across multiple AI models simultaneously. CONQUEXT automatically compiles and injects uniform context.
          </p>
        </div>

        {/* Model Selection Checkboxes */}
        <div className="flex flex-wrap items-center gap-2">
          {modelConfigs.map((cfg) => (
            <button
              key={cfg.id}
              type="button"
              onClick={() => handleToggleModel(cfg.id)}
              className={`text-xs px-3 py-1.5 rounded-lg border font-medium flex items-center gap-1.5 transition-all ${
                selectedModels.includes(cfg.id)
                  ? 'bg-indigo-600/30 border-indigo-500 text-indigo-200'
                  : 'bg-slate-900 border-slate-700 text-slate-400 hover:border-slate-600'
              }`}
            >
              <Cpu className="w-3.5 h-3.5" />
              {cfg.name}
            </button>
          ))}
        </div>
      </div>

      {/* Input Prompt Form */}
      <form onSubmit={handleRunCrossModelPrompt} className="bg-slate-800/60 p-5 rounded-xl border border-slate-700 space-y-4">
        <div>
          <label className="block text-slate-300 font-medium mb-2 text-sm">
            Enter User Prompt (Context is automatically injected from CONQUEXT):
          </label>
          <div className="relative">
            <textarea
              rows={3}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Ask anything regarding APIs, refund workflows, or customer SLAs..."
              className="w-full bg-slate-900 border border-slate-700 rounded-xl p-4 text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 pr-12 font-sans"
            />
            <button
              type="submit"
              disabled={loading}
              className="absolute right-3 bottom-4 bg-indigo-600 hover:bg-indigo-500 text-white p-2.5 rounded-lg transition-colors shadow-lg disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-slate-400">
          <div className="flex items-center space-x-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>Unified System Context Active for <strong>{selectedModels.length} Models</strong></span>
          </div>
          <span className="text-slate-500">Zero repetitive prompting required</span>
        </div>
      </form>

      {/* Results View */}
      {loading ? (
        <div className="bg-slate-800/40 rounded-xl border border-slate-700/50 p-12 text-center space-y-3">
          <Sparkles className="w-8 h-8 text-indigo-400 animate-spin mx-auto" />
          <p className="text-slate-300 font-medium text-sm">Compiling CONQUEXT Context & Querying Models...</p>
        </div>
      ) : Object.keys(results).length > 0 ? (
        <div className="space-y-4">
          {/* Tab Selection */}
          <div className="flex border-b border-slate-700 space-x-2">
            {selectedModels.map((mId) => {
              const cfg = modelConfigs.find((c) => c.id === mId);
              const res = results[mId];
              return (
                <button
                  key={mId}
                  onClick={() => setActiveTabModel(mId)}
                  className={`py-2.5 px-4 text-sm font-medium border-b-2 flex items-center space-x-2 transition-all ${
                    activeTabModel === mId
                      ? 'border-indigo-500 text-indigo-400 bg-slate-800/40 rounded-t-lg'
                      : 'border-transparent text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Bot className="w-4 h-4" />
                  <span>{cfg?.name || mId}</span>
                  {res && (
                    <span className="text-[10px] bg-slate-700 text-slate-300 px-1.5 py-0.5 rounded font-mono">
                      {res.latencyMs}ms
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Active Model Response Card */}
          {results[activeTabModel] && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Output Content */}
              <div className="lg:col-span-2 bg-slate-800/60 rounded-xl border border-slate-700 p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <Bot className="w-5 h-5 text-indigo-400" />
                    <h3 className="font-bold text-white text-base">
                      {modelConfigs.find((c) => c.id === activeTabModel)?.name} Response
                    </h3>
                  </div>
                  <span className="text-xs text-slate-400">
                    Provider: <strong>{results[activeTabModel].provider}</strong>
                  </span>
                </div>

                <div className="bg-slate-900/90 rounded-xl p-4 border border-slate-800 text-slate-200 text-sm whitespace-pre-wrap font-sans leading-relaxed">
                  {results[activeTabModel].response}
                </div>
              </div>

              {/* Injected Context Snippet & Metadata */}
              <div className="bg-slate-800/60 rounded-xl border border-slate-700 p-5 space-y-4 text-xs">
                <div className="flex items-center space-x-2 text-indigo-300 font-semibold border-b border-slate-700 pb-2">
                  <Layers className="w-4 h-4 text-indigo-400" />
                  <span>CONQUEXT Context Layer Payload</span>
                </div>

                <div>
                  <label className="text-slate-400 font-medium block mb-1">Tokens & Latency</label>
                  <div className="bg-slate-900 p-3 rounded-lg border border-slate-800 space-y-1 font-mono text-[11px] text-slate-300">
                    <div>Context Tokens: {results[activeTabModel].tokenUsage.contextTokens}</div>
                    <div>Completion Tokens: {results[activeTabModel].tokenUsage.completionTokens}</div>
                    <div>Total Tokens: {results[activeTabModel].tokenUsage.totalTokens}</div>
                    <div>Response Time: {results[activeTabModel].latencyMs}ms</div>
                  </div>
                </div>

                <div>
                  <label className="text-slate-400 font-medium block mb-1">Injected Context Preview</label>
                  <pre className="bg-slate-900 p-3 rounded-lg border border-slate-800 text-slate-400 font-mono text-[10px] whitespace-pre-wrap max-h-56 overflow-y-auto">
                    {results[activeTabModel].compiledContextSnippet}
                  </pre>
                </div>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="bg-slate-800/30 border border-slate-800 rounded-xl p-12 text-center text-slate-500 text-sm">
          Select models above and run a prompt to see synchronized context execution in real-time.
        </div>
      )}
    </div>
  );
};
