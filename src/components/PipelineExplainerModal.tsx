import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Film,
  GitBranch,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';

interface PipelineExplainerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onRunGuidedExample: (query: string, cancers?: string[]) => void;
}

type ModalViewMode = 'video' | 'flowchart' | 'examples';

interface PipelineChapter {
  id: string;
  step: string;
  title: string;
  shortLabel: string;
  durationRange: [number, number]; // seconds in 60s animated video
  summary: string;
  easyExampleTitle: string;
  easyExampleBody: string;
  workedNumbers: string;
  pitfallAvoided: string;
  tryQuery: string;
  tryCancers: string[];
}

const CHAPTERS: PipelineChapter[] = [
  {
    id: 'barcode',
    step: 'Step 1',
    title: 'TCGA Barcode Parsing & Patient Deduplication',
    shortLabel: 'Barcode QC',
    durationRange: [0, 10],
    summary:
      'Every TCGA sample has a 15-character ID like TCGA-A1-A0SD-01A. Positions 14–15 carry the official NCI biospecimen tissue code: 01–09 are tumors (01 = Primary Solid Tumor, 06 = Metastatic) and 10–19 are normal controls (11 = Solid Tissue Normal).',
    easyExampleTitle: 'Easy Example: Filtering 4 samples from 2 patients',
    easyExampleBody:
      'Suppose Patient A0SD has three vials: -01A (Primary Tumor), -01B (a technical replicate of the same tumor), and -11A (adjacent Solid Normal). Meanwhile Patient A04P has -06A (Metastatic spread). The pipeline keeps -01A in Tumors, keeps -11A in Normals, drops -01B so Patient A0SD is not double-counted, and isolates -06A so metastasis never contaminates Normal controls.',
    workedNumbers: 'Raw: 4 samples → Deduplicated Primary (-01): 1 | Normal (-11): 1 | Metastatic (-06) Excluded: 1',
    pitfallAvoided: 'Prevents inflated p-values from duplicate patient replicates and stops metastatic tumors (-06) from being mislabeled as normal tissue.',
    tryQuery: 'HSPD1',
    tryCancers: ['BRCA', 'LUAD', 'SKCM'],
  },
  {
    id: 'de',
    step: 'Step 2',
    title: 'Differential Expression & GTEx Normal Rescue',
    shortLabel: 'Diff. Expr + GTEx',
    durationRange: [10, 20],
    summary:
      'Compares Primary Tumor (-01) vs. Normal (-11) expression in log2(TPM + 1) space using both a non-parametric two-sided Wilcoxon rank-sum test and an empirical Bayes moderated t-test (limma), reporting 95% CI and BH-FDR across cohorts.',
    easyExampleTitle: 'Easy Example: Why PAAD & OV need GTEx Normals',
    easyExampleBody:
      'Breast cancer (BRCA) has 113 matched TCGA normals, giving strong statistical power. Pancreatic cancer (PAAD) has only 4 matched TCGA normals and Ovarian cancer (OV) has 0. OncoAxis flags any cohort with n < 10 normals and switches to UCSC Xena Toil TCGA + GTEx healthy pancreas/ovary reference tissue (n = 167 for PAAD).',
    workedNumbers: 'Tumor Mean = 10.6, Normal Mean = 9.0 → log2FC = +1.60 (= 2^1.60 = 3.03× higher in tumor), BH-FDR = 1.2e-14',
    pitfallAvoided: 'Eliminates false negatives in low-normal cohorts without resorting to batch-incompatible raw mixes.',
    tryQuery: 'HSPD1',
    tryCancers: ['BRCA', 'PAAD', 'OV', 'GBM'],
  },
  {
    id: 'mirna',
    step: 'Step 3',
    title: 'Within-Tumor miRNA–mRNA & Immune Axis Screening',
    shortLabel: 'miRNA & Immune',
    durationRange: [20, 30],
    summary:
      'Tests Spearman rank correlation between normalized miRNAs (precursor IDs auto-mapped to mature miRBase v22 -5p/-3p) and the target gene—and correlates against immune checkpoints (CD274/PD-L1, CTLA4, PDCD1, TIGIT, LAG3).',
    easyExampleTitle: "Easy Example: Avoiding Simpson's Paradox",
    easyExampleBody:
      'If a gene is high in tumors and a miRNA is low in tumors, pooling Tumors (-01) and Normals (-11) together creates an artificial negative correlation even if they do not regulate each other inside tumor cells. Computing Spearman ρ strictly inside Primary Tumors (-01) confirms true inverse repression (e.g., hsa-miR-122-5p vs. HSPD1, ρ = -0.49) backed by miRTarBase / TargetScan 3\'-UTR seed pairing.',
    workedNumbers: 'Within Tumor (-01) only: hsa-miR-122-5p vs HSPD1 → Spearman ρ = -0.49, BH-FDR = 3.1e-6 (8mer-1a seed)',
    pitfallAvoided: "Prevents Simpson's Paradox artifacts from pooled Tumor + Normal samples.",
    tryQuery: 'hsa-mir-122',
    tryCancers: ['BRCA', 'LIHC', 'LUAD'],
  },
  {
    id: 'pathways',
    step: 'Step 4',
    title: 'Expressed-Universe Pathways & STRING PPI Network',
    shortLabel: 'ORA / GSEA / PPI',
    durationRange: [30, 40],
    summary:
      'Queries g:Profiler (GO, KEGG, Reactome), executes preranked MSigDB Hallmark GSEA sorted by signed correlation r, and builds an interactive Cytoscape.js protein-protein + miRNA network from STRING v12.',
    easyExampleTitle: 'Easy Example: Why the Background Universe Matters',
    easyExampleBody:
      'A human tissue only expresses ~18,450 genes—not all 22,000+ genes in the genome (for instance, olfactory genes are silent in lung tumors). Using the expressed transcriptome (N = 18,450) as the hypergeometric denominator yields honest, peer-review-safe enrichment FDRs.',
    workedNumbers: 'Overlap = 6 mitochondrial folding genes | Query = 15 | Expressed Background N = 18,450 → FDR = 4.8e-7',
    pitfallAvoided: 'Avoids artificially tiny p-values caused by inflating the enrichment denominator to unexpressed genome genes.',
    tryQuery: 'HSPD1, HSPE1, HSPA9, TRAP1',
    tryCancers: ['LUAD', 'BRCA', 'COAD'],
  },
  {
    id: 'survival',
    step: 'Step 5',
    title: 'TCGA-CDR Survival, Multivariate Cox & Clinical Strata',
    shortLabel: 'KM & Cox PH',
    durationRange: [40, 50],
    summary:
      'Evaluates OS, DSS, DFI, and PFI endpoints using Kaplan-Meier log-rank tests, Multivariate Cox Proportional Hazards (adjusted for Age, Sex, and Tumor Stage), Schoenfeld cox.zph checks, and 1/3/5-year ROC AUC.',
    easyExampleTitle: 'Easy Example: Univariate vs. Stage-Adjusted Cox HR',
    easyExampleBody:
      'High HSPD1 expression might look lethal simply because Stage IV tumors are larger. By fitting Multivariate Cox PH (Expression + Age + Sex + Stage I–IV), we verify whether the gene remains an independent predictor (HR = 1.48, 95% CI 1.12–1.95) and inspect cox.zph p > 0.05 for proportional hazards validity.',
    workedNumbers: 'Multi-Cox HR = 1.48 [1.12–1.95], Log-Rank p = 0.004, cox.zph PH p = 0.41 (Valid), 3-yr AUC = 0.68',
    pitfallAvoided: 'Prevents confounding by age or tumor stage and detects non-proportional hazard violations.',
    tryQuery: 'HSPD1 survival in breast and lung cancer',
    tryCancers: ['BRCA', 'LUAD', 'LUSC'],
  },
  {
    id: 'ml',
    step: 'Step 6',
    title: 'Leakage-Free 5-Fold Cross-Validation & Multi-Omics',
    shortLabel: 'Zero-Leakage ML',
    durationRange: [50, 60],
    summary:
      'Evaluates ElasticNet and Random Forest predictors across 5 cross-validation folds with strict pre-split isolation, paired with cBioPortal somatic mutation and GISTIC2 copy-number context.',
    easyExampleTitle: 'Easy Example: The Cross-Validation Data-Leakage Firewall',
    easyExampleBody:
      'If you Z-score normalize expression or compute the High/Low median cutpoint across all 500 patients before splitting into CV folds, information from test patients leaks into training! OncoAxis splits the 5 folds FIRST, computes means, standard deviations, and cutpoints strictly inside Folds 1–4, and predicts cleanly on held-out Fold 5.',
    workedNumbers: '5-Fold Out-of-Fold ROC-AUC = 0.84 | Sensitivity = 79.4% | Specificity = 78.1% (0% test leakage)',
    pitfallAvoided: 'Eliminates over-optimistic ML accuracy caused by whole-cohort scaling or cutpoint leakage.',
    tryQuery: 'HSPD1 / TP53',
    tryCancers: ['BRCA', 'LUAD', 'LIHC'],
  },
];

export const PipelineExplainerModal: React.FC<PipelineExplainerModalProps> = ({
  isOpen,
  onClose,
  onRunGuidedExample,
}) => {
  const [viewMode, setViewMode] = useState<ModalViewMode>('video');
  const [selectedFlowId, setSelectedFlowId] = useState<string>('barcode');
  const [videoTime, setVideoTime] = useState<number>(0); // 0 to 60 seconds
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [voiceEnabled, setVoiceEnabled] = useState<boolean>(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const lastSpokenChapterRef = useRef<string | null>(null);

  const activeVideoChapter = useMemo(() => {
    const ch = CHAPTERS.find(
      (c) => videoTime >= c.durationRange[0] && videoTime < c.durationRange[1]
    );
    return ch || CHAPTERS[CHAPTERS.length - 1];
  }, [videoTime]);

  const activeFlowChapter = useMemo(
    () => CHAPTERS.find((c) => c.id === selectedFlowId) || CHAPTERS[0],
    [selectedFlowId]
  );

  // Advance video clock cleanly with requestAnimationFrame when playing
  useEffect(() => {
    if (!isOpen || viewMode !== 'video' || !isPlaying) return;
    let rafId = 0;
    let prev = performance.now();

    const tick = (now: number) => {
      const dt = ((now - prev) / 1000) * playbackRate;
      prev = now;
      setVideoTime((t) => {
        const next = t + dt;
        if (next >= 60) {
          setIsPlaying(false);
          return 60;
        }
        return next;
      });
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isOpen, viewMode, isPlaying, playbackRate]);

  // Optional Web Speech narration synchronized cleanly when chapter transitions
  useEffect(() => {
    if (!isOpen || !voiceEnabled || viewMode !== 'video' || !isPlaying) {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      return;
    }
    if (lastSpokenChapterRef.current !== activeVideoChapter.id) {
      lastSpokenChapterRef.current = activeVideoChapter.id;
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(
          `${activeVideoChapter.step}: ${activeVideoChapter.title}. ${activeVideoChapter.summary}`
        );
        utter.rate = Math.min(1.3, Math.max(0.85, playbackRate));
        window.speechSynthesis.speak(utter);
      }
    }
  }, [isOpen, voiceEnabled, viewMode, isPlaying, activeVideoChapter, playbackRate]);

  useEffect(() => {
    if (!isOpen && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      lastSpokenChapterRef.current = null;
    }
  }, [isOpen]);

  // 60fps Animated Canvas Renderer for the Explainer Video
  useEffect(() => {
    if (!isOpen || viewMode !== 'video') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;
    ctx.clearRect(0, 0, W, H);

    // Dark scientific stage background + coordinate grid
    ctx.fillStyle = '#090E1A';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= W; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    for (let y = 0; y <= H; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }

    const chIdx = CHAPTERS.findIndex((c) => c.id === activeVideoChapter.id);
    const localProgress = Math.max(
      0,
      Math.min(1, (videoTime - activeVideoChapter.durationRange[0]) / 10)
    );

    // Header bar inside video frame
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.fillRect(20, 16, W - 40, 44);
    ctx.strokeStyle = 'rgba(59, 130, 246, 0.45)';
    ctx.strokeRect(20, 16, W - 40, 44);

    ctx.fillStyle = '#38BDF8';
    ctx.font = 'bold 12px "JetBrains Mono", monospace';
    ctx.fillText(`CHAPTER ${chIdx + 1} / 6  ·  ${activeVideoChapter.step.toUpperCase()}`, 36, 36);
    ctx.fillStyle = '#F8FAFC';
    ctx.font = 'bold 15px "Public Sans", sans-serif';
    ctx.fillText(activeVideoChapter.title, 36, 52);

    const drawBox = (
      x: number,
      y: number,
      w: number,
      h: number,
      fill: string,
      stroke: string,
      text: string,
      textColor = '#F8FAFC',
      font = 'bold 12px "JetBrains Mono", monospace'
    ) => {
      ctx.fillStyle = fill;
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = textColor;
      ctx.font = font;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, x + w / 2, y + h / 2);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
    };

    // Scene 1: TCGA Barcode Parsing & Deduplication
    if (chIdx === 0) {
      const samples = [
        { id: 'TCGA-A1-A0SD-01A', code: '01', laneY: 120, destX: 540, destY: 104, color: '#2563EB', label: 'KEPT: Primary Tumor (-01)' },
        { id: 'TCGA-A1-A0SD-01B', code: '01', laneY: 175, destX: 540, destY: 254, color: '#64748B', label: 'DROPPED: Patient Duplicate' },
        { id: 'TCGA-A1-A0SD-11A', code: '11', laneY: 230, destX: 540, destY: 154, color: '#0D9488', label: 'KEPT: Solid Normal (-11)' },
        { id: 'TCGA-A2-A04P-06A', code: '06', laneY: 285, destX: 540, destY: 304, color: '#D97706', label: 'EXCLUDED: Metastatic (-06)' },
      ];

      // Target buckets on right
      drawBox(540, 86, 260, 42, 'rgba(37, 99, 235, 0.2)', '#3B82F6', 'Primary Tumor Cohort (-01)');
      drawBox(540, 140, 260, 42, 'rgba(13, 148, 136, 0.2)', '#14B8A6', 'Matched Normal Cohort (-11)');
      drawBox(540, 234, 260, 42, 'rgba(100, 116, 139, 0.18)', '#64748B', 'Deduplicated Out (1 / Patient)');
      drawBox(540, 288, 260, 42, 'rgba(217, 119, 6, 0.18)', '#F59E0B', 'Metastatic Excluded (-06)');

      // Parser gate in middle
      drawBox(330, 100, 130, 220, 'rgba(30, 41, 59, 0.9)', '#38BDF8', '');
      ctx.fillStyle = '#38BDF8';
      ctx.font = 'bold 12px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('BARCODE', 395, 195);
      ctx.fillText('FILTER', 395, 212);
      ctx.fillText('pos 14–15', 395, 230);
      ctx.textAlign = 'left';

      samples.forEach((s, i) => {
        const t = Math.max(0, Math.min(1, (localProgress - i * 0.14) / 0.45));
        const curX = 36 + t * 220;
        drawBox(curX, s.laneY - 18, 210, 34, '#0F172A', s.color, s.id);
        if (t > 0.7) {
          ctx.strokeStyle = s.color;
          ctx.lineWidth = 2;
          ctx.setLineDash([4, 3]);
          ctx.beginPath();
          ctx.moveTo(460, s.laneY);
          ctx.lineTo(540, s.destY);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      });
    }

    // Scene 2: Differential Expression & GTEx Normal Rescue
    else if (chIdx === 1) {
      // Left: Boxplot comparison (Tumor vs Normal)
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(80, 95);
      ctx.lineTo(80, 310);
      ctx.lineTo(420, 310);
      ctx.stroke();

      const grow = Math.min(1, localProgress * 1.5);
      // Normal Box
      const normH = 68 * grow;
      drawBox(145, 260 - normH, 70, normH, 'rgba(20, 184, 166, 0.3)', '#14B8A6', 'Normal');
      // Tumor Box
      const tumH = 126 * grow;
      drawBox(275, 240 - tumH, 70, tumH, 'rgba(225, 29, 72, 0.3)', '#F43F5E', 'Tumor');

      // log2FC arrow
      if (localProgress > 0.45) {
        ctx.strokeStyle = '#FBBF24';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(235, 225);
        ctx.lineTo(235, 130);
        ctx.stroke();
        ctx.fillStyle = '#FBBF24';
        ctx.font = 'bold 13px "JetBrains Mono", monospace';
        ctx.fillText('log2FC = +1.60 (3.03×)', 120, 108);
      }

      // Right: GTEx rescue card animation
      const pulse = 0.5 + 0.5 * Math.sin(localProgress * Math.PI * 4);
      drawBox(
        460,
        100,
        340,
        92,
        'rgba(217, 119, 6, 0.14)',
        `rgba(245, 158, 11, ${0.5 + 0.5 * pulse})`,
        ''
      );
      ctx.fillStyle = '#FCD34D';
      ctx.font = 'bold 12px "JetBrains Mono", monospace';
      ctx.fillText('LOW-NORMAL GUARD (n < 10)', 480, 128);
      ctx.fillStyle = '#E2E8F0';
      ctx.font = '12px "Public Sans", sans-serif';
      ctx.fillText('PAAD TCGA Normal: n = 4 (Flagged)', 480, 150);
      ctx.fillText('OV TCGA Normal:   n = 0 (Flagged)', 480, 170);

      if (localProgress > 0.35) {
        drawBox(460, 218, 340, 92, 'rgba(13, 148, 136, 0.2)', '#14B8A6', '');
        ctx.fillStyle = '#5EEAD4';
        ctx.font = 'bold 12px "JetBrains Mono", monospace';
        ctx.fillText('AUTO-RESCUE: UCSC XENA GTEx', 480, 246);
        ctx.fillStyle = '#E2E8F0';
        ctx.font = '12px "Public Sans", sans-serif';
        ctx.fillText('Adds +167 GTEx Healthy Pancreas', 480, 268);
        ctx.fillText('Wilcoxon + limma eBayes → BH-FDR', 480, 288);
      }
    }

    // Scene 3: miRNA Axis & Simpson's Paradox Guard
    else if (chIdx === 2) {
      // Scatter plot inside -01 Primary Tumor ONLY
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(75, 95);
      ctx.lineTo(75, 305);
      ctx.lineTo(410, 305);
      ctx.stroke();

      ctx.fillStyle = '#94A3B8';
      ctx.font = '11px "JetBrains Mono", monospace';
      ctx.fillText('miR-122-5p log2(RPM+1)', 160, 326);

      const nPts = 28;
      const showPts = Math.floor(localProgress * nPts) + 4;
      for (let i = 0; i < Math.min(nPts, showPts); i++) {
        const px = 95 + (i / nPts) * 285;
        const jitter = Math.sin(i * 3.7) * 18;
        const py = 125 + (i / nPts) * 145 + jitter;
        ctx.fillStyle = '#06B6D4';
        ctx.beginPath();
        ctx.arc(px, py, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }

      if (localProgress > 0.35) {
        ctx.strokeStyle = '#F43F5E';
        ctx.lineWidth = 2.5;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.moveTo(95, 125);
        ctx.lineTo(380, 270);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#FDA4AF';
        ctx.font = 'bold 12px "JetBrains Mono", monospace';
        ctx.fillText('Spearman ρ = -0.49 (p = 3.1e-6)', 110, 108);
      }

      // 3'-UTR docking diagram on right
      drawBox(455, 120, 345, 76, 'rgba(30, 41, 59, 0.85)', '#14B8A6', '');
      ctx.fillStyle = '#5EEAD4';
      ctx.font = 'bold 12px "JetBrains Mono", monospace';
      ctx.fillText("mRNA 3'-UTR SEED DOCKING", 475, 146);
      ctx.fillStyle = '#E2E8F0';
      ctx.font = '11px "JetBrains Mono", monospace';
      ctx.fillText("HSPD1 3'-UTR:  5'...ACACUCC...3'", 475, 170);
      ctx.fillStyle = '#FCD34D';
      ctx.fillText("miR-122-5p:    3'...UGUGAGG...5' (8mer)", 475, 186);

      drawBox(455, 224, 345, 80, 'rgba(37, 99, 235, 0.16)', '#3B82F6', '');
      ctx.fillStyle = '#93C5FD';
      ctx.font = 'bold 12px "JetBrains Mono", monospace';
      ctx.fillText('IMMUNE CHECKPOINT CORRELATION', 475, 252);
      ctx.fillStyle = '#E2E8F0';
      ctx.font = '12px "Public Sans", sans-serif';
      ctx.fillText('CD274 (PD-L1) · CTLA4 · PDCD1 · TIGIT · LAG3', 475, 276);
    }

    // Scene 4: Expressed Universe ORA & PPI Network
    else if (chIdx === 3) {
      // Universe filter funnel on left
      drawBox(55, 105, 290, 46, 'rgba(100, 116, 139, 0.25)', '#64748B', 'Whole Genome (~22,000 genes)');
      drawBox(75, 175, 250, 46, 'rgba(13, 148, 136, 0.25)', '#14B8A6', 'Expressed Transcriptome (18,450)');
      drawBox(105, 245, 190, 46, 'rgba(37, 99, 235, 0.3)', '#3B82F6', 'GO / KEGG / GSEA Overlap');

      // Animated PPI Force Graph on right
      const cx = 610;
      const cy = 205;
      const partners = ['HSPE1', 'HSPA9', 'TRAP1', 'MYC', 'NPM1', 'miR-122'];
      const radius = 85 + Math.sin(localProgress * Math.PI * 2) * 8;
      partners.forEach((p, idx) => {
        const angle = (idx / partners.length) * Math.PI * 2 + localProgress * 0.9;
        const nx = cx + Math.cos(angle) * radius;
        const ny = cy + Math.sin(angle) * radius;

        ctx.strokeStyle = p.startsWith('miR') ? '#F59E0B' : '#3B82F6';
        ctx.lineWidth = 2;
        if (p.startsWith('miR')) ctx.setLineDash([5, 3]);
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(nx, ny);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = p.startsWith('miR') ? '#D97706' : '#0284C7';
        ctx.beginPath();
        ctx.arc(nx, ny, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 10px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(p, nx, ny + 3);
      });

      ctx.fillStyle = '#0F766E';
      ctx.beginPath();
      ctx.arc(cx, cy, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 11px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('HSPD1', cx, cy + 4);
      ctx.textAlign = 'left';
    }

    // Scene 5: Kaplan-Meier Survival & Multivariate Cox PH
    else if (chIdx === 4) {
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(80, 95);
      ctx.lineTo(80, 305);
      ctx.lineTo(440, 305);
      ctx.stroke();

      const steps = 12;
      const reveal = Math.max(1, Math.floor(localProgress * steps));

      // Low Expression (Blue, slower drop)
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(80, 110);
      for (let i = 1; i <= reveal; i++) {
        const x = 80 + (i / steps) * 340;
        const prevY = 110 + ((i - 1) / steps) * 70;
        const curY = 110 + (i / steps) * 70;
        ctx.lineTo(x, prevY);
        ctx.lineTo(x, curY);
      }
      ctx.stroke();

      // High Expression (Rose, faster drop)
      ctx.strokeStyle = '#F43F5E';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(80, 110);
      for (let i = 1; i <= reveal; i++) {
        const x = 80 + (i / steps) * 340;
        const prevY = 110 + ((i - 1) / steps) * 160;
        const curY = 110 + (i / steps) * 160;
        ctx.lineTo(x, prevY);
        ctx.lineTo(x, curY);
      }
      ctx.stroke();

      ctx.fillStyle = '#E2E8F0';
      ctx.font = '11px "JetBrains Mono", monospace';
      ctx.fillText('OS Months (0 → 60)', 205, 326);

      drawBox(480, 105, 320, 96, 'rgba(30, 41, 59, 0.85)', '#F43F5E', '');
      ctx.fillStyle = '#FDA4AF';
      ctx.font = 'bold 12px "JetBrains Mono", monospace';
      ctx.fillText('MULTIVARIATE COX PH MODEL', 500, 132);
      ctx.fillStyle = '#F8FAFC';
      ctx.font = '12px "Public Sans", sans-serif';
      ctx.fillText('Adjusted for Age + Sex + Stage I–IV', 500, 156);
      ctx.fillText('HR = 1.48 (1.12–1.95) · cox.zph p = 0.41', 500, 178);

      drawBox(480, 222, 320, 82, 'rgba(13, 148, 136, 0.18)', '#14B8A6', '');
      ctx.fillStyle = '#5EEAD4';
      ctx.font = 'bold 12px "JetBrains Mono", monospace';
      ctx.fillText('TIME-DEPENDENT ROC AUC', 500, 250);
      ctx.fillStyle = '#E2E8F0';
      ctx.font = '12px "JetBrains Mono", monospace';
      ctx.fillText('1-Yr: 0.66  |  3-Yr: 0.71  |  5-Yr: 0.74', 500, 276);
    }

    // Scene 6: Leakage-Free 5-Fold Cross-Validation Firewall
    else {
      drawBox(50, 100, 760, 44, 'rgba(30, 41, 59, 0.85)', '#38BDF8', 'Step 6A: Split Deduplicated Patients (-01) into 5 Stratified Folds FIRST');

      const foldW = 136;
      const testFold = Math.floor(localProgress * 5) % 5;
      for (let f = 0; f < 5; f++) {
        const isTest = f === testFold;
        drawBox(
          50 + f * (foldW + 20),
          166,
          foldW,
          44,
          isTest ? 'rgba(244, 63, 94, 0.25)' : 'rgba(13, 148, 136, 0.25)',
          isTest ? '#F43F5E' : '#14B8A6',
          isTest ? `Fold ${f + 1}: TEST` : `Fold ${f + 1}: TRAIN`
        );
      }

      // Firewall barrier
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([7, 4]);
      ctx.beginPath();
      ctx.moveTo(50, 228);
      ctx.lineTo(810, 228);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#FCD34D';
      ctx.font = 'bold 11px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('DATA-LEAKAGE FIREWALL · Z-SCORE & CUTPOINTS FIT STRICTLY INSIDE TRAIN FOLDS', 430, 246);
      ctx.textAlign = 'left';

      drawBox(50, 268, 370, 56, 'rgba(37, 99, 235, 0.2)', '#3B82F6', 'ElasticNet / Random Forest Fit');
      drawBox(440, 268, 370, 56, 'rgba(16, 185, 129, 0.2)', '#10B981', 'Out-of-Fold ROC-AUC = 0.84 (Honest CV)');
    }
  }, [isOpen, viewMode, videoTime, activeVideoChapter]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-label="OncoAxis Bioinformatics Pipeline Guide, Flowchart, and Animated Video"
    >
      <div className="w-full max-w-6xl max-h-[92vh] flex flex-col bg-white dark:bg-[#0D1119] border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl overflow-hidden">
        {/* Modal Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white font-display">
              Pan-Cancer Bioinformatics Pipeline Guide &amp; Visual Walkthrough
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Animated 60-second explanation, interactive architecture flowchart, and plain-English worked examples
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md">
              <button
                type="button"
                onClick={() => setViewMode('video')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded cursor-pointer transition-colors ${
                  viewMode === 'video'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                }`}
              >
                <Film className="w-3.5 h-3.5" />
                Animated Video
              </button>
              <button
                type="button"
                onClick={() => setViewMode('flowchart')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded cursor-pointer transition-colors ${
                  viewMode === 'flowchart'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                }`}
              >
                <GitBranch className="w-3.5 h-3.5" />
                Interactive Flowchart
              </button>
              <button
                type="button"
                onClick={() => setViewMode('examples')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded cursor-pointer transition-colors ${
                  viewMode === 'examples'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                Worked Examples
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close Pipeline Guide"
              className="p-2 text-slate-500 hover:text-slate-900 dark:hover:text-white rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* VIEW 1: ANIMATED EXPLAINER VIDEO */}
          {viewMode === 'video' && (
            <div className="space-y-4">
              <div className="border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden bg-[#090E1A]">
                <canvas
                  ref={canvasRef}
                  width={860}
                  height={350}
                  className="w-full h-auto block"
                />

                {/* Subtitles / Narration Bar */}
                <div className="px-5 py-3 bg-slate-950/90 border-t border-slate-800 text-xs text-slate-200 flex flex-wrap items-center justify-between gap-3">
                  <div className="max-w-3xl leading-relaxed">
                    <span className="font-mono font-semibold text-cyan-400 mr-2">
                      [{activeVideoChapter.step}]
                    </span>
                    {activeVideoChapter.summary}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onRunGuidedExample(activeVideoChapter.tryQuery, activeVideoChapter.tryCancers);
                      onClose();
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Try {activeVideoChapter.step} Live
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Video Transport Controls */}
                <div className="px-4 py-3 bg-slate-900 border-t border-slate-800 space-y-2.5">
                  <div className="flex items-center gap-3">
                    <input
                      type="range"
                      min={0}
                      max={60}
                      step={0.1}
                      value={videoTime}
                      onChange={(e) => setVideoTime(Number(e.target.value))}
                      className="flex-1 accent-blue-500 cursor-pointer"
                      aria-label="Video timeline scrubber"
                    />
                    <span className="text-xs font-mono tabular-nums text-slate-300 shrink-0">
                      00:{String(Math.floor(videoTime)).padStart(2, '0')} / 01:00
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          if (videoTime >= 60) setVideoTime(0);
                          setIsPlaying(!isPlaying);
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded cursor-pointer"
                      >
                        {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                        {isPlaying ? 'Pause' : videoTime >= 60 ? 'Replay' : 'Play'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setVideoTime(0);
                          setIsPlaying(true);
                        }}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs text-slate-200 bg-slate-800 hover:bg-slate-700 rounded cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Restart
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setVoiceEnabled(!voiceEnabled)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs rounded border cursor-pointer ${
                          voiceEnabled
                            ? 'bg-teal-600 border-teal-500 text-white'
                            : 'bg-slate-800 border-slate-700 text-slate-300 hover:text-white'
                        }`}
                      >
                        {voiceEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                        {voiceEnabled ? 'Voiceover On' : 'Voiceover Off'}
                      </button>

                      <div className="flex items-center gap-1 p-0.5 bg-slate-800 rounded border border-slate-700">
                        {[0.75, 1, 1.5].map((spd) => (
                          <button
                            key={spd}
                            type="button"
                            onClick={() => setPlaybackRate(spd)}
                            className={`px-2 py-1 text-[11px] font-mono rounded cursor-pointer ${
                              playbackRate === spd ? 'bg-blue-600 text-white' : 'text-slate-300'
                            }`}
                          >
                            {spd}x
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Chapter Jump Pills */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
                {CHAPTERS.map((ch) => {
                  const active = ch.id === activeVideoChapter.id;
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => {
                        setVideoTime(ch.durationRange[0] + 0.1);
                        setIsPlaying(true);
                      }}
                      className={`p-2.5 text-left rounded-md border transition-colors cursor-pointer ${
                        active
                          ? 'bg-blue-50 dark:bg-blue-950/50 border-blue-500 text-blue-800 dark:text-blue-200'
                          : 'bg-slate-50 dark:bg-slate-900/40 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-slate-400'
                      }`}
                    >
                      <div className="text-[10px] font-mono text-slate-400">
                        00:{String(ch.durationRange[0]).padStart(2, '0')} · {ch.step}
                      </div>
                      <div className="text-xs font-semibold truncate mt-0.5">{ch.shortLabel}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* VIEW 2: INTERACTIVE ARCHITECTURE FLOWCHART */}
          {viewMode === 'flowchart' && (
            <div className="space-y-5">
              <div className="border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#090D14] rounded-lg p-4 overflow-x-auto">
                <svg
                  viewBox="0 0 920 290"
                  className="w-full min-w-[740px] h-auto"
                  role="img"
                  aria-label="Interactive Pan-Cancer Multi-Omics Analysis Flowchart"
                >
                  {/* Top Input Banner */}
                  <rect x="20" y="16" width="880" height="44" rx="6" className="fill-white dark:fill-slate-900 stroke-blue-500" strokeWidth="1.5" />
                  <text x="460" y="35" textAnchor="middle" className="fill-slate-900 dark:fill-white text-[11px] font-mono font-bold">
                    UNIVERSAL QUERY ENGINE: HGNC Symbol · Ensembl ID · miRBase miRNA · Comma Signature · GeneA / GeneB Ratio · Free Text
                  </text>
                  <text x="460" y="51" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[10px] font-mono">
                    Normalized against MyGene.info / miRBase v22 + Cohort Matrix (TCGA · GTEx · cBioPortal · Custom CSV)
                  </text>

                  {/* Connector down */}
                  <line x1="460" y1="60" x2="460" y2="82" stroke="#3B82F6" strokeWidth="2" />

                  {/* Row 1 of Pipeline Boxes: Steps 1 -> 2 -> 3 */}
                  {[
                    { id: 'barcode', x: 20, y: 82, step: 'STEP 1', title: 'TCGA Barcode QC', sub: '-01 Tumor · -11 Normal · Drop -06 & Dupes' },
                    { id: 'de', x: 330, y: 82, step: 'STEP 2', title: 'Diff. Expression + GTEx', sub: 'Wilcoxon + eBayes · Auto-GTEx if n < 10' },
                    { id: 'mirna', x: 640, y: 82, step: 'STEP 3', title: 'miRNA & Immune Axis', sub: 'Tumor (-01) Only · Spearman · BH-FDR' },
                  ].map((node, i) => {
                    const isSel = selectedFlowId === node.id;
                    return (
                      <g
                        key={node.id}
                        onClick={() => setSelectedFlowId(node.id)}
                        className="cursor-pointer"
                      >
                        <rect
                          x={node.x}
                          y={node.y}
                          width="260"
                          height="74"
                          rx="6"
                          className={
                            isSel
                              ? 'fill-blue-600 stroke-blue-400'
                              : 'fill-white dark:fill-slate-900 stroke-slate-300 dark:stroke-slate-700 hover:stroke-blue-500'
                          }
                          strokeWidth="1.8"
                        />
                        <text x={node.x + 14} y={node.y + 22} className={`text-[10px] font-mono font-bold ${isSel ? 'fill-blue-100' : 'fill-blue-600 dark:fill-blue-400'}`}>
                          {node.step}
                        </text>
                        <text x={node.x + 14} y={node.y + 41} className={`text-[13px] font-bold ${isSel ? 'fill-white' : 'fill-slate-900 dark:fill-white'}`}>
                          {node.title}
                        </text>
                        <text x={node.x + 14} y={node.y + 60} className={`text-[10px] font-mono ${isSel ? 'fill-blue-100' : 'fill-slate-500 dark:fill-slate-400'}`}>
                          {node.sub}
                        </text>
                        {i < 2 && (
                          <path
                            d={`M ${node.x + 260} ${node.y + 37} L ${node.x + 306} ${node.y + 37}`}
                            stroke="#0891B2"
                            strokeWidth="2"
                          />
                        )}
                      </g>
                    );
                  })}

                  {/* Connector down from Step 3 to Step 4 */}
                  <path d="M 770 156 L 770 176 L 150 176 L 150 194" fill="none" stroke="#0891B2" strokeWidth="2" />

                  {/* Row 2 of Pipeline Boxes: Steps 4 -> 5 -> 6 */}
                  {[
                    { id: 'pathways', x: 20, y: 194, step: 'STEP 4', title: 'ORA / GSEA & STRING PPI', sub: 'Expressed N=18,450 · Cytoscape Graph' },
                    { id: 'survival', x: 330, y: 194, step: 'STEP 5', title: 'TCGA-CDR Survival & Cox', sub: 'KM · Stage/Sex/Subtype · cox.zph · ROC' },
                    { id: 'ml', x: 640, y: 194, step: 'STEP 6', title: 'Zero-Leakage ML & Multi-Omics', sub: '5-Fold CV · cBioPortal Mut/CNV · Export' },
                  ].map((node, i) => {
                    const isSel = selectedFlowId === node.id;
                    return (
                      <g
                        key={node.id}
                        onClick={() => setSelectedFlowId(node.id)}
                        className="cursor-pointer"
                      >
                        <rect
                          x={node.x}
                          y={node.y}
                          width="260"
                          height="74"
                          rx="6"
                          className={
                            isSel
                              ? 'fill-blue-600 stroke-blue-400'
                              : 'fill-white dark:fill-slate-900 stroke-slate-300 dark:stroke-slate-700 hover:stroke-blue-500'
                          }
                          strokeWidth="1.8"
                        />
                        <text x={node.x + 14} y={node.y + 22} className={`text-[10px] font-mono font-bold ${isSel ? 'fill-blue-100' : 'fill-blue-600 dark:fill-blue-400'}`}>
                          {node.step}
                        </text>
                        <text x={node.x + 14} y={node.y + 41} className={`text-[13px] font-bold ${isSel ? 'fill-white' : 'fill-slate-900 dark:fill-white'}`}>
                          {node.title}
                        </text>
                        <text x={node.x + 14} y={node.y + 60} className={`text-[10px] font-mono ${isSel ? 'fill-blue-100' : 'fill-slate-500 dark:fill-slate-400'}`}>
                          {node.sub}
                        </text>
                        {i < 2 && (
                          <path
                            d={`M ${node.x + 260} ${node.y + 37} L ${node.x + 306} ${node.y + 37}`}
                            stroke="#0891B2"
                            strokeWidth="2"
                          />
                        )}
                      </g>
                    );
                  })}
                </svg>
              </div>

              {/* Detail Inspector for Clicked Flowchart Node */}
              <div className="p-5 border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1119] rounded-lg space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <span className="text-xs font-mono font-semibold text-blue-600 dark:text-blue-400">
                      {activeFlowChapter.step} · Click any flowchart box above to inspect
                    </span>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white mt-0.5">
                      {activeFlowChapter.title}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onRunGuidedExample(activeFlowChapter.tryQuery, activeFlowChapter.tryCancers);
                      onClose();
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md cursor-pointer"
                  >
                    Launch Example ({activeFlowChapter.tryQuery})
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {activeFlowChapter.summary}
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                  <div className="p-3.5 rounded border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 space-y-1.5">
                    <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                      {activeFlowChapter.easyExampleTitle}
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                      {activeFlowChapter.easyExampleBody}
                    </p>
                    <div className="text-[11px] font-mono text-teal-700 dark:text-teal-400 pt-1">
                      {activeFlowChapter.workedNumbers}
                    </div>
                  </div>

                  <div className="p-3.5 rounded border border-amber-200 dark:border-amber-900/60 bg-amber-50/50 dark:bg-amber-950/20 space-y-1.5">
                    <div className="text-xs font-semibold text-amber-900 dark:text-amber-300">
                      Why Strict Methodology Matters (Pitfall Prevented)
                    </div>
                    <p className="text-xs text-amber-800 dark:text-amber-200/90 leading-relaxed">
                      {activeFlowChapter.pitfallAvoided}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* VIEW 3: EASY STEP-BY-STEP WORKED EXAMPLES */}
          {viewMode === 'examples' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {CHAPTERS.map((ch) => (
                <div
                  key={ch.id}
                  className="p-4 border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/30 rounded-lg flex flex-col justify-between space-y-3"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-mono font-bold text-blue-600 dark:text-blue-400">
                        {ch.step}
                      </span>
                      <span className="text-[11px] font-mono text-slate-400">{ch.shortLabel}</span>
                    </div>
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white">{ch.title}</h4>
                    <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                      {ch.easyExampleTitle}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                      {ch.easyExampleBody}
                    </p>
                    <div className="p-2.5 rounded bg-white dark:bg-[#0D1119] border border-slate-200 dark:border-slate-800 text-[11px] font-mono text-teal-700 dark:text-teal-400">
                      {ch.workedNumbers}
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      Guard: {ch.pitfallAvoided}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        onRunGuidedExample(ch.tryQuery, ch.tryCancers);
                        onClose();
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 rounded cursor-pointer shrink-0"
                    >
                      Try Live
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
