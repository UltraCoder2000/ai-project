import React, { useState, useEffect } from 'react';
import { Terminal, Copy, Check, Server, FileCode2, Share2 } from 'lucide-react';

interface IntegrationsViewProps {
  selectedRepoId: string;
}

export const IntegrationsView: React.FC<IntegrationsViewProps> = ({ selectedRepoId }) => {
  const [copiedMcp, setCopiedMcp] = useState(false);
  const [copiedPython, setCopiedPython] = useState(false);
  const [copiedNode, setCopiedNode] = useState(false);
  const [mcpConfig, setMcpConfig] = useState<any>(null);

  useEffect(() => {
    fetch('/api/export/mcp?repositoryId=' + selectedRepoId)
      .then((res) => res.json())
      .then((data) => setMcpConfig(data))
      .catch((e) => console.error('Failed to fetch MCP config', e));
  }, [selectedRepoId]);

  const pythonSnippet = `import requests

# CONQUEXT Python SDK / API Integration Example
CONQUEXT_URL = "http://localhost:3001/api/compile"
payload = {
    "repositoryId": "${selectedRepoId}",
    "categoryFilter": ["document", "api_spec", "workflow"]
}

# Retrieve baseline business context
response = requests.post(CONQUEXT_URL, json=payload).json()
system_prompt = response["promptFormats"]["openaiSystemMessage"]

# Pass directly to OpenAI / Anthropic / Gemini SDK
print("Synchronized CONQUEXT Context Loaded. Ready for Model Execution.")
`;

  const nodeSnippet = `import fetch from 'node-fetch';

// CONQUEXT Node.js SDK Integration Example
async function getConquextContext() {
  const response = await fetch('http://localhost:3001/api/compile', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ repositoryId: '${selectedRepoId}' })
  });
  const data = await response.json();
  return data.promptFormats.claudeSystemPrompt;
}
`;

  const copyToClipboard = (text: string, setter: (v: boolean) => void) => {
    navigator.clipboard.writeText(text);
    setter(true);
    setTimeout(() => setter(false), 2000);
  };

  return (
    <div className="space-y-6">
      <div className="bg-slate-800/80 p-5 rounded-xl border border-slate-700/60">
        <h2 className="text-xl font-bold text-white flex items-center gap-2">
          <Share2 className="w-6 h-6 text-sky-400" /> Model Context Protocol (MCP) & SDK Integrations
        </h2>
        <p className="text-slate-400 text-xs mt-1">
          Connect CONQUEXT directly to Claude Desktop, ChatGPT Custom GPTs, LangChain, LlamaIndex, or custom AI agent pipelines.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* MCP Server Export */}
        <div className="bg-slate-800/60 rounded-xl border border-slate-700 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-white flex items-center gap-2 text-sm">
              <Server className="w-4 h-4 text-emerald-400" /> Model Context Protocol (MCP) Server Config
            </h3>
            <button
              onClick={() => copyToClipboard(JSON.stringify(mcpConfig, null, 2), setCopiedMcp)}
              className="text-xs bg-slate-700 hover:bg-slate-600 text-slate-200 px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-colors"
            >
              {copiedMcp ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedMcp ? 'Copied' : 'Copy JSON'}
            </button>
          </div>
          <p className="text-slate-400 text-xs">
            Export this MCP server definition into your local Claude Desktop config or custom agent host to grant native access to CONQUEXT knowledge resources.
          </p>
          <pre className="bg-slate-900 p-4 rounded-xl border border-slate-800 text-emerald-400 font-mono text-xs overflow-x-auto max-h-64">
            {mcpConfig ? JSON.stringify(mcpConfig, null, 2) : 'Loading MCP JSON...'}
          </pre>
        </div>

        {/* Python SDK */}
        <div className="bg-slate-800/60 rounded-xl border border-slate-700 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-white flex items-center gap-2 text-sm">
              <FileCode2 className="w-4 h-4 text-amber-400" /> Python Integration Snippet
            </h3>
            <button
              onClick={() => copyToClipboard(pythonSnippet, setCopiedPython)}
              className="text-xs bg-slate-700 hover:bg-slate-600 text-slate-200 px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-colors"
            >
              {copiedPython ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedPython ? 'Copied' : 'Copy Code'}
            </button>
          </div>
          <p className="text-slate-400 text-xs">
            Query the compiled prompt format directly inside Python agentic workflows.
          </p>
          <pre className="bg-slate-900 p-4 rounded-xl border border-slate-800 text-amber-300 font-mono text-xs overflow-x-auto max-h-64">
            {pythonSnippet}
          </pre>
        </div>
      </div>

      {/* Node Snippet */}
      <div className="bg-slate-800/60 rounded-xl border border-slate-700 p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-white flex items-center gap-2 text-sm">
            <Terminal className="w-4 h-4 text-purple-400" /> Node.js / TypeScript Integration
          </h3>
          <button
            onClick={() => copyToClipboard(nodeSnippet, setCopiedNode)}
            className="text-xs bg-slate-700 hover:bg-slate-600 text-slate-200 px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-colors"
          >
            {copiedNode ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            {copiedNode ? 'Copied' : 'Copy Code'}
          </button>
        </div>
        <pre className="bg-slate-900 p-4 rounded-xl border border-slate-800 text-purple-300 font-mono text-xs overflow-x-auto">
          {nodeSnippet}
        </pre>
      </div>
    </div>
  );
};
