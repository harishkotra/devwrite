import React, { useState, useRef, useEffect } from 'react';
import { Send, Zap, FileText } from 'lucide-react';
import AgentStatus from './components/AgentStatus';

function App() {
  const [prompt, setPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [updates, setUpdates] = useState([]);
  const [finalOutput, setFinalOutput] = useState('');
  const outputRef = useRef(null);

  const defaultPrompts = [
    "Write a landing page for a dev tool",
    "Explain Quantum Computing to a 5 year old",
    "Write a blog post about the future of AI Agents",
    "Create a README for a python web scraper"
  ];

  const handleGenerate = async () => {
    if (!prompt.trim()) return;

    setIsGenerating(true);
    setUpdates([]);
    setFinalOutput('');

    try {
      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ prompt }),
      });

      const reader = response.body.getReader();
      const decoder = new TextDecoder();

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value);
        const lines = chunk.split('\n\n');

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const dataStr = line.replace('data: ', '');
            try {
              const data = JSON.parse(dataStr);

              if (data.type === 'done') {
                setIsGenerating(false);
              } else if (data.type === 'complete') {
                setFinalOutput(data.output);
              } else {
                setUpdates(prev => [...prev, data]);
                // Auto scroll
                if (outputRef.current) {
                  outputRef.current.scrollTop = outputRef.current.scrollHeight;
                }
              }
            } catch (e) {
              console.error('Error parsing SSE:', e);
            }
          }
        }
      }
    } catch (error) {
      console.error('Generation failed:', error);
      setIsGenerating(false);
      setUpdates(prev => [...prev, { type: 'status', message: `Error: ${error.message}` }]);
    }
  };

  return (
    <>
      <div className="header">
        <h1>devwrite <span style={{ fontSize: '1rem', verticalAlign: 'super', opacity: 0.5 }}>beta</span></h1>
        <p>Planner → Executor → Critic Agent Loop</p>
        <p style={{ maxWidth: '600px', lineHeight: '1.5', color: 'var(--text-secondary)' }}>
          An agentic writing assistant powered by Ollama. It uses a three-stage loop (Plan, Execute, Critique) to generate high-quality, refined content for your dev tools and projects.
        </p>

      </div>

      <div className="container">

        {/* Input Column */}
        <div className="card input-section">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
            <Zap className="text-yellow-400" size={20} />
            <h2>Input</h2>
          </div>

          <textarea
            placeholder="What do you want to build today?"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            disabled={isGenerating}
          />

          <div className="quick-prompts">
            {defaultPrompts.map((p, i) => (
              <button
                key={i}
                className="prompt-chip"
                onClick={() => setPrompt(p)}
                disabled={isGenerating}
              >
                {p}
              </button>
            ))}
          </div>

          <div style={{ marginTop: 'auto' }}>
            <button
              className="action-btn"
              style={{ width: '100%' }}
              onClick={handleGenerate}
              disabled={isGenerating || !prompt}
            >
              {isGenerating ? 'Agents Working...' : 'Generate Content'}
              {!isGenerating && <Send size={18} />}
            </button>
          </div>
        </div>

        {/* Output Column */}
        <div className="card output-section" ref={outputRef}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem', position: 'sticky', top: 0, background: 'var(--bg-secondary)', padding: '1rem 0', zIndex: 10, borderBottom: '1px solid var(--border)' }}>
            <FileText className="text-blue-400" size={20} />
            <h2>Live Agent Feed</h2>
          </div>

          <div className="status-feed">
            {updates.length === 0 && !finalOutput && (
              <div style={{ textAlign: 'center', color: 'var(--text-secondary)', marginTop: '20%' }}>
                <p>Ready to start.</p>
                <p style={{ fontSize: '0.9rem', marginTop: '0.5rem' }}>Enter a prompt to see the agents in action.</p>
              </div>
            )}

            {updates.map((update, i) => (
              <AgentStatus key={i} update={update} />
            ))}

            {finalOutput && (
              <div className="markdown-preview">
                <h3 style={{ marginBottom: '1rem', color: 'var(--success)' }}>Final Output</h3>
                <pre style={{ whiteSpace: 'pre-wrap', fontFamily: 'monospace', background: '#0f172a', padding: '1rem', borderRadius: '8px', fontSize: '0.9rem' }}>
                  {finalOutput}
                </pre>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

export default App;
