import { useEffect, useState } from 'react';
import { ArrowDownRight, FlaskConical, Moon, Sun } from 'lucide-react';
import {
  AiAgentConsole,
  type ExternalAgentTrigger,
} from './components/AiAgentConsole';
import { ArchitectureExplorer } from './components/ArchitectureExplorer';
import { InteractiveFaqSection } from './components/InteractiveFaqSection';
import { KnowledgeBaseSection } from './components/KnowledgeBaseSection';
import {
  FAQ_ITEMS,
  KNOWLEDGE_ARTICLES,
  LIFECYCLE_STAGES,
} from './data/labwareKnowledge';

export default function App() {
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      return localStorage.getItem('aiwithyogesh_theme') === 'dark';
    } catch {
      return false;
    }
  });
  const [heroImgError, setHeroImgError] = useState(false);
  const [agentTrigger, setAgentTrigger] = useState<ExternalAgentTrigger | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('aiwithyogesh_theme', isDark ? 'dark' : 'light');
    } catch {
      // Ignore storage failures
    }
  }, [isDark]);

  const handleAskAgent = (prompt: string, focusArea: string) => {
    setAgentTrigger({
      id: Date.now(),
      prompt,
      focusArea,
    });
    const agentEl = document.getElementById('agent');
    if (agentEl) {
      agentEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Strict 3-Zone Top Navigation Bar */}
      <header className="sticky top-0 z-30 bg-white/90 dark:bg-slate-950/90 backdrop-blur border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-element Brand Wordmark */}
          <a
            href="#top"
            className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0"
          >
            AIwithYogesh
          </a>

          {/* Zone 2: 4 Clean Single-Line Nav Links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300"
          >
            <a
              href="#agent"
              className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              AI Agent
            </a>
            <a
              href="#knowledge-base"
              className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Knowledge Base
            </a>
            <a
              href="#architecture"
              className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Architecture
            </a>
            <a
              href="#faq"
              className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Interactive FAQ
            </a>
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => scrollToSection('agent')}
              className="px-4 py-2 text-xs sm:text-sm font-medium text-white bg-sky-600 hover:bg-sky-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Ask LIMS Agent
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* Hero Split Section */}
        <section className="py-12 sm:py-16 lg:py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
              <div className="lg:col-span-6 flex flex-col justify-between space-y-6">
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <p className="text-xs font-mono tracking-wider uppercase text-sky-600 dark:text-sky-400">
                      LabWare LIMS Engineering &amp; AI Knowledge Hub
                    </p>
                    <button
                      type="button"
                      onClick={() => setIsDark((prev) => !prev)}
                      aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {isDark ? (
                        <>
                          <Sun className="w-3.5 h-3.5 text-amber-400" />
                          <span>Light Mode</span>
                        </>
                      ) : (
                        <>
                          <Moon className="w-3.5 h-3.5 text-slate-600" />
                          <span>Dark Mode</span>
                        </>
                      )}
                    </button>
                  </div>

                  <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-[1.12] text-balance">
                    All-Round LabWare LIMS Knowledge &amp; AI Agent
                  </h1>

                  <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
                    Built for LIMS administrators, developers, and QC validation engineers. Explore
                    LIMS Basic patterns, visual laboratory workflows, relational schema maps, get
                    accurate answers from the AIwithYogesh Agent, and download any guide or answer as
                    a formatted PDF.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => scrollToSection('agent')}
                    className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold rounded-lg bg-sky-600 text-white hover:bg-sky-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>Start With AI Agent</span>
                    <ArrowDownRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollToSection('knowledge-base')}
                    className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:border-slate-400 dark:hover:border-slate-600 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>Explore Knowledge Base</span>
                  </button>
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="h-full min-h-[280px] rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
                  {!heroImgError ? (
                    <img
                      src={`${import.meta.env.BASE_URL}src/assets/images/hero_labware_lims_1797052885543.jpg`}
                      alt="Isometric scientific rendering of an automated pharmaceutical QC laboratory connected to LabWare LIMS"
                      referrerPolicy="no-referrer"
                      onError={() => setHeroImgError(true)}
                      className="w-full h-full lg:h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full min-h-[280px] flex flex-col items-center justify-center p-8 bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-400">
                      <FlaskConical className="w-10 h-10 text-sky-600 mb-3" />
                      <p className="font-display font-semibold text-base text-slate-900 dark:text-white">
                        AIwithYogesh LabWare LIMS Platform
                      </p>
                      <p className="text-xs mt-1 text-center max-w-xs">
                        Sample Lifecycle, Master Data, LabStation &amp; GMP Validation Reference
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Full-Width 4-Column Reference Scope Strip */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 pt-2">
              <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                <div className="text-xs font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Knowledge Modules
                </div>
                <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                  {KNOWLEDGE_ARTICLES.length} Core Guides
                </div>
                <div className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                  LIMS Basic, SQL, ELN &amp; LabStation
                </div>
              </div>

              <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                <div className="text-xs font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Interactive FAQ
                </div>
                <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                  {FAQ_ITEMS.length} Deep Answers
                </div>
                <div className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                  Searchable by table, rule, or error
                </div>
              </div>

              <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                <div className="text-xs font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Lifecycle Coverage
                </div>
                <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                  {LIFECYCLE_STAGES.length} Status Gates
                </div>
                <div className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                  Unreceived (U) through Authorized (A)
                </div>
              </div>

              <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                <div className="text-xs font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Portable Reference
                </div>
                <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                  Instant PDF Export
                </div>
                <div className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                  Guides, FAQs, Schemas &amp; AI Answers
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Live AI Agent Section */}
        <AiAgentConsole externalTrigger={agentTrigger} />

        {/* Comprehensive Knowledge Base */}
        <KnowledgeBaseSection onAskAgent={handleAskAgent} />

        {/* Interactive Sample Lifecycle & Schema Explorer */}
        <ArchitectureExplorer onAskAgent={handleAskAgent} />

        {/* Interactive FAQ */}
        <InteractiveFaqSection onAskAgent={handleAskAgent} />
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-sm text-slate-600 dark:text-slate-400">
          <div>
            <span className="font-display font-semibold text-slate-900 dark:text-white">
              AIwithYogesh
            </span>{' '}
            <span aria-hidden="true">·</span> LabWare LIMS Knowledge Base, Interactive FAQ &amp; AI
            Agent
          </div>
          <div className="flex flex-wrap items-center gap-6 text-xs sm:text-sm">
            <a href="#agent" className="hover:text-slate-900 dark:hover:text-white transition-colors">
              AI Agent
            </a>
            <a
              href="#knowledge-base"
              className="hover:text-slate-900 dark:hover:text-white transition-colors"
            >
              Knowledge Base
            </a>
            <a
              href="#architecture"
              className="hover:text-slate-900 dark:hover:text-white transition-colors"
            >
              Architecture
            </a>
            <a href="#faq" className="hover:text-slate-900 dark:hover:text-white transition-colors">
              FAQ
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
