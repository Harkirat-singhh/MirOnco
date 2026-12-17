import React, { useEffect, useRef, useState } from 'react';
import cytoscape from 'cytoscape';
import { Download } from 'lucide-react';
import { PpiNetworkData } from '../types/bioinformatics';

interface CytoscapeNetworkProps {
  network: PpiNetworkData;
  scoreThreshold: number;
  onScoreThresholdChange: (val: number) => void;
  isDark?: boolean;
}

export const CytoscapeNetwork: React.FC<CytoscapeNetworkProps> = ({
  network,
  scoreThreshold,
  onScoreThresholdChange,
  isDark = false,
}) => {
  const cyContainerRef = useRef<HTMLDivElement | null>(null);
  const cyInstanceRef = useRef<cytoscape.Core | null>(null);
  const [layoutMode, setLayoutMode] = useState<'cose' | 'concentric' | 'circle'>('cose');
  const [selectedNode, setSelectedNode] = useState<string | null>(null);

  useEffect(() => {
    const el = cyContainerRef.current;
    if (!el) return;

    const filteredEdges = network.edges.filter(
      (e) => e.kind === 'mirna_repression' || e.weight >= scoreThreshold
    );
    const activeNodeIds = new Set<string>();
    filteredEdges.forEach((e) => {
      activeNodeIds.add(e.source);
      activeNodeIds.add(e.target);
    });

    const elements: cytoscape.ElementDefinition[] = [
      ...network.nodes
        .filter((n) => n.role === 'query' || activeNodeIds.has(n.id) || filteredEdges.length === 0)
        .map((n) => ({
          data: {
            id: n.id,
            label: n.label,
            role: n.role,
            score: n.score,
          },
        })),
      ...filteredEdges.map((e, idx) => ({
        data: {
          id: `e_${idx}_${e.source}_${e.target}`,
          source: e.source,
          target: e.target,
          weight: e.weight,
          kind: e.kind,
          label: e.label,
        },
      })),
    ];

    const cy = cytoscape({
      container: el,
      elements,
      style: [
        {
          selector: 'node',
          style: {
            label: 'data(label)',
            'font-family': '"JetBrains Mono", monospace',
            'font-size': '10px',
            'text-valign': 'bottom',
            'text-margin-y': 5,
            color: isDark ? '#E2E8F0' : '#0F172A',
            width: 28,
            height: 28,
            'background-color': '#2563EB',
            'border-width': 1.5,
            'border-color': isDark ? '#1E293B' : '#FFFFFF',
          },
        },
        {
          selector: 'node[role="query"]',
          style: {
            width: 40,
            height: 40,
            'background-color': '#0F766E',
            'font-weight': 'bold',
            'font-size': '11px',
          },
        },
        {
          selector: 'node[role="mirna"]',
          style: {
            shape: 'diamond',
            width: 26,
            height: 26,
            'background-color': '#D97706',
          },
        },
        {
          selector: 'node[role="interactor"]',
          style: {
            'background-color': '#0284C7',
          },
        },
        {
          selector: 'edge',
          style: {
            width: 'mapData(weight, 0.2, 1.0, 1.2, 3.8)',
            'line-color': isDark ? '#475569' : '#94A3B8',
            'curve-style': 'bezier',
            opacity: 0.78,
          },
        },
        {
          selector: 'edge[kind="mirna_repression"]',
          style: {
            'line-color': '#D97706',
            'line-style': 'dashed',
            'target-arrow-shape': 'tee',
            'target-arrow-color': '#D97706',
          },
        },
        {
          selector: 'edge[kind="ppi"]',
          style: {
            'line-color': '#2563EB',
          },
        },
      ],
      layout: {
        name: layoutMode,
        animate: false,
        padding: 28,
      } as cytoscape.LayoutOptions,
    });

    cy.on('tap', 'node', (evt) => {
      setSelectedNode(evt.target.id());
    });

    cyInstanceRef.current = cy;

    return () => {
      cy.destroy();
    };
  }, [network, scoreThreshold, layoutMode, isDark]);

  const exportPng = () => {
    if (!cyInstanceRef.current) return;
    const pngData = cyInstanceRef.current.png({ full: true, scale: 3, bg: isDark ? '#0D1119' : '#FFFFFF' });
    const a = document.createElement('a');
    a.href = pngData;
    a.download = `oncoaxis_ppi_mirna_network.png`;
    a.click();
  };

  return (
    <div className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1119] rounded-lg">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Interactive STRING v12 PPI & miRNA–Gene Regulatory Network
          </h4>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Source: {network.source} · Teal circle: query gene · Blue: STRING PPI/co-expressed · Amber diamond: repressive miRNA
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
            <span>Confidence ≥</span>
            <input
              type="range"
              min={0.15}
              max={0.9}
              step={0.05}
              value={scoreThreshold}
              onChange={(e) => onScoreThresholdChange(Number(e.target.value))}
              className="w-20 accent-blue-600"
            />
            <span className="font-mono tabular-nums font-medium">{scoreThreshold.toFixed(2)}</span>
          </label>
          <div className="flex items-center gap-1 p-0.5 bg-slate-100 dark:bg-slate-900 rounded border border-slate-200 dark:border-slate-800">
            {(['cose', 'concentric', 'circle'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setLayoutMode(mode)}
                className={`px-2 py-1 text-xs font-medium rounded transition-colors cursor-pointer ${
                  layoutMode === mode
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                }`}
              >
                {mode === 'cose' ? 'Force' : mode === 'concentric' ? 'Concentric' : 'Circle'}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={exportPng}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            PNG 300 DPI
          </button>
        </div>
      </div>
      <div className="relative">
        <div ref={cyContainerRef} className="w-full h-[400px]" />
        {selectedNode && (
          <div className="absolute bottom-3 left-3 px-3 py-1.5 bg-white/95 dark:bg-slate-900/95 border border-slate-200 dark:border-slate-700 rounded text-xs font-mono text-slate-800 dark:text-slate-200">
            Selected Node: <span className="font-semibold">{selectedNode}</span>
          </div>
        )}
      </div>
    </div>
  );
};
