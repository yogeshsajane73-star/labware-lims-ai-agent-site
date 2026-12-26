import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  BookOpen,
  FileDown,
  FlaskConical,
  MessageSquare,
  Search,
} from 'lucide-react';
import {
  KNOWLEDGE_ARTICLES,
  KNOWLEDGE_CATEGORIES,
  type KnowledgeCategory,
} from '../data/labwareKnowledge';
import { downloadAllArticlesPdf, downloadArticlePdf } from '../utils/pdfExport';
import { CodeBlock } from './CodeBlock';

interface KnowledgeBaseSectionProps {
  onAskAgent: (prompt: string, focusArea: string) => void;
}

interface VisualDomainCard {
  id: string;
  articleId: string;
  category: Exclude<KnowledgeCategory, 'All Topics'>;
  title: string;
  caption: string;
  imageSrc: string;
  imageAlt: string;
}

const VISUAL_DOMAIN_CARDS: VisualDomainCard[] = [
  {
    id: 'vis-instrument',
    articleId: 'labstation-sap-qm-integrations',
    category: 'Integrations & LabStation',
    title: 'LabStation & HPLC Integration',
    caption: 'Sequence worklists, RS232 capture, and Empower/Chromeleon parsing.',
    imageSrc: `${import.meta.env.BASE_URL}src/assets/images/lims_instrument_integration_1797052886218.jpg`,
    imageAlt: 'HPLC analytical chromatography instruments integrated with LabWare LabStation',
  },
  {
    id: 'vis-workflow',
    articleId: 'visual-workflows-and-oos',
    category: 'Workflows & OOS',
    title: 'QC Review & OOS Governance',
    caption: 'Visual Workflow gates, Phase I/II investigations, and linked retests.',
    imageSrc: `${import.meta.env.BASE_URL}src/assets/images/lims_workflow_lab_1797052888781.jpg`,
    imageAlt: 'QC analyst reviewing structured LabWare LIMS sample test records',
  },
  {
    id: 'vis-stability',
    articleId: 'stability-ich-q1a-eln',
    category: 'Stability & ELN',
    title: 'ICH Stability Chambers',
    caption: 'Automated pull windows, chamber inventory, and 25°C/40°C protocols.',
    imageSrc: `${import.meta.env.BASE_URL}src/assets/images/lims_stability_chambers_1797156839504.jpg`,
    imageAlt: 'Pharmaceutical ICH stability walk-in environmental chambers with telemetry display',
  },
  {
    id: 'vis-eln',
    articleId: 'stability-ich-q1a-eln',
    category: 'Stability & ELN',
    title: 'ELN & Microbalance Capture',
    caption: 'Validated step-by-step execution bound directly to RESULT rows.',
    imageSrc: `${import.meta.env.BASE_URL}src/assets/images/lims_eln_workstation_1797156839455.jpg`,
    imageAlt: 'QC analyst weighing sample on microbalance connected to LabWare ELN tablet',
  },
  {
    id: 'vis-compliance',
    articleId: 'compliance-21cfr11-alcoa-reporting',
    category: 'Compliance & Reporting',
    title: '21 CFR Part 11 & COA Review',
    caption: 'Electronic signatures, ALCOA+ audit trails, and Crystal/Jaspersoft COAs.',
    imageSrc: `${import.meta.env.BASE_URL}src/assets/images/lims_compliance_audit_1797156841368.jpg`,
    imageAlt: 'QA reviewer verifying electronic signature audit trails and batch COA',
  },
];

export function KnowledgeBaseSection({ onAskAgent }: KnowledgeBaseSectionProps) {
  const [selectedCategory, setSelectedCategory] = useState<KnowledgeCategory>('All Topics');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeArticleId, setActiveArticleId] = useState<string>(KNOWLEDGE_ARTICLES[0].id);
  const [imgErrorMap, setImgErrorMap] = useState<Record<string, boolean>>({});

  const filteredArticles = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return KNOWLEDGE_ARTICLES.filter((article) => {
      const matchesCategory =
        selectedCategory === 'All Topics' || article.category === selectedCategory;
      if (!matchesCategory) return false;
      if (!query) return true;
      return (
        article.title.toLowerCase().includes(query) ||
        article.summary.toLowerCase().includes(query) ||
        article.keyTables.some((t) => t.toLowerCase().includes(query)) ||
        article.sections.some(
          (s) =>
            s.heading.toLowerCase().includes(query) ||
            s.body.toLowerCase().includes(query)
        )
      );
    });
  }, [selectedCategory, searchQuery]);

  const activeArticle =
    filteredArticles.find((a) => a.id === activeArticleId) ??
    filteredArticles[0] ??
    null;

  const handleVisualCardSelect = (card: VisualDomainCard) => {
    setSearchQuery('');
    setSelectedCategory('All Topics');
    setActiveArticleId(card.articleId);
    const readerEl = document.getElementById('kb-reader-anchor');
    if (readerEl) {
      readerEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <section
      id="knowledge-base"
      className="py-16 sm:py-20 border-t border-slate-200 dark:border-slate-800"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
          <div className="max-w-2xl">
            <p className="text-xs font-mono tracking-wider uppercase text-sky-600 dark:text-sky-400 mb-2">
              In-Depth Technical Reference
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white text-balance">
              LabWare LIMS All-Round Knowledge Base
            </h2>
            <p className="mt-3 text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              Explore visual laboratory operations and structured engineering guides. Download any
              individual module or the complete Knowledge Base handbook as a PDF.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full lg:w-auto">
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search modules, tables, LIMS Basic..."
                aria-label="Search LabWare LIMS knowledge base"
                className="w-full pl-10 pr-4 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>

            <button
              type="button"
              onClick={() => downloadAllArticlesPdf(KNOWLEDGE_ARTICLES)}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:border-sky-500 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileDown className="w-4 h-4 text-sky-600 dark:text-sky-400" />
              <span>Download All Guides (PDF)</span>
            </button>
          </div>
        </div>

        {/* Visual Laboratory Domain Showcase */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-10">
          {VISUAL_DOMAIN_CARDS.map((card) => {
            const isActiveTarget = activeArticle?.id === card.articleId;
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => handleVisualCardSelect(card)}
                className={`group text-left rounded-xl border overflow-hidden transition-colors cursor-pointer bg-white dark:bg-slate-900 ${
                  isActiveTarget
                    ? 'border-sky-600 dark:border-sky-400'
                    : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <div className="aspect-[4/3] w-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  {!imgErrorMap[card.id] ? (
                    <img
                      src={card.imageSrc}
                      alt={card.imageAlt}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setImgErrorMap((prev) => ({ ...prev, [card.id]: true }))
                      }
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center p-4 text-slate-500 dark:text-slate-400">
                      <FlaskConical className="w-7 h-7 mb-1.5 text-sky-600" />
                      <span className="text-xs font-medium text-center">{card.title}</span>
                    </div>
                  )}
                </div>
                <div className="p-3.5 space-y-1">
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-sky-700 dark:text-sky-400">
                    <span className="truncate">{card.category}</span>
                    <ArrowUpRight className="w-3.5 h-3.5 shrink-0 opacity-70 group-hover:opacity-100" />
                  </div>
                  <h3 className="font-display font-semibold text-sm text-slate-900 dark:text-white leading-snug">
                    {card.title}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                    {card.caption}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Category Filter Tabs */}
        <div
          id="kb-reader-anchor"
          className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 mb-8"
          role="tablist"
          aria-label="Knowledge base categories"
        >
          {KNOWLEDGE_CATEGORIES.map((category) => {
            const active = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedCategory(category)}
                className={`px-3 py-1.5 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>

        {filteredArticles.length === 0 ? (
          <div className="p-10 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-center space-y-3">
            <p className="text-base font-medium text-slate-900 dark:text-white">
              No knowledge modules matched "{searchQuery}"
            </p>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Clear your search filter or ask the AIwithYogesh LabWare Agent directly.
            </p>
            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('All Topics');
                }}
                className="px-4 py-2 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Reset Filters
              </button>
              <button
                type="button"
                onClick={() =>
                  onAskAgent(
                    `Explain ${searchQuery} in the context of LabWare LIMS architecture and configuration.`,
                    'All-Round LabWare LIMS'
                  )
                }
                className="px-4 py-2 text-sm font-medium rounded-lg bg-sky-600 text-white hover:bg-sky-700 transition-colors cursor-pointer"
              >
                Ask AI Agent Instead
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Topic Index */}
            <div className="lg:col-span-4 space-y-3">
              {filteredArticles.map((article, idx) => {
                const isSelected = activeArticle?.id === article.id;
                return (
                  <button
                    key={article.id}
                    type="button"
                    onClick={() => setActiveArticleId(article.id)}
                    className={`w-full text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-white dark:bg-slate-900 border-sky-600 dark:border-sky-400 shadow-sm'
                        : 'bg-white/60 dark:bg-slate-900/50 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mb-1.5">
                      <span className="font-mono tabular-nums">
                        0{idx + 1}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{article.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{article.readTime}</span>
                    </div>
                    <h3 className="font-display font-semibold text-base text-slate-900 dark:text-white leading-snug">
                      {article.title}
                    </h3>
                    <p className="mt-1.5 text-xs sm:text-sm text-slate-600 dark:text-slate-400 line-clamp-2">
                      {article.summary}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Right Deep-Dive Reader */}
            {activeArticle && (
              <article className="lg:col-span-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-8">
                <header className="pb-6 border-b border-slate-200 dark:border-slate-800 space-y-4">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-medium text-sky-700 dark:text-sky-400">
                      {activeArticle.category}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{activeArticle.versionScope}</span>
                    <span aria-hidden="true">·</span>
                    <span>{activeArticle.difficulty}</span>
                    <span aria-hidden="true">·</span>
                    <span>{activeArticle.readTime}</span>
                  </div>

                  <h3 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white leading-tight text-balance">
                    {activeArticle.title}
                  </h3>

                  <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                    {activeArticle.summary}
                  </p>

                  <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                    <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
                      Tables:{' '}
                      <span className="text-slate-800 dark:text-slate-200">
                        {activeArticle.keyTables.join(' · ')}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => downloadArticlePdf(activeArticle)}
                        className="inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 hover:border-sky-500 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <FileDown className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                        <span>Download PDF</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          onAskAgent(activeArticle.agentPrompt, activeArticle.category)
                        }
                        className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium rounded-lg bg-sky-600 text-white hover:bg-sky-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <MessageSquare className="w-4 h-4" />
                        <span>Ask AI Agent</span>
                      </button>
                    </div>
                  </div>
                </header>

                <div className="space-y-8">
                  {activeArticle.sections.map((section) => (
                    <section key={section.heading} className="space-y-3">
                      <h4 className="text-lg font-semibold text-slate-900 dark:text-white">
                        {section.heading}
                      </h4>
                      <p className="text-sm sm:text-base text-slate-700 dark:text-slate-300 leading-relaxed">
                        {section.body}
                      </p>

                      {section.bullets && (
                        <ul className="space-y-2 pt-1">
                          {section.bullets.map((bullet) => (
                            <li
                              key={bullet}
                              className="flex items-start gap-2.5 text-sm sm:text-base text-slate-700 dark:text-slate-300 leading-relaxed"
                            >
                              <span
                                className="mt-2 w-1.5 h-1.5 rounded-full bg-sky-600 dark:bg-sky-400 shrink-0"
                                aria-hidden="true"
                              />
                              <span>{bullet}</span>
                            </li>
                          ))}
                        </ul>
                      )}

                      {section.code && (
                        <div className="pt-2">
                          <CodeBlock
                            title={section.codeTitle}
                            language={section.codeLanguage}
                            code={section.code}
                          />
                        </div>
                      )}
                    </section>
                  ))}
                </div>

                <footer className="p-5 rounded-lg border border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/20 space-y-2.5">
                  <div className="flex items-center gap-2 text-sm font-semibold text-amber-900 dark:text-amber-200">
                    <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                    <span>Common Implementation Pitfalls to Avoid</span>
                  </div>
                  <ul className="space-y-1.5 text-sm text-amber-950/90 dark:text-amber-100/90">
                    {activeArticle.pitfalls.map((pitfall) => (
                      <li key={pitfall} className="flex items-start gap-2">
                        <span aria-hidden="true">–</span>
                        <span>{pitfall}</span>
                      </li>
                    ))}
                  </ul>
                </footer>

                <div className="pt-2 flex items-center justify-between gap-4 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                  <span className="inline-flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>Module ID: {activeArticle.id}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => downloadArticlePdf(activeArticle)}
                    className="font-medium text-sky-700 dark:text-sky-400 hover:underline cursor-pointer"
                  >
                    Save this module as PDF
                  </button>
                </div>
              </article>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
