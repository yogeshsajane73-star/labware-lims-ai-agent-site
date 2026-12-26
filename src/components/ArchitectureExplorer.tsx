import { useState } from 'react';
import {
  ArrowRight,
  Database,
  FileDown,
  GitBranch,
  Layers,
  MessageSquare,
  ShieldCheck,
} from 'lucide-react';
import { CORE_SCHEMA_TABLES, LIFECYCLE_STAGES } from '../data/labwareKnowledge';
import { downloadLifecyclePdf, downloadSchemaPdf } from '../utils/pdfExport';
import { CodeBlock } from './CodeBlock';

interface ArchitectureExplorerProps {
  onAskAgent: (prompt: string, focusArea: string) => void;
}

export function ArchitectureExplorer({ onAskAgent }: ArchitectureExplorerProps) {
  const [activeView, setActiveView] = useState<'lifecycle' | 'schema'>('lifecycle');
  const [selectedStageCode, setSelectedStageCode] = useState<string>('I');
  const [selectedTableName, setSelectedTableName] = useState<string>('SAMPLE');
  const [diagramError, setDiagramError] = useState(false);

  const activeStage =
    LIFECYCLE_STAGES.find((stage) => stage.code === selectedStageCode) ?? LIFECYCLE_STAGES[1];
  const activeTable =
    CORE_SCHEMA_TABLES.find((table) => table.tableName === selectedTableName) ??
    CORE_SCHEMA_TABLES[0];

  return (
    <section
      id="architecture"
      className="py-16 sm:py-20 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/40"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-xs font-mono tracking-wider uppercase text-sky-600 dark:text-sky-400 mb-2">
              System Architecture &amp; Data Model
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white text-balance">
              Interactive Sample Lifecycle &amp; Core Database Explorer
            </h2>
            <p className="mt-3 text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              Inspect every LabWare LIMS status transition, database table update, workflow trigger,
              and download the Lifecycle or Core Schema specification as a PDF.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 self-start">
            <button
              type="button"
              onClick={() =>
                activeView === 'lifecycle'
                  ? downloadLifecyclePdf(LIFECYCLE_STAGES)
                  : downloadSchemaPdf(CORE_SCHEMA_TABLES)
              }
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:border-sky-500 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileDown className="w-4 h-4 text-sky-600 dark:text-sky-400" />
              <span>
                {activeView === 'lifecycle' ? 'Download Lifecycle PDF' : 'Download Schema PDF'}
              </span>
            </button>

            <div
              className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
              role="tablist"
              aria-label="Architecture explorer mode"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeView === 'lifecycle'}
                onClick={() => setActiveView('lifecycle')}
                className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeView === 'lifecycle'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <GitBranch className="w-4 h-4" />
                <span>Sample Lifecycle</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeView === 'schema'}
                onClick={() => setActiveView('schema')}
                className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeView === 'schema'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Database className="w-4 h-4" />
                <span>Core Database Schema</span>
              </button>
            </div>
          </div>
        </div>

        {/* Enterprise Topology Diagram Banner */}
        <figure className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 overflow-hidden">
          <div className="aspect-[16/9] sm:aspect-[21/9] w-full bg-white dark:bg-slate-950 overflow-hidden">
            {!diagramError ? (
              <img
                src={`${import.meta.env.BASE_URL}src/assets/images/lims_architecture_network_1797156839816.jpg`}
                alt="Enterprise LabWare LIMS architecture connecting HPLC instruments, stability storage, SAP ERP servers, and QA web workstations"
                referrerPolicy="no-referrer"
                onError={() => setDiagramError(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full min-h-[200px] flex flex-col items-center justify-center p-8 text-slate-500 dark:text-slate-400">
                <Layers className="w-9 h-9 mb-2 text-sky-600" />
                <p className="text-sm font-medium text-slate-900 dark:text-white">
                  Enterprise LabWare LIMS Integration Topology
                </p>
                <p className="text-xs mt-1 text-center">
                  LabStation Instruments · Stability Chambers · Core LIMS DB · SAP QM &amp; Web Portal
                </p>
              </div>
            )}
          </div>
          <figcaption className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600 dark:text-slate-400">
            <span>
              <strong className="text-slate-900 dark:text-white">Enterprise Data Flow:</strong>{' '}
              LabStation instrument capture, Stability Storage, Core LIMS Database, SAP QM ERP, and QA Web Workstations.
            </span>
            <button
              type="button"
              onClick={() =>
                onAskAgent(
                  'Explain the end-to-end enterprise architecture of LabWare LIMS connecting LabStation instruments, Background Servers, SAP QM ERP, and Web Clients.',
                  'Integrations & LabStation'
                )
              }
              className="font-medium text-sky-700 dark:text-sky-400 hover:underline cursor-pointer"
            >
              Ask AI Agent About Enterprise Architecture
            </button>
          </figcaption>
        </figure>

        {activeView === 'lifecycle' ? (
          <div className="space-y-6">
            {/* Lifecycle Stage Selector Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {LIFECYCLE_STAGES.map((stage, index) => {
                const isSelected = stage.code === activeStage.code;
                return (
                  <button
                    key={stage.code}
                    type="button"
                    onClick={() => setSelectedStageCode(stage.code)}
                    className={`text-left p-4 rounded-lg border transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-sky-50/80 dark:bg-sky-950/40 border-sky-600 dark:border-sky-400'
                        : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="font-mono tabular-nums text-xs text-slate-500 dark:text-slate-400">
                        0{index + 1}
                      </span>
                      <span
                        className={`font-mono text-sm font-semibold ${
                          isSelected
                            ? 'text-sky-700 dark:text-sky-300'
                            : 'text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        STATUS: {stage.code}
                      </span>
                    </div>
                    <div className="font-display font-semibold text-sm text-slate-900 dark:text-white truncate">
                      {stage.name}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Active Lifecycle Detail Panel */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900">
              <div className="lg:col-span-7 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
                  <div>
                    <div className="text-xs font-mono text-sky-600 dark:text-sky-400 mb-1">
                      STATUS CODE {activeStage.code} · {activeStage.roleOwner}
                    </div>
                    <h3 className="text-xl font-bold text-slate-900 dark:text-white">
                      {activeStage.name}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onAskAgent(
                        `Explain everything that happens in LabWare LIMS when a sample is in Status "${activeStage.code}" (${activeStage.name}), including workflow transitions, database updates, and edge cases.`,
                        'Workflows & OOS'
                      )
                    }
                    className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 hover:border-sky-500 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <MessageSquare className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                    <span>Ask Agent About Status {activeStage.code}</span>
                  </button>
                </div>

                <p className="text-sm sm:text-base text-slate-700 dark:text-slate-300 leading-relaxed">
                  {activeStage.summary}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-2">
                  <div>
                    <h4 className="text-xs font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                      Tables Modified
                    </h4>
                    <ul className="space-y-1.5 text-sm font-mono text-slate-800 dark:text-slate-200">
                      {activeStage.tablesUpdated.map((tbl) => (
                        <li key={tbl} className="flex items-start gap-2">
                          <span className="text-sky-600 dark:text-sky-400" aria-hidden="true">→</span>
                          <span>{tbl}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <h4 className="text-xs font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                      Workflow &amp; Script Hooks
                    </h4>
                    <ul className="space-y-1.5 text-sm text-slate-700 dark:text-slate-300">
                      {activeStage.workflowHooks.map((hook) => (
                        <li key={hook} className="flex items-start gap-2">
                          <ArrowRight className="w-3.5 h-3.5 mt-1 text-slate-400 shrink-0" />
                          <span>{hook}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
                  <div className="flex items-start gap-2.5 text-sm text-slate-700 dark:text-slate-300">
                    <ShieldCheck className="w-4 h-4 mt-0.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <div>
                      <span className="font-semibold text-slate-900 dark:text-white">
                        21 CFR Part 11 Gate:{' '}
                      </span>
                      {activeStage.complianceRule}
                    </div>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-5 flex flex-col justify-between gap-4">
                <CodeBlock
                  title={`LIMS Basic Hook — Status ${activeStage.code}`}
                  language="lims-basic"
                  code={activeStage.limsBasicSample}
                />

                <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/60">
                  <div className="text-xs font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                    Valid Outbound Transitions
                  </div>
                  <div className="text-sm font-medium text-slate-800 dark:text-slate-200">
                    {activeStage.nextStates.join('  ·  ')}
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Table Selector Sidebar */}
            <div className="lg:col-span-4 space-y-2">
              {CORE_SCHEMA_TABLES.map((table) => {
                const isSelected = table.tableName === activeTable.tableName;
                return (
                  <button
                    key={table.tableName}
                    type="button"
                    onClick={() => setSelectedTableName(table.tableName)}
                    className={`w-full text-left p-4 rounded-lg border transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-sky-50/80 dark:bg-sky-950/40 border-sky-600 dark:border-sky-400'
                        : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-semibold text-sm text-slate-900 dark:text-white">
                        {table.tableName}
                      </span>
                      <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                        PK: {table.primaryKey}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                      {table.purpose}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Table Column Specification */}
            <div className="lg:col-span-8 p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900 space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
                <div>
                  <div className="text-xs font-mono text-sky-600 dark:text-sky-400 mb-1">
                    PRIMARY KEY: {activeTable.primaryKey}
                  </div>
                  <h3 className="text-xl font-bold font-mono text-slate-900 dark:text-white">
                    {activeTable.tableName}
                  </h3>
                  <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">
                    {activeTable.purpose}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onAskAgent(
                      `Provide an annotated SQL query and LIMS Basic read/write example using the ${activeTable.tableName} table in LabWare LIMS.`,
                      'Core Architecture'
                    )
                  }
                  className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 hover:border-sky-500 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <MessageSquare className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                  <span>Query With AI Agent</span>
                </button>
              </div>

              <div>
                <h4 className="text-xs font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                  Foreign Key Relationships
                </h4>
                <div className="text-sm font-mono text-slate-700 dark:text-slate-300">
                  {activeTable.foreignKeys.join('  ·  ')}
                </div>
              </div>

              <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70">
                      <th className="py-2.5 px-4 text-xs font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Column
                      </th>
                      <th className="py-2.5 px-4 text-xs font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Type
                      </th>
                      <th className="py-2.5 px-4 text-xs font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Purpose
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
                    {activeTable.keyColumns.map((col) => (
                      <tr key={col.column}>
                        <td className="py-3 px-4 font-mono font-medium text-slate-900 dark:text-white whitespace-nowrap">
                          {col.column}
                        </td>
                        <td className="py-3 px-4 font-mono text-xs text-sky-700 dark:text-sky-400 whitespace-nowrap">
                          {col.type}
                        </td>
                        <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                          {col.description}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
