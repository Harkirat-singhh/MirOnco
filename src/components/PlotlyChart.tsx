import React, { useEffect, useRef } from 'react';
import Plotly from 'plotly.js-dist-min';
import { Download } from 'lucide-react';
import { FigureSettings } from '../types/bioinformatics';
import { CHART_PALETTES } from '../utils/palettes';

interface PlotlyChartProps {
  title: string;
  subtitle?: string;
  filename: string;
  data: Record<string, unknown>[];
  layout?: Record<string, unknown>;
  height?: number;
  isDark?: boolean;
  figureSettings?: FigureSettings;
  rightControls?: React.ReactNode;
}

export const PlotlyChart: React.FC<PlotlyChartProps> = ({
  title,
  subtitle,
  filename,
  data,
  layout = {},
  height = 380,
  isDark = false,
  figureSettings,
  rightControls,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const textColor = isDark ? '#CBD5E1' : '#334155';
    const gridColor = isDark ? 'rgba(148, 163, 184, 0.14)' : 'rgba(15, 23, 42, 0.08)';
    const zeroColor = isDark ? 'rgba(148, 163, 184, 0.35)' : 'rgba(15, 23, 42, 0.25)';
    const fontSize = figureSettings?.fontSize ?? 11.5;
    const palette = CHART_PALETTES[figureSettings?.palette ?? 'clinical'];

    const mergedLayout: Record<string, unknown> = {
      autosize: true,
      height,
      colorway: palette.series,
      paper_bgcolor: 'rgba(0,0,0,0)',
      plot_bgcolor: 'rgba(0,0,0,0)',
      font: {
        family: '"Public Sans", system-ui, sans-serif',
        size: fontSize,
        color: textColor,
      },
      margin: { t: 24, r: 20, b: 72, l: 60 },
      xaxis: {
        gridcolor: gridColor,
        zerolinecolor: zeroColor,
        automargin: true,
        ...(layout.xaxis as Record<string, unknown> | undefined),
      },
      yaxis: {
        gridcolor: gridColor,
        zerolinecolor: zeroColor,
        automargin: true,
        ...(layout.yaxis as Record<string, unknown> | undefined),
      },
      legend: {
        orientation: 'h',
        y: -0.24,
        x: 0,
        font: { size: Math.max(9.5, fontSize - 0.5) },
        ...(layout.legend as Record<string, unknown> | undefined),
      },
      ...layout,
    };

    if (layout.xaxis) {
      mergedLayout.xaxis = {
        gridcolor: gridColor,
        zerolinecolor: zeroColor,
        automargin: true,
        ...(layout.xaxis as Record<string, unknown>),
      };
    }
    if (layout.yaxis) {
      mergedLayout.yaxis = {
        gridcolor: gridColor,
        zerolinecolor: zeroColor,
        automargin: true,
        ...(layout.yaxis as Record<string, unknown>),
      };
    }

    Plotly.react(el, data, mergedLayout, {
      responsive: true,
      displayModeBar: false,
    });

    const observer = new ResizeObserver(() => {
      if (containerRef.current) {
        Plotly.Plots.resize(containerRef.current);
      }
    });
    observer.observe(el);

    return () => {
      observer.disconnect();
    };
  }, [data, layout, height, isDark, figureSettings]);

  const handleExport = (format: 'png' | 'svg') => {
    if (!containerRef.current) return;
    Plotly.downloadImage(containerRef.current, {
      format,
      filename,
      width: 1200,
      height: Math.round(height * 2.1),
      scale: format === 'png' ? 3 : 1,
    });
  };

  return (
    <div className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1119] rounded-lg">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-slate-200 dark:border-slate-800">
        <div className="min-w-0 flex-1">
          <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
            {title}
          </h4>
          {subtitle && (
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
              {subtitle}
            </p>
          )}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {rightControls}
          <button
            type="button"
            onClick={() => handleExport('svg')}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            title="Export vector SVG"
          >
            <Download className="w-3.5 h-3.5" />
            SVG
          </button>
          <button
            type="button"
            onClick={() => handleExport('png')}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            title="Export 300 DPI PNG"
          >
            <Download className="w-3.5 h-3.5" />
            PNG 300 DPI
          </button>
        </div>
      </div>
      <div className="p-3">
        <div ref={containerRef} className="w-full" style={{ minHeight: `${height}px` }} />
      </div>
    </div>
  );
};
