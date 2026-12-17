import {
  AnalysisParams,
  AnalysisTabId,
  ChartPaletteId,
  DatasetSourceId,
  FigureSettings,
} from '../types/bioinformatics';

export interface ChartPalette {
  id: ChartPaletteId;
  label: string;
  primary: string;
  secondary: string;
  accent: string;
  danger: string;
  neutral: string;
  series: string[];
}

export const CHART_PALETTES: Record<ChartPaletteId, ChartPalette> = {
  clinical: {
    id: 'clinical',
    label: 'Clinical Blue / Teal',
    primary: '#2563EB',
    secondary: '#0891B2',
    accent: '#D97706',
    danger: '#DC2626',
    neutral: '#64748B',
    series: ['#2563EB', '#0891B2', '#DC2626', '#D97706', '#0F766E'],
  },
  okabe_ito: {
    id: 'okabe_ito',
    label: 'Okabe-Ito (Colorblind-Safe)',
    primary: '#0072B2',
    secondary: '#009E73',
    accent: '#E69F00',
    danger: '#D55E00',
    neutral: '#56B4E9',
    series: ['#0072B2', '#D55E00', '#009E73', '#E69F00', '#CC79A7'],
  },
  viridis: {
    id: 'viridis',
    label: 'Viridis High-Contrast',
    primary: '#3B528B',
    secondary: '#21918C',
    accent: '#FDE725',
    danger: '#440154',
    neutral: '#5EC962',
    series: ['#440154', '#3B528B', '#21918C', '#5EC962', '#D97706'],
  },
  monochrome: {
    id: 'monochrome',
    label: 'Journal Monochrome',
    primary: '#0F172A',
    secondary: '#475569',
    accent: '#94A3B8',
    danger: '#334155',
    neutral: '#CBD5E1',
    series: ['#0F172A', '#475569', '#64748B', '#94A3B8', '#1E293B'],
  },
};

export interface PermalinkPayload {
  q: string;
  sources: DatasetSourceId[];
  cancers: string[];
  params: AnalysisParams;
  tab: AnalysisTabId;
  figure: FigureSettings;
}

export function buildShareableUrl(payload: PermalinkPayload): string {
  const url = new URL(window.location.href);
  const sp = new URLSearchParams();
  if (payload.q.trim()) {
    sp.set('q', payload.q.trim());
    sp.set('run', '1');
  }
  sp.set('sources', payload.sources.join(','));
  sp.set('cancers', payload.cancers.join(','));
  sp.set('fdr', String(payload.params.fdrCutoff));
  sp.set('fc', String(payload.params.log2FcCutoff));
  sp.set('corr', payload.params.corrMethod);
  sp.set('r', String(payload.params.rCutoff));
  sp.set('ep', payload.params.survivalEndpoint);
  sp.set('strat', payload.params.stratification);
  sp.set('tab', payload.tab);
  sp.set('pal', payload.figure.palette);
  sp.set('fs', String(payload.figure.fontSize));
  url.search = sp.toString();
  return url.toString();
}

export function syncPermalinkToBrowser(payload: PermalinkPayload): void {
  if (typeof window === 'undefined') return;
  try {
    const nextUrl = buildShareableUrl(payload);
    window.history.replaceState({}, '', nextUrl);
  } catch {
    // ignore in restricted environments
  }
}

export function parsePermalinkFromUrl(searchStr: string): Partial<PermalinkPayload> & { autoRun?: boolean } {
  const sp = new URLSearchParams(searchStr);
  const q = sp.get('q') || undefined;
  const run = sp.get('run') === '1';
  const sourcesRaw = sp.get('sources');
  const cancersRaw = sp.get('cancers');
  const tab = sp.get('tab') as AnalysisTabId | null;
  const pal = sp.get('pal') as ChartPaletteId | null;
  const fsRaw = sp.get('fs');

  const out: Partial<PermalinkPayload> & { autoRun?: boolean } = {
    autoRun: Boolean(q && run),
  };
  if (q) out.q = q;
  if (sourcesRaw) {
    out.sources = sourcesRaw.split(',').filter(Boolean) as DatasetSourceId[];
  }
  if (cancersRaw) {
    out.cancers = cancersRaw.split(',').filter(Boolean);
  }
  if (tab && ['expression', 'mirna', 'pathways', 'immune', 'survival', 'ml', 'qc'].includes(tab)) {
    out.tab = tab;
  }
  if (pal && pal in CHART_PALETTES) {
    const fsNum = Number(fsRaw);
    const validFs = ([10, 11.5, 13, 15].includes(fsNum) ? fsNum : 11.5) as FigureSettings['fontSize'];
    out.figure = { palette: pal, fontSize: validFs };
  }
  const fdr = Number(sp.get('fdr'));
  const fc = Number(sp.get('fc'));
  const r = Number(sp.get('r'));
  const corr = sp.get('corr');
  const ep = sp.get('ep');
  const strat = sp.get('strat');
  if (Number.isFinite(fdr) || Number.isFinite(fc) || corr || ep || strat) {
    out.params = {
      fdrCutoff: Number.isFinite(fdr) && fdr > 0 && fdr <= 0.2 ? fdr : 0.05,
      log2FcCutoff: Number.isFinite(fc) && fc >= 0 ? fc : 0.585,
      corrMethod: corr === 'pearson' ? 'pearson' : 'spearman',
      rCutoff: Number.isFinite(r) && r >= 0 ? r : 0.3,
      survivalEndpoint: (['OS', 'DSS', 'DFI', 'PFI'].includes(ep || '') ? ep : 'OS') as AnalysisParams['survivalEndpoint'],
      stratification: (['median', 'optimal_maxstat', 'quartiles'].includes(strat || '') ? strat : 'median') as AnalysisParams['stratification'],
      sampleScope: 'primary_tumor_01',
      autoGtexFallback: true,
      mlModel: 'elasticnet',
      mlTask: 'classification',
      stringScoreThreshold: 0.4,
    };
  }
  return out;
}
