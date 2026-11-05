import React, { useState, useEffect, useRef } from 'react';
import {
  Bot,
  Send,
  Sparkles,
  ChevronDown,
  ChevronUp,
  Cpu,
  Clock,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
} from 'lucide-react';
import { GlassCard } from '../components/common/GlassCard';
import { api } from '../services/api';
import { AIMessage } from '../types';

export const AIAssistantPage: React.FC = () => {
  const [messages, setMessages] = useState<AIMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content:
        'Hello Rahul! I am **FinWell AI**, your deterministic financial intelligence assistant. I analyze your reconciled bank, credit card, and UPI records, calculate exact metrics using our verified TypeScript engine, and explain insights clearly. What would you like to explore today?',
      model: 'FinWell Core',
      is_fallback: false,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [aiStatus, setAiStatus] = useState<{ connected: boolean; models: string[]; url: string }>({
    connected: false,
    models: [],
    url: 'http://localhost:11434',
  });
  const [expandedTrace, setExpandedTrace] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    api.getAiStatus().then(setAiStatus);
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const quickPrompts = [
    'How much did I spend this month?',
    'What is my largest spending category?',
    'How am I doing on savings and debt?',
    'Should I prepay ₹3,00,000 on my loan or invest?',
    'What was the impact of transaction reconciliation?',
    'Calculate EMI for 10 Lakhs at 8.75% for 120 months',
  ];

  const handleSend = async (questionText?: string) => {
    const text = questionText || input.trim();
    if (!text || loading) return;

    const userMsg: AIMessage = {
      id: `usr_${Date.now()}`,
      role: 'user',
      content: text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const res = await api.sendChatMessage(text);
      const assistantMsg: AIMessage = {
        id: `ai_${Date.now()}`,
        role: 'assistant',
        content: res.answer,
        trace: res.trace,
        model: res.model,
        is_fallback: res.is_fallback,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err: any) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err_${Date.now()}`,
          role: 'assistant',
          content: 'Sorry, I encountered an issue processing your request. Please ensure the backend is active.',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Status Indicator */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-brand-violet/10 border border-brand-violet/30 text-brand-violet text-[11px] font-semibold mb-1">
            <Sparkles className="w-3 h-3" />
            Function Calling Architecture
          </div>
          <h1 className="text-xl font-bold text-white tracking-tight">AI Financial Assistant</h1>
          <p className="text-xs text-slate-400">
            AI understands intent & explains. The deterministic engine calculates. Zero hallucinations.
          </p>
        </div>

        {/* AI Engine Status Pill */}
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-surface-elevated border border-border-subtle text-xs">
          <div
            className={`w-2 h-2 rounded-full ${
              aiStatus.connected ? 'bg-brand-emerald animate-pulse' : 'bg-amber-400'
            }`}
          />
          <span className="text-slate-300">
            {aiStatus.connected ? (
              <>Ollama Active: <strong className="text-emerald-400">{aiStatus.models[0] || 'gemma'}</strong></>
            ) : (
              <>Deterministic Engine Fallback (Ollama offline)</>
            )}
          </span>
        </div>
      </div>

      {/* Main Chat Container */}
      <GlassCard className="p-0 flex flex-col h-[600px] overflow-hidden">
        {/* Messages Stream */}
        <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-4">
          {messages.map((m) => (
            <div
              key={m.id}
              className={`flex gap-3 max-w-3xl ${m.role === 'user' ? 'ml-auto flex-row-reverse' : ''}`}
            >
              {/* Avatar */}
              <div
                className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 text-xs font-bold ${
                  m.role === 'user'
                    ? 'bg-brand-blue text-slate-950 shadow-glow-blue'
                    : 'bg-gradient-to-tr from-brand-emerald to-brand-violet text-slate-950 shadow-glow-emerald'
                }`}
              >
                {m.role === 'user' ? 'RS' : <Bot className="w-4 h-4" />}
              </div>

              {/* Message Content */}
              <div
                className={`space-y-2 rounded-2xl p-4 text-xs leading-relaxed ${
                  m.role === 'user'
                    ? 'bg-brand-blue/15 text-slate-100 border border-brand-blue/30'
                    : 'bg-surface-elevated/80 text-slate-200 border border-border-subtle'
                }`}
              >
                <div
                  className="prose prose-invert prose-sm text-xs"
                  dangerouslySetInnerHTML={{
                    __html: m.content
                      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
                      .replace(/\n/g, '<br/>'),
                  }}
                />

                {/* Verifiable Tool Execution Trace */}
                {m.trace && (
                  <div className="pt-2 mt-2 border-t border-border-subtle/60">
                    <button
                      onClick={() =>
                        setExpandedTrace(expandedTrace === m.id ? null : m.id)
                      }
                      className="flex items-center gap-1.5 text-[10px] font-mono font-semibold text-brand-emerald hover:underline"
                    >
                      <Cpu className="w-3 h-3" />
                      <span>
                        Verified Tool: {m.trace.tool} ({m.trace.execution_time_ms}ms)
                      </span>
                      {expandedTrace === m.id ? (
                        <ChevronUp className="w-3 h-3" />
                      ) : (
                        <ChevronDown className="w-3 h-3" />
                      )}
                    </button>

                    {expandedTrace === m.id && (
                      <div className="mt-2 p-3 rounded-lg bg-surface border border-border-subtle font-mono text-[10px] text-slate-300 space-y-2">
                        <div className="text-slate-400"># Server-side Tool Execution Arguments:</div>
                        <pre className="text-sky-300 bg-surface-elevated/70 p-2 rounded overflow-x-auto">
                          {JSON.stringify(m.trace.args, null, 2)}
                        </pre>
                        <div className="text-slate-400"># Deterministic Engine Result JSON:</div>
                        <pre className="text-emerald-300 bg-surface-elevated/70 p-2 rounded overflow-x-auto">
                          {JSON.stringify(m.trace.result, null, 2)}
                        </pre>
                      </div>
                    )}
                  </div>
                )}

                {/* Footer Metadata */}
                <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1">
                  <span>{m.timestamp}</span>
                  {m.model && (
                    <span className="font-mono text-slate-400">
                      via {m.model}
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex gap-3 max-w-md">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-brand-emerald to-brand-violet text-slate-950 flex items-center justify-center shrink-0">
                <Bot className="w-4 h-4 animate-spin" />
              </div>
              <div className="p-4 rounded-2xl bg-surface-elevated border border-border-subtle text-xs text-slate-400 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-brand-emerald animate-ping" />
                <span>Routing to deterministic financial tool and generating verified explanation...</span>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Quick Prompts Bar */}
        <div className="p-3 border-t border-border-subtle bg-surface/50 overflow-x-auto flex gap-2">
          {quickPrompts.map((q) => (
            <button
              key={q}
              onClick={() => handleSend(q)}
              className="px-2.5 py-1 rounded-lg bg-surface-elevated hover:bg-surface-hover border border-border-subtle text-[11px] text-slate-300 hover:text-white shrink-0 transition-colors"
            >
              {q}
            </button>
          ))}
        </div>

        {/* Input Bar */}
        <div className="p-4 border-t border-border-subtle bg-surface-elevated/70 flex gap-3">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            placeholder="Ask about expenses, prepaying loans, investments, savings rate..."
            className="flex-1 bg-surface border border-border-subtle rounded-xl px-4 py-2.5 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-brand-emerald"
          />
          <button
            onClick={() => handleSend()}
            disabled={!input.trim() || loading}
            className="px-5 py-2.5 rounded-xl bg-brand-emerald text-slate-950 font-semibold text-xs hover:bg-emerald-400 transition-all shadow-glow-emerald disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5"
          >
            <span>Send</span>
            <Send className="w-3.5 h-3.5" />
          </button>
        </div>
      </GlassCard>
    </div>
  );
};

