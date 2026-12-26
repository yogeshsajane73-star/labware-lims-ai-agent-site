import { Fragment, useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import {
  AlertCircle,
  Bot,
  FileDown,
  Loader2,
  RotateCcw,
  Send,
  User,
} from 'lucide-react';
import { AGENT_QUICK_PROMPTS, KNOWLEDGE_CATEGORIES } from '../data/labwareKnowledge';
import { downloadAgentAnswerPdf, downloadAgentSessionPdf } from '../utils/pdfExport';
import { CodeBlock } from './CodeBlock';

export interface AgentMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  focusArea?: string;
}

export interface ExternalAgentTrigger {
  id: number;
  prompt: string;
  focusArea: string;
}

interface AiAgentConsoleProps {
  externalTrigger: ExternalAgentTrigger | null;
}

const FOCUS_OPTIONS = ['All-Round LabWare LIMS', ...KNOWLEDGE_CATEGORIES.slice(1)];

const INITIAL_ASSISTANT_MESSAGE: AgentMessage = {
  id: 'welcome-msg',
  role: 'model',
  focusArea: 'All-Round LabWare LIMS',
  text: `Welcome to the **AIwithYogesh LabWare LIMS AI Agent**. Ask any question in depth about LabWare LIMS v6/v7/v8—including LIMS Basic subroutines, SQL schema joins across \`SAMPLE\` / \`TEST\` / \`RESULT\`, Visual Workflows, OOS investigations, LabStation instrument parsing, SAP QM interfaces, Stability studies, ELN, or 21 CFR Part 11 compliance. Every answer can be downloaded directly as a formatted PDF.`,
};

function renderInlineFormatting(line: string) {
  const tokens = line.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return tokens.map((token, idx) => {
    if (token.startsWith('**') && token.endsWith('**')) {
      return (
        <strong key={idx} className="font-semibold text-slate-900 dark:text-white">
          {token.slice(2, -2)}
        </strong>
      );
    }
    if (token.startsWith('`') && token.endsWith('`')) {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 mx-0.5 rounded bg-slate-100 dark:bg-slate-800 font-mono text-[13px] text-sky-700 dark:text-sky-300"
        >
          {token.slice(1, -1)}
        </code>
      );
    }
    return <Fragment key={idx}>{token}</Fragment>;
  });
}

function FormattedAgentText({ content }: { content: string }) {
  const segments = content.split(/(```[\s\S]*?```)/g);

  return (
    <div className="space-y-3 text-sm sm:text-[15px] leading-relaxed text-slate-700 dark:text-slate-200">
      {segments.map((segment, segIdx) => {
        if (segment.startsWith('```') && segment.endsWith('```')) {
          const raw = segment.slice(3, -3);
          const firstNewline = raw.indexOf('\n');
          const lang = firstNewline !== -1 ? raw.slice(0, firstNewline).trim() : '';
          const code = firstNewline !== -1 ? raw.slice(firstNewline + 1).trimEnd() : raw.trim();
          return (
            <div key={segIdx} className="my-2">
              <CodeBlock
                title={lang ? `${lang.toUpperCase()} Snippet` : 'Code Output'}
                language={lang || undefined}
                code={code}
              />
            </div>
          );
        }

        const lines = segment.split('\n');
        return (
          <div key={segIdx} className="space-y-2">
            {lines.map((rawLine, lineIdx) => {
              const line = rawLine.trimEnd();
              if (!line.trim()) return null;

              if (line.startsWith('### ')) {
                return (
                  <h4
                    key={lineIdx}
                    className="font-display font-semibold text-base text-slate-900 dark:text-white pt-2"
                  >
                    {renderInlineFormatting(line.slice(4))}
                  </h4>
                );
              }
              if (line.startsWith('## ') || line.startsWith('# ')) {
                const headingText = line.replace(/^#{1,3}\s+/, '');
                return (
                  <h3
                    key={lineIdx}
                    className="font-display font-bold text-base sm:text-lg text-slate-900 dark:text-white pt-2"
                  >
                    {renderInlineFormatting(headingText)}
                  </h3>
                );
              }

              if (/^[-*]\s+/.test(line.trimStart())) {
                const text = line.trimStart().replace(/^[-*]\s+/, '');
                return (
                  <div key={lineIdx} className="flex items-start gap-2.5 pl-1">
                    <span
                      className="mt-2 w-1.5 h-1.5 rounded-full bg-sky-600 dark:bg-sky-400 shrink-0"
                      aria-hidden="true"
                    />
                    <div>{renderInlineFormatting(text)}</div>
                  </div>
                );
              }

              if (/^\d+\.\s+/.test(line.trimStart())) {
                const match = line.trimStart().match(/^(\d+\.)\s+(.*)$/);
                if (match) {
                  return (
                    <div key={lineIdx} className="flex items-start gap-2.5 pl-1">
                      <span className="font-mono text-xs font-semibold text-sky-700 dark:text-sky-400 mt-1 shrink-0 tabular-nums">
                        {match[1]}
                      </span>
                      <div>{renderInlineFormatting(match[2])}</div>
                    </div>
                  );
                }
              }

              return <p key={lineIdx}>{renderInlineFormatting(line)}</p>;
            })}
          </div>
        );
      })}
    </div>
  );
}

export function AiAgentConsole({ externalTrigger }: AiAgentConsoleProps) {
  const [messages, setMessages] = useState<AgentMessage[]>([INITIAL_ASSISTANT_MESSAGE]);
  const [input, setInput] = useState('');
  const [focusArea, setFocusArea] = useState<string>('All-Round LabWare LIMS');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const lastTriggerIdRef = useRef<number | null>(null);

  const sendMessage = async (promptText: string, overrideFocus?: string) => {
    const trimmed = promptText.trim();
    if (!trimmed || isLoading) return;

    const activeFocus = overrideFocus || focusArea;
    if (overrideFocus) {
      setFocusArea(overrideFocus);
    }

    setErrorMsg(null);
    const userMsg: AgentMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: trimmed,
      focusArea: activeFocus,
    };

    const historyPayload = messages
      .filter((m) => m.id !== INITIAL_ASSISTANT_MESSAGE.id)
      .map((m) => ({ role: m.role, text: m.text }));

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);

    try {
      const response = await fetch('/api/agent/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          focusArea: activeFocus,
          history: historyPayload,
        }),
      });

      const data = (await response.json()) as { reply?: string; error?: string };

      if (!response.ok || !data.reply) {
        setErrorMsg(
          data.error || 'Failed to receive a response from the LabWare LIMS AI Agent.'
        );
        return;
      }

      const assistantMsg: AgentMessage = {
        id: `model-${Date.now()}`,
        role: 'model',
        text: data.reply,
        focusArea: activeFocus,
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch {
      setErrorMsg(
        'Network error while contacting the LabWare LIMS AI Agent. Please try again.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (!externalTrigger || externalTrigger.id === lastTriggerIdRef.current) return;
    lastTriggerIdRef.current = externalTrigger.id;
    void sendMessage(externalTrigger.prompt, externalTrigger.focusArea);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [externalTrigger]);

  useEffect(() => {
    const el = scrollContainerRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages, isLoading]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  const handleReset = () => {
    setMessages([INITIAL_ASSISTANT_MESSAGE]);
    setErrorMsg(null);
    setInput('');
  };

  const hasConversation = messages.length > 1;

  return (
    <section
      id="agent"
      className="py-16 sm:py-20 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/40"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Context & Quick Prompt Column */}
          <div className="lg:col-span-4 space-y-6">
            <div>
              <p className="text-xs font-mono tracking-wider uppercase text-sky-600 dark:text-sky-400 mb-2">
                Interactive AI Specialist
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white text-balance">
                LabWare LIMS AI Agent
              </h2>
              <p className="mt-3 text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                Select a domain focus and ask any LabWare LIMS question. Export any individual
                answer or your full Q&amp;A session as a clean PDF document.
              </p>
            </div>

            <div className="space-y-2">
              <label
                htmlFor="focus-area-select"
                className="block text-xs font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400"
              >
                Domain Focus
              </label>
              <select
                id="focus-area-select"
                value={focusArea}
                onChange={(e) => setFocusArea(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
              >
                {FOCUS_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2.5">
              <div className="text-xs font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Sample Technical Prompts
              </div>
              <div className="space-y-2">
                {AGENT_QUICK_PROMPTS.map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    disabled={isLoading}
                    onClick={() => void sendMessage(item.prompt, item.focusArea)}
                    className="w-full text-left p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 hover:border-sky-500 dark:hover:border-sky-500 transition-colors disabled:opacity-60 cursor-pointer"
                  >
                    <div className="text-xs font-mono text-sky-700 dark:text-sky-400 mb-1">
                      {item.focusArea}
                    </div>
                    <div className="text-sm font-medium text-slate-900 dark:text-white">
                      {item.label}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right Live Console */}
          <div className="lg:col-span-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 flex flex-col overflow-hidden">
            {/* Console Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/60">
              <div className="flex items-center gap-2.5 min-w-0">
                <Bot className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
                <span className="font-display font-semibold text-sm text-slate-900 dark:text-white truncate">
                  AIwithYogesh Agent
                </span>
                <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
                  ·
                </span>
                <span className="text-xs font-mono text-slate-500 dark:text-slate-400 truncate">
                  {focusArea}
                </span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={!hasConversation}
                  onClick={() => downloadAgentSessionPdf(messages)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-sky-500 hover:text-sky-700 dark:hover:text-sky-300 disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <FileDown className="w-3.5 h-3.5" />
                  <span>Export Session PDF</span>
                </button>
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>New Session</span>
                </button>
              </div>
            </div>

            {/* Messages Area */}
            <div
              ref={scrollContainerRef}
              className="p-5 space-y-5 h-[500px] overflow-y-auto"
            >
              {messages.map((msg, msgIndex) => {
                const precedingUserMsg =
                  msg.role === 'model' && msgIndex > 0 && messages[msgIndex - 1]?.role === 'user'
                    ? messages[msgIndex - 1].text
                    : undefined;

                return (
                  <div
                    key={msg.id}
                    className={`flex items-start gap-3.5 ${
                      msg.role === 'user' ? 'justify-end' : 'justify-start'
                    }`}
                  >
                    {msg.role === 'model' && (
                      <div className="w-8 h-8 rounded-lg bg-sky-600 text-white flex items-center justify-center shrink-0 mt-0.5">
                        <Bot className="w-4 h-4" />
                      </div>
                    )}

                    <div
                      className={`max-w-[88%] rounded-xl px-4 py-3.5 ${
                        msg.role === 'user'
                          ? 'bg-slate-900 dark:bg-sky-700 text-white text-sm sm:text-[15px]'
                          : 'bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800'
                      }`}
                    >
                      {msg.role === 'user' ? (
                        <p className="leading-relaxed whitespace-pre-wrap">{msg.text}</p>
                      ) : (
                        <div className="space-y-3">
                          <FormattedAgentText content={msg.text} />
                          {msg.id !== INITIAL_ASSISTANT_MESSAGE.id && (
                            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end">
                              <button
                                type="button"
                                onClick={() =>
                                  downloadAgentAnswerPdf(
                                    precedingUserMsg,
                                    msg.text,
                                    msg.focusArea || focusArea
                                  )
                                }
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-sky-500 hover:text-sky-700 dark:hover:text-sky-300 transition-colors cursor-pointer"
                              >
                                <FileDown className="w-3.5 h-3.5" />
                                <span>Download Answer PDF</span>
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {msg.role === 'user' && (
                      <div className="w-8 h-8 rounded-lg bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center justify-center shrink-0 mt-0.5">
                        <User className="w-4 h-4" />
                      </div>
                    )}
                  </div>
                );
              })}

              {isLoading && (
                <div className="flex items-start gap-3.5">
                  <div className="w-8 h-8 rounded-lg bg-sky-600 text-white flex items-center justify-center shrink-0">
                    <Bot className="w-4 h-4" />
                  </div>
                  <div className="rounded-xl px-4 py-3.5 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 inline-flex items-center gap-2.5 text-sm text-slate-600 dark:text-slate-300">
                    <Loader2 className="w-4 h-4 animate-spin text-sky-600 dark:text-sky-400" />
                    <span>Analyzing LabWare LIMS architecture &amp; preparing accurate response...</span>
                  </div>
                </div>
              )}
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="mx-5 mb-3 px-4 py-3 rounded-lg border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 text-xs sm:text-sm text-rose-800 dark:text-rose-200 flex items-start gap-2.5"
              >
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-rose-600 dark:text-rose-400" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Input Form */}
            <form
              onSubmit={handleSubmit}
              className="p-4 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/60 flex items-end gap-3"
            >
              <textarea
                rows={2}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    void sendMessage(input);
                  }
                }}
                placeholder="Ask any LabWare LIMS question (e.g., How do I write a Prompt Rule on SAMPLE login?)..."
                aria-label="Ask the LabWare LIMS AI Agent"
                className="flex-1 resize-none px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
              <button
                type="submit"
                disabled={isLoading || !input.trim()}
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium rounded-lg bg-sky-600 text-white hover:bg-sky-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>Ask Agent</span>
              </button>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
