# OncoAxis Pan-Cancer Explorer

**Publication-Grade Pan-Cancer Multi-Omics & Gene–miRNA Regulatory Axis Analysis Platform**

OncoAxis generalizes TCGA/GTEx/cBioPortal bioinformatics workflows into a dynamic, query-driven platform supporting HGNC gene symbols, Ensembl IDs, mature/precursor miRNAs, multi-gene signatures, and free-text biomedical queries across 33 TCGA cancer types.

---

## Repository Architecture

```text
.
├── .github/workflows/
│   └── deploy-pages.yml        # Automated GitHub Pages CI/CD ($0/month frontend)
├── backend/
│   ├── analysis/
│   │   ├── ml_engine.py        # Leakage-free 5-fold CV ElasticNet & Random Forest
│   │   ├── stats_engine.py     # TCGA barcode parser, Wilcoxon, Bayes mod-t, BH-FDR
│   │   └── survival_engine.py  # lifelines KM, MaxStat, Multi-Cox PH, cox.zph, Time-ROC
│   ├── services/
│   │   └── external_apis.py    # Async httpx clients (Xena, cBioPortal, STRING v12, g:Profiler)
│   ├── Dockerfile              # Ready for Hugging Face Spaces / Render / Fly.io
│   ├── main.py                 # FastAPI compute server
│   └── requirements.txt
├── src/
│   ├── components/
│   │   ├── tabs/               # Expression, miRNA, Pathways, Survival, ML, QC & Export
│   │   ├── CytoscapeNetwork.tsx
│   │   ├── DataTable.tsx
│   │   ├── ParameterSidebar.tsx
│   │   ├── PlotlyChart.tsx     # 300 DPI PNG & SVG export
│   │   └── SearchCommandBar.tsx
│   ├── data/
│   │   └── tcgaCatalog.ts      # 33 TCGA cohorts, presets, HGNC & miRBase index
│   ├── engine/
│   │   ├── customParser.ts     # CSV/TSV matrix parser + TCGA template
│   │   ├── enrichment.ts       # Live MyGene, STRING v12, g:Profiler, Preranked GSEA
│   │   ├── ml.ts               # Standalone leakage-free 5-fold CV engine
│   │   ├── orchestrator.ts     # Multi-omics pipeline coordinator
│   │   ├── queryParser.ts      # Free-text & miRBase/Ensembl query normalizer
│   │   ├── statistics.ts       # Pure TS statistical inference engine
│   │   └── survival.ts         # Pure TS KM, Log-Rank, Cox PH, cox.zph, Time-ROC
│   ├── types/
│   └── App.tsx
├── docker-compose.yml
├── index.html
├── package.json
└── vite.config.ts
```

---

## System Data Flow

```text
[Universal Search Bar] ──▶ [Query Parser & HGNC/miRBase Normalizer]
                                      │
         ┌────────────────────────────┴────────────────────────────┐
         ▼                                                         ▼
[Standalone Browser Engine]                               [FastAPI Compute Backend]
 - Live MyGene.info / STRING v12 / g:Profiler              - UCSC Xena / cBioPortal REST
 - Pure TS Wilcoxon, Bayes mod-t, BH-FDR                   - SciPy / Statsmodels / Lifelines
 - Pure TS KM, Cox PH, cox.zph, Time-ROC                   - Scikit-Learn Leakage-Free CV
 - Local CSV/TSV Matrix Processor                          - Diskcache persistence
         └────────────────────────────┬────────────────────────────┘
                                      ▼
       [6 Analytical Modules + 300 DPI SVG/PNG + Multi-Sheet .xlsx Report]
```

---

## Quick Start (Local Development & Docker Compose)

### 1. Frontend Only (Standalone Mode)
```bash
npm install
npm run dev
```
Open `http://localhost:3000` and click **Load Example: HSP60 (HSPD1)–miRNA Axis (13 Cancers)** to test the complete end-to-end workflow immediately.

### 2. Full-Stack (Frontend + FastAPI Statistical Backend)
```bash
docker compose up --build
```
- Frontend: `http://localhost:3000`
- FastAPI Backend Docs: `http://localhost:8000/docs`
In the workspace left sidebar under **04. Compute Backend**, enter `http://localhost:8000` to route analyses through the Python SciPy/Lifelines/Scikit-Learn container.

---

## GitHub Pages Deployment ($0/month)

1. Push this repository to GitHub (`main` branch).
2. In **Settings → Pages**, set **Source** to **GitHub Actions**.
3. Every push to `main` triggers `.github/workflows/deploy-pages.yml`, running `npm run lint`, building the Vite bundle, and publishing to GitHub Pages.
4. *(Optional)* Deploy `/backend/Dockerfile` to Hugging Face Spaces, Render, or Fly.io free tier and point the sidebar backend URL to your deployed endpoint.

---

## Scientific Methodology & Safeguards

1. **Strict TCGA Barcode Filtering & Deduplication:** Parses 15-character TCGA barcodes (`-01` Primary Solid Tumor, `-11` Solid Tissue Normal, `-06` Metastatic). Never pools metastatic samples with normal controls; deduplicates to 1 primary tumor sample per 12-character patient barcode (`TCGA-XX-XXXX`) prior to survival, correlation, and ML modeling.
2. **Low-Normal Cohort Detection & GTEx Fallback:** Flags cohorts with `< 10` matched normals (e.g., `OV`, `PAAD`, `GBM`, `LGG`) and provides one-click switching to UCSC Xena Toil `TCGA + GTEx` reference normals.
3. **Simpson's Paradox Prevention:** Computes miRNA–mRNA and gene co-expression correlations strictly within a single tissue state (`Primary Tumor -01` default, with explicit toggle for `Normal -11`), reporting Spearman rank correlation (default) and BH-FDR adjusted p-values cross-referenced against miRTarBase, TargetScan, and miRDB.
4. **Expressed Transcriptome Background:** Over-representation analysis (GO BP/MF/CC, KEGG, Reactome) constrains the statistical background universe (`N=18,450`) to expressed transcripts, paired with preranked MSigDB Hallmark GSEA.
5. **TCGA-CDR Survival Rigor:** Supports `OS`, `DSS`, `DFI`, and `PFI` endpoints with Kaplan-Meier risk tables, Median/MaxStat/Quartile stratification, Multivariate Cox PH (adjusting for age, sex, and stage), Schoenfeld residual proportional hazards testing (`cox.zph`), and 1-, 3-, and 5-year time-dependent ROC AUC.
6. **Leakage-Free Machine Learning:** Splits 5-fold CV folds *before* target binarization, standardization, and model fitting (`ElasticNet` and `Random Forest`).
