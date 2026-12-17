import React, { useMemo, useRef, useState } from 'react';
import { GitBranch, Play, Search } from 'lucide-react';
import { AUTOCOMPLETE_SUGGESTIONS } from '../data/tcgaCatalog';
import { parseBiomedicalQuery } from '../engine/queryParser';

interface SearchCommandBarProps {
  queryInput: string;
  onQueryChange: (val: string) => void;
  onRunAnalysis: (overrideQuery?: string) => void;
  onOpenPipelineGuide: () => void;
  isRunning: boolean;
}

export const SearchCommandBar: React.FC<SearchCommandBarProps> = ({
  queryInput,
  onQueryChange,
  onRunAnalysis,
  onOpenPipelineGuide,
  isRunning,
}) => {
  const [showDropdown, setShowDropdown] = useState(false);
  const [emptyHint, setEmptyHint] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const hasText = queryInput.trim().length > 0;
  const parsedPreview = useMemo(
    () => (hasText ? parseBiomedicalQuery(queryInput) : null),
    [queryInput, hasText]
  );

  const filteredSuggestions = useMemo(() => {
    const q = queryInput.trim().toLowerCase();
    if (!q) return AUTOCOMPLETE_SUGGESTIONS.slice(0, 8);
    return AUTOCOMPLETE_SUGGESTIONS.filter(
      (s) =>
        s.label.toLowerCase().includes(q) ||
        s.sublabel.toLowerCase().includes(q) ||
        s.id.toLowerCase().includes(q)
    ).slice(0, 8);
  }, [queryInput]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!queryInput.trim()) {
      setEmptyHint(true);
      setShowDropdown(true);
      inputRef.current?.focus();
      return;
    }
    setEmptyHint(false);
    setShowDropdown(false);
    onRunAnalysis();
  };

  return (
    <div className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1119] px-6 py-4">
      <form onSubmit={handleSubmit} className="flex flex-col lg:flex-row lg:items-center gap-3">
        <div className="relative flex-1 min-w-0">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            ref={inputRef}
            type="text"
            value={queryInput}
            onFocus={() => setShowDropdown(true)}
            onBlur={() => setTimeout(() => setShowDropdown(false), 180)}
            onChange={(e) => {
              setEmptyHint(false);
              onQueryChange(e.target.value);
              setShowDropdown(true);
            }}
            placeholder="Search HGNC gene (HSPD1, TP53), Ensembl ID, miRNA (hsa-miR-122-5p), signature (HSPD1, HSPE1), ratio (HSPD1 / TP53), or free-text query..."
            className={`w-full pl-10 pr-4 py-2.5 text-sm bg-slate-50 dark:bg-slate-900 border rounded-md text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-1 ${
              emptyHint
                ? 'border-amber-500 focus:border-amber-500 focus:ring-amber-500'
                : 'border-slate-200 dark:border-slate-700 focus:border-blue-600 focus:ring-blue-600'
            }`}
          />

          {showDropdown && filteredSuggestions.length > 0 && (
            <div className="absolute left-0 right-0 top-full mt-1 z-30 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md shadow-lg max-h-72 overflow-y-auto">
              {filteredSuggestions.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onMouseDown={() => {
                    setEmptyHint(false);
                    onQueryChange(item.id);
                    setShowDropdown(false);
                    onRunAnalysis(item.id);
                  }}
                  className="w-full text-left px-3.5 py-2.5 hover:bg-slate-50 dark:hover:bg-slate-800/80 border-b border-slate-100 dark:border-slate-800 last:border-b-0 flex items-center justify-between gap-4 cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold font-mono text-slate-900 dark:text-slate-100 truncate">
                      {item.label}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                      {item.sublabel}
                    </div>
                  </div>
                  <span className="text-xs text-slate-400 dark:text-slate-500 whitespace-nowrap shrink-0">
                    {item.kind}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="submit"
            disabled={isRunning}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Play className="w-3.5 h-3.5" />
            {isRunning ? 'Computing...' : 'Run Analysis'}
          </button>

          <button
            type="button"
            onClick={() => {
              setEmptyHint(false);
              onOpenPipelineGuide();
            }}
            className="inline-flex items-center justify-center gap-2 px-3.5 py-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <GitBranch className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
            Pipeline Flowchart &amp; Video Guide
          </button>
        </div>
      </form>

      {/* Clean unboxed query parser metadata line */}
      <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
        {emptyHint ? (
          <span className="text-amber-600 dark:text-amber-400 font-medium">
            Enter a gene symbol, miRNA, Ensembl ID, signature, or free-text query—or select an example below.
          </span>
        ) : parsedPreview && !parsedPreview.isValid ? (
          <span className="text-amber-600 dark:text-amber-400 font-medium">
            {parsedPreview.validationWarning}
          </span>
        ) : parsedPreview ? (
          <>
            <span>
              Parsed Target:{' '}
              <strong className="font-mono text-slate-800 dark:text-slate-200">
                {parsedPreview.primaryTarget}
              </strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Mode: <span className="capitalize">{parsedPreview.mode}</span>
            </span>
            {parsedPreview.genes.length > 1 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono">
                  {parsedPreview.mode === 'ratio' ? 'Ratio' : 'Signature'}: {parsedPreview.genes.join(parsedPreview.mode === 'ratio' ? ' / ' : ', ')}
                </span>
              </>
            )}
            {parsedPreview.mirnas.length > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono">miRNA: {parsedPreview.mirnas.join(', ')}</span>
              </>
            )}
            {parsedPreview.normalizationNotes.length > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-teal-700 dark:text-teal-400">
                  {parsedPreview.normalizationNotes[0]}
                </span>
              </>
            )}
          </>
        ) : (
          <span>
            Ready · Supports HGNC Symbols, Ensembl IDs, miRBase miRNAs, Signatures (A, B), Ratios (A / B), and Free-Text Queries
          </span>
        )}
      </div>
    </div>
  );
};
