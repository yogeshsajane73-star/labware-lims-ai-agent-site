import { useState } from 'react';
import { Check, Copy } from 'lucide-react';

interface CodeBlockProps {
  title?: string;
  code: string;
  language?: string;
}

export function CodeBlock({ title, code, language }: CodeBlockProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-900 text-slate-100 overflow-hidden">
      <div className="flex items-center justify-between gap-4 px-4 py-2.5 border-b border-slate-800 bg-slate-950/60">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-xs font-mono text-slate-300 truncate">
            {title || 'Code Reference'}
          </span>
          {language && (
            <>
              <span className="text-slate-600" aria-hidden="true">·</span>
              <span className="text-xs font-mono text-sky-400 uppercase">{language}</span>
            </>
          )}
        </div>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-300 hover:text-white rounded border border-slate-700 hover:border-slate-500 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          aria-label="Copy code snippet"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-400" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <pre className="p-4 text-xs sm:text-[13px] leading-relaxed font-mono overflow-x-auto text-slate-100">
        <code>{code}</code>
      </pre>
    </div>
  );
}
