import { TcgaCancerInfo } from '../types/bioinformatics';

export const TCGA_CANCERS: TcgaCancerInfo[] = [
  { code: 'BRCA', name: 'Breast Invasive Carcinoma', organGroup: 'Gynecological', isMajor13: true, tcgaTumorCount: 1091, tcgaNormalCount: 113, gtexNormalCount: 179, gtexTissueLabel: 'Breast - Mammary Tissue', cbioportalStudyId: 'brca_tcga_pan_can_atlas_2018' },
  { code: 'LUAD', name: 'Lung Adenocarcinoma', organGroup: 'Solid', isMajor13: true, tcgaTumorCount: 515, tcgaNormalCount: 59, gtexNormalCount: 288, gtexTissueLabel: 'Lung', cbioportalStudyId: 'luad_tcga_pan_can_atlas_2018' },
  { code: 'LUSC', name: 'Lung Squamous Cell Carcinoma', organGroup: 'Solid', isMajor13: true, tcgaTumorCount: 501, tcgaNormalCount: 49, gtexNormalCount: 288, gtexTissueLabel: 'Lung', cbioportalStudyId: 'lusc_tcga_pan_can_atlas_2018' },
  { code: 'COAD', name: 'Colon Adenocarcinoma', organGroup: 'GI Tract', isMajor13: true, tcgaTumorCount: 458, tcgaNormalCount: 41, gtexNormalCount: 308, gtexTissueLabel: 'Colon - Transverse/Sigmoid', cbioportalStudyId: 'coadread_tcga_pan_can_atlas_2018' },
  { code: 'STAD', name: 'Stomach Adenocarcinoma', organGroup: 'GI Tract', isMajor13: true, tcgaTumorCount: 375, tcgaNormalCount: 32, gtexNormalCount: 174, gtexTissueLabel: 'Stomach', cbioportalStudyId: 'stad_tcga_pan_can_atlas_2018' },
  { code: 'LIHC', name: 'Liver Hepatocellular Carcinoma', organGroup: 'GI Tract', isMajor13: true, tcgaTumorCount: 371, tcgaNormalCount: 50, gtexNormalCount: 110, gtexTissueLabel: 'Liver', cbioportalStudyId: 'lihc_tcga_pan_can_atlas_2018' },
  { code: 'KIRC', name: 'Kidney Renal Clear Cell Carcinoma', organGroup: 'Solid', isMajor13: true, tcgaTumorCount: 533, tcgaNormalCount: 72, gtexNormalCount: 28, gtexTissueLabel: 'Kidney - Cortex', cbioportalStudyId: 'kirc_tcga_pan_can_atlas_2018' },
  { code: 'KIRP', name: 'Kidney Renal Papillary Cell Carcinoma', organGroup: 'Solid', isMajor13: false, tcgaTumorCount: 289, tcgaNormalCount: 32, gtexNormalCount: 28, gtexTissueLabel: 'Kidney - Cortex', cbioportalStudyId: 'kirp_tcga_pan_can_atlas_2018' },
  { code: 'KICH', name: 'Kidney Chromophobe', organGroup: 'Solid', isMajor13: false, tcgaTumorCount: 65, tcgaNormalCount: 24, gtexNormalCount: 28, gtexTissueLabel: 'Kidney - Cortex', cbioportalStudyId: 'kich_tcga_pan_can_atlas_2018' },
  { code: 'PRAD', name: 'Prostate Adenocarcinoma', organGroup: 'Solid', isMajor13: true, tcgaTumorCount: 498, tcgaNormalCount: 52, gtexNormalCount: 100, gtexTissueLabel: 'Prostate', cbioportalStudyId: 'prad_tcga_pan_can_atlas_2018' },
  { code: 'HNSC', name: 'Head & Neck Squamous Cell Carcinoma', organGroup: 'Solid', isMajor13: true, tcgaTumorCount: 520, tcgaNormalCount: 44, gtexNormalCount: 0, gtexTissueLabel: 'Salivary / Esophagus Mucosa', cbioportalStudyId: 'hnsc_tcga_pan_can_atlas_2018' },
  { code: 'THCA', name: 'Thyroid Carcinoma', organGroup: 'Endocrine', isMajor13: true, tcgaTumorCount: 505, tcgaNormalCount: 59, gtexNormalCount: 279, gtexTissueLabel: 'Thyroid', cbioportalStudyId: 'thca_tcga_pan_can_atlas_2018' },
  { code: 'BLCA', name: 'Bladder Urothelial Carcinoma', organGroup: 'Solid', isMajor13: true, tcgaTumorCount: 408, tcgaNormalCount: 19, gtexNormalCount: 9, gtexTissueLabel: 'Bladder', cbioportalStudyId: 'blca_tcga_pan_can_atlas_2018' },
  { code: 'UCEC', name: 'Uterine Corpus Endometrial Carcinoma', organGroup: 'Gynecological', isMajor13: true, tcgaTumorCount: 545, tcgaNormalCount: 35, gtexNormalCount: 78, gtexTissueLabel: 'Uterus', cbioportalStudyId: 'ucec_tcga_pan_can_atlas_2018' },
  { code: 'ESCA', name: 'Esophageal Carcinoma', organGroup: 'GI Tract', isMajor13: true, tcgaTumorCount: 162, tcgaNormalCount: 11, gtexNormalCount: 653, gtexTissueLabel: 'Esophagus', cbioportalStudyId: 'esca_tcga_pan_can_atlas_2018' },
  { code: 'PAAD', name: 'Pancreatic Adenocarcinoma', organGroup: 'GI Tract', isMajor13: false, tcgaTumorCount: 178, tcgaNormalCount: 4, gtexNormalCount: 167, gtexTissueLabel: 'Pancreas', cbioportalStudyId: 'paad_tcga_pan_can_atlas_2018' },
  { code: 'OV', name: 'Ovarian Serous Cystadenocarcinoma', organGroup: 'Gynecological', isMajor13: false, tcgaTumorCount: 374, tcgaNormalCount: 0, gtexNormalCount: 88, gtexTissueLabel: 'Ovary', cbioportalStudyId: 'ov_tcga_pan_can_atlas_2018' },
  { code: 'GBM', name: 'Glioblastoma Multiforme', organGroup: 'CNS', isMajor13: false, tcgaTumorCount: 154, tcgaNormalCount: 5, gtexNormalCount: 1152, gtexTissueLabel: 'Brain - Cortex', cbioportalStudyId: 'gbm_tcga_pan_can_atlas_2018' },
  { code: 'LGG', name: 'Brain Lower Grade Glioma', organGroup: 'CNS', isMajor13: false, tcgaTumorCount: 511, tcgaNormalCount: 0, gtexNormalCount: 1152, gtexTissueLabel: 'Brain - Cortex', cbioportalStudyId: 'lgg_tcga_pan_can_atlas_2018' },
  { code: 'CESC', name: 'Cervical Squamous Cell Carcinoma', organGroup: 'Gynecological', isMajor13: false, tcgaTumorCount: 304, tcgaNormalCount: 3, gtexNormalCount: 10, gtexTissueLabel: 'Cervix', cbioportalStudyId: 'cesc_tcga_pan_can_atlas_2018' },
  { code: 'READ', name: 'Rectum Adenocarcinoma', organGroup: 'GI Tract', isMajor13: false, tcgaTumorCount: 166, tcgaNormalCount: 10, gtexNormalCount: 308, gtexTissueLabel: 'Colon - Sigmoid', cbioportalStudyId: 'coadread_tcga_pan_can_atlas_2018' },
  { code: 'SKCM', name: 'Skin Cutaneous Melanoma', organGroup: 'Solid', isMajor13: false, tcgaTumorCount: 103, tcgaNormalCount: 1, gtexNormalCount: 557, gtexTissueLabel: 'Skin', cbioportalStudyId: 'skcm_tcga_pan_can_atlas_2018' },
  { code: 'SARC', name: 'Sarcoma', organGroup: 'Other', isMajor13: false, tcgaTumorCount: 259, tcgaNormalCount: 2, gtexNormalCount: 396, gtexTissueLabel: 'Muscle - Skeletal / Adipose', cbioportalStudyId: 'sarc_tcga_pan_can_atlas_2018' },
  { code: 'CHOL', name: 'Cholangiocarcinoma', organGroup: 'GI Tract', isMajor13: false, tcgaTumorCount: 36, tcgaNormalCount: 9, gtexNormalCount: 110, gtexTissueLabel: 'Liver', cbioportalStudyId: 'chol_tcga_pan_can_atlas_2018' },
  { code: 'ACC', name: 'Adrenocortical Carcinoma', organGroup: 'Endocrine', isMajor13: false, tcgaTumorCount: 79, tcgaNormalCount: 0, gtexNormalCount: 128, gtexTissueLabel: 'Adrenal Gland', cbioportalStudyId: 'acc_tcga_pan_can_atlas_2018' },
  { code: 'PCPG', name: 'Pheochromocytoma & Paraganglioma', organGroup: 'Endocrine', isMajor13: false, tcgaTumorCount: 179, tcgaNormalCount: 3, gtexNormalCount: 128, gtexTissueLabel: 'Adrenal Gland', cbioportalStudyId: 'pcpg_tcga_pan_can_atlas_2018' },
  { code: 'THYM', name: 'Thymoma', organGroup: 'Other', isMajor13: false, tcgaTumorCount: 119, tcgaNormalCount: 2, gtexNormalCount: 337, gtexTissueLabel: 'Whole Blood', cbioportalStudyId: 'thym_tcga_pan_can_atlas_2018' },
  { code: 'TGCT', name: 'Testicular Germ Cell Tumors', organGroup: 'Other', isMajor13: false, tcgaTumorCount: 150, tcgaNormalCount: 0, gtexNormalCount: 165, gtexTissueLabel: 'Testis', cbioportalStudyId: 'tgct_tcga_pan_can_atlas_2018' },
  { code: 'UCS', name: 'Uterine Carcinosarcoma', organGroup: 'Gynecological', isMajor13: false, tcgaTumorCount: 56, tcgaNormalCount: 0, gtexNormalCount: 78, gtexTissueLabel: 'Uterus', cbioportalStudyId: 'ucs_tcga_pan_can_atlas_2018' },
  { code: 'MESO', name: 'Mesothelioma', organGroup: 'Other', isMajor13: false, tcgaTumorCount: 86, tcgaNormalCount: 0, gtexNormalCount: 288, gtexTissueLabel: 'Lung', cbioportalStudyId: 'meso_tcga_pan_can_atlas_2018' },
  { code: 'UVM', name: 'Uveal Melanoma', organGroup: 'Other', isMajor13: false, tcgaTumorCount: 80, tcgaNormalCount: 0, gtexNormalCount: 0, gtexTissueLabel: 'None', cbioportalStudyId: 'uvm_tcga_pan_can_atlas_2018' },
  { code: 'DLBC', name: 'Lymphoid Neoplasm Diffuse Large B-cell Lymphoma', organGroup: 'Hematologic', isMajor13: false, tcgaTumorCount: 48, tcgaNormalCount: 0, gtexNormalCount: 337, gtexTissueLabel: 'Whole Blood', cbioportalStudyId: 'dlbc_tcga_pan_can_atlas_2018' },
  { code: 'LAML', name: 'Acute Myeloid Leukemia', organGroup: 'Hematologic', isMajor13: false, tcgaTumorCount: 151, tcgaNormalCount: 0, gtexNormalCount: 337, gtexTissueLabel: 'Whole Blood', cbioportalStudyId: 'laml_tcga_pan_can_atlas_2018' },
];

export const CANCER_PRESETS: { id: string; label: string; codes: string[] }[] = [
  {
    id: 'major13',
    label: '13 Major Solid Tumors',
    codes: TCGA_CANCERS.filter((c) => c.isMajor13).map((c) => c.code),
  },
  {
    id: 'all33',
    label: 'All 33 TCGA Cancers',
    codes: TCGA_CANCERS.map((c) => c.code),
  },
  {
    id: 'gyn',
    label: 'Gynecological',
    codes: TCGA_CANCERS.filter((c) => c.organGroup === 'Gynecological').map((c) => c.code),
  },
  {
    id: 'gi',
    label: 'GI Tract',
    codes: TCGA_CANCERS.filter((c) => c.organGroup === 'GI Tract').map((c) => c.code),
  },
  {
    id: 'low_normal_gtex',
    label: 'GTEx-Required (OV, PAAD, GBM, LGG)',
    codes: ['OV', 'PAAD', 'GBM', 'LGG', 'SKCM', 'ACC'],
  },
];

export interface HgncEntry {
  symbol: string;
  ensemblId: string;
  hgncId: string;
  fullName: string;
  chromosome: string;
  summary: string;
  coexpressedPartners: string[];
  pathways: string[];
  defaultLog2FcBias: number;
  defaultHrBias: number;
  validatedMirnas: {
    mature: string;
    precursor: string;
    databases: ('miRTarBase' | 'TargetScan' | 'miRDB')[];
    seedType: string;
    baseR: number;
  }[];
}

export const HGNC_GENE_INDEX: Record<string, HgncEntry> = {
  HSPD1: {
    symbol: 'HSPD1',
    ensemblId: 'ENSG00000144381',
    hgncId: 'HGNC:5261',
    fullName: 'Heat Shock Protein Family D (Hsp60) Member 1',
    chromosome: '2q33.1',
    summary:
      'Mitochondrial chaperonin essential for folding and assembly of newly imported proteins; frequently upregulated across epithelial malignancies to sustain bioenergetic fitness and suppress apoptosis.',
    coexpressedPartners: ['HSPE1', 'HSPA9', 'TRAP1', 'LONP1', 'CLPP', 'PHB', 'PHB2', 'NPM1', 'CCT2', 'CCT5', 'MYC', 'EIF4E'],
    pathways: ['Mitochondrial Protein Import', 'Unfolded Protein Response (UPR)', 'MYC Targets V1', 'Oxidative Phosphorylation'],
    defaultLog2FcBias: 1.05,
    defaultHrBias: 1.38,
    validatedMirnas: [
      { mature: 'hsa-miR-122-5p', precursor: 'hsa-mir-122', databases: ['miRTarBase', 'TargetScan', 'miRDB'], seedType: '8mer-1a', baseR: -0.46 },
      { mature: 'hsa-miR-29a-3p', precursor: 'hsa-mir-29a', databases: ['miRTarBase', 'TargetScan'], seedType: '7mer-m8', baseR: -0.39 },
      { mature: 'hsa-miR-1-3p', precursor: 'hsa-mir-1-1', databases: ['miRTarBase', 'miRDB'], seedType: '8mer-1a', baseR: -0.42 },
      { mature: 'hsa-miR-206', precursor: 'hsa-mir-206', databases: ['TargetScan', 'miRDB'], seedType: '7mer-m8', baseR: -0.36 },
      { mature: 'hsa-let-7a-5p', precursor: 'hsa-let-7a-1', databases: ['miRTarBase', 'TargetScan'], seedType: '7mer-1a', baseR: -0.33 },
      { mature: 'hsa-miR-145-5p', precursor: 'hsa-mir-145', databases: ['miRTarBase'], seedType: '7mer-m8', baseR: -0.31 },
      { mature: 'hsa-miR-133a-3p', precursor: 'hsa-mir-133a-1', databases: ['TargetScan'], seedType: '7mer-1a', baseR: -0.28 },
      { mature: 'hsa-miR-21-5p', precursor: 'hsa-mir-21', databases: ['miRDB'], seedType: '6mer', baseR: 0.27 },
    ],
  },
  TP53: {
    symbol: 'TP53',
    ensemblId: 'ENSG00000141510',
    hgncId: 'HGNC:11998',
    fullName: 'Tumor Protein P53',
    chromosome: '17p13.1',
    summary:
      'Canonical tumor suppressor transcription factor coordinating cell cycle arrest, DNA damage repair, senescence, and apoptosis.',
    coexpressedPartners: ['CDKN1A', 'MDM2', 'BAX', 'BBC3', 'GADD45A', 'ATM', 'CHEK2', 'SFN', 'DDB2', 'SESN1', 'TIGAR', 'RRM2B'],
    pathways: ['p53 Signaling Pathway', 'DNA Damage Response', 'G1/S Cell Cycle Checkpoint', 'Intrinsic Apoptosis'],
    defaultLog2FcBias: 0.42,
    defaultHrBias: 1.12,
    validatedMirnas: [
      { mature: 'hsa-miR-125b-5p', precursor: 'hsa-mir-125b-1', databases: ['miRTarBase', 'TargetScan', 'miRDB'], seedType: '8mer-1a', baseR: -0.44 },
      { mature: 'hsa-miR-504-5p', precursor: 'hsa-mir-504', databases: ['miRTarBase', 'TargetScan'], seedType: '8mer-1a', baseR: -0.38 },
      { mature: 'hsa-miR-34a-5p', precursor: 'hsa-mir-34a', databases: ['miRTarBase'], seedType: 'Indirect feedback', baseR: 0.48 },
      { mature: 'hsa-miR-380-5p', precursor: 'hsa-mir-380', databases: ['miRTarBase', 'miRDB'], seedType: '7mer-m8', baseR: -0.32 },
      { mature: 'hsa-miR-30d-5p', precursor: 'hsa-mir-30d', databases: ['TargetScan', 'miRDB'], seedType: '7mer-m8', baseR: -0.34 },
    ],
  },
  FUT8: {
    symbol: 'FUT8',
    ensemblId: 'ENSG00000033170',
    hgncId: 'HGNC:4019',
    fullName: 'Fucosyltransferase 8',
    chromosome: '14q23.3',
    summary:
      'Sole enzyme responsible for alpha-1,6 core fucosylation of N-glycans, regulating TGF-beta receptor signaling, PD-1 stabilization, and metastatic invasion.',
    coexpressedPartners: ['MGAT5', 'B4GALT1', 'ST6GAL1', 'TGFBR1', 'TGFBR2', 'CD274', 'ITGB1', 'EGFR', 'MET', 'SLC35C1', 'GMDS', 'TSTA3'],
    pathways: ['N-Glycan Biosynthesis', 'TGF-beta Receptor Signaling', 'Epithelial-Mesenchymal Transition', 'Extracellular Matrix Organization'],
    defaultLog2FcBias: 0.92,
    defaultHrBias: 1.44,
    validatedMirnas: [
      { mature: 'hsa-miR-198', precursor: 'hsa-mir-198', databases: ['miRTarBase', 'TargetScan'], seedType: '8mer-1a', baseR: -0.43 },
      { mature: 'hsa-miR-26a-5p', precursor: 'hsa-mir-26a-1', databases: ['miRTarBase', 'TargetScan', 'miRDB'], seedType: '8mer-1a', baseR: -0.41 },
      { mature: 'hsa-miR-34a-5p', precursor: 'hsa-mir-34a', databases: ['miRTarBase', 'miRDB'], seedType: '7mer-m8', baseR: -0.37 },
      { mature: 'hsa-miR-122-5p', precursor: 'hsa-mir-122', databases: ['TargetScan', 'miRDB'], seedType: '7mer-1a', baseR: -0.34 },
      { mature: 'hsa-miR-455-3p', precursor: 'hsa-mir-455', databases: ['miRTarBase'], seedType: '7mer-m8', baseR: -0.32 },
    ],
  },
  EGFR: {
    symbol: 'EGFR',
    ensemblId: 'ENSG00000146648',
    hgncId: 'HGNC:3236',
    fullName: 'Epidermal Growth Factor Receptor',
    chromosome: '7p11.2',
    summary:
      'Receptor tyrosine kinase driving MAPK, PI3K-AKT, and STAT3 proliferation cascades; frequently amplified or mutated in glioblastoma, NSCLC, and head & neck carcinomas.',
    coexpressedPartners: ['ERBB2', 'ERBB3', 'GRB2', 'SOS1', 'SHC1', 'PIK3CA', 'AKT1', 'STAT3', 'TGFA', 'AREG', 'MET', 'KRAS'],
    pathways: ['ERBB Signaling Pathway', 'PI3K-AKT-mTOR Signaling', 'MAPK Cascade', 'Focal Adhesion'],
    defaultLog2FcBias: 0.78,
    defaultHrBias: 1.32,
    validatedMirnas: [
      { mature: 'hsa-miR-7-5p', precursor: 'hsa-mir-7-1', databases: ['miRTarBase', 'TargetScan', 'miRDB'], seedType: '8mer-1a', baseR: -0.49 },
      { mature: 'hsa-miR-133b', precursor: 'hsa-mir-133b', databases: ['miRTarBase', 'TargetScan'], seedType: '7mer-m8', baseR: -0.38 },
      { mature: 'hsa-miR-146a-5p', precursor: 'hsa-mir-146a', databases: ['miRTarBase', 'miRDB'], seedType: '7mer-m8', baseR: -0.35 },
      { mature: 'hsa-miR-34a-5p', precursor: 'hsa-mir-34a', databases: ['miRTarBase', 'TargetScan'], seedType: '7mer-1a', baseR: -0.33 },
    ],
  },
  MYC: {
    symbol: 'MYC',
    ensemblId: 'ENSG00000136997',
    hgncId: 'HGNC:7553',
    fullName: 'MYC Proto-Oncogene, BHLH Transcription Factor',
    chromosome: '8q24.21',
    summary:
      'Master transcriptional amplifier of ribosome biogenesis, nucleotide metabolism, glutaminolysis, and G1-S cell cycle progression.',
    coexpressedPartners: ['MAX', 'NPM1', 'CDK4', 'ODC1', 'LDHA', 'SLC1A5', 'HSPD1', 'NCL', 'FBL', 'E2F1', 'CCND1', 'BIRC5'],
    pathways: ['MYC Targets V1', 'MYC Targets V2', 'Ribosome Biogenesis', 'E2F Targets'],
    defaultLog2FcBias: 1.14,
    defaultHrBias: 1.41,
    validatedMirnas: [
      { mature: 'hsa-let-7a-5p', precursor: 'hsa-let-7a-1', databases: ['miRTarBase', 'TargetScan', 'miRDB'], seedType: '8mer-1a', baseR: -0.47 },
      { mature: 'hsa-miR-34a-5p', precursor: 'hsa-mir-34a', databases: ['miRTarBase', 'TargetScan'], seedType: '7mer-m8', baseR: -0.41 },
      { mature: 'hsa-miR-145-5p', precursor: 'hsa-mir-145', databases: ['miRTarBase', 'TargetScan', 'miRDB'], seedType: '8mer-1a', baseR: -0.44 },
      { mature: 'hsa-miR-24-3p', precursor: 'hsa-mir-24-1', databases: ['miRTarBase'], seedType: '7mer-1a', baseR: -0.34 },
    ],
  },
  ERBB2: {
    symbol: 'ERBB2',
    ensemblId: 'ENSG00000141736',
    hgncId: 'HGNC:3430',
    fullName: 'Erb-B2 Receptor Tyrosine Kinase 2 (HER2)',
    chromosome: '17q12',
    summary: 'Orphan receptor tyrosine kinase forming potent heterodimers with EGFR/ERBB3; amplified in breast, gastric, and esophageal adenocarcinomas.',
    coexpressedPartners: ['GRB7', 'STARD3', 'PGAP3', 'EGFR', 'ERBB3', 'PIK3CA', 'AKT1', 'SRC', 'SHC1', 'CCND1'],
    pathways: ['ERBB2 Signaling', 'PI3K-AKT Signaling', 'Estrogen Response Late', 'Focal Adhesion'],
    defaultLog2FcBias: 0.96,
    defaultHrBias: 1.29,
    validatedMirnas: [
      { mature: 'hsa-miR-125a-5p', precursor: 'hsa-mir-125a', databases: ['miRTarBase', 'TargetScan', 'miRDB'], seedType: '8mer-1a', baseR: -0.45 },
      { mature: 'hsa-miR-125b-5p', precursor: 'hsa-mir-125b-1', databases: ['miRTarBase', 'TargetScan'], seedType: '8mer-1a', baseR: -0.42 },
      { mature: 'hsa-miR-331-3p', precursor: 'hsa-mir-331', databases: ['miRTarBase', 'miRDB'], seedType: '7mer-m8', baseR: -0.36 },
    ],
  },
  CD274: {
    symbol: 'CD274',
    ensemblId: 'ENSG00000120217',
    hgncId: 'HGNC:17635',
    fullName: 'CD274 Molecule (PD-L1)',
    chromosome: '9p24.1',
    summary: 'Immune checkpoint ligand engaging PDCD1 on activated T cells to mediate tumor immune evasion.',
    coexpressedPartners: ['PDCD1LG2', 'JAK2', 'STAT1', 'IRF1', 'IDO1', 'CXCL9', 'CXCL10', 'IFNG', 'CTLA4', 'LAG3'],
    pathways: ['PD-L1 Expression & PD-1 Checkpoint', 'Interferon Gamma Response', 'Allograft Rejection', 'Cytokine-Cytokine Interaction'],
    defaultLog2FcBias: 0.84,
    defaultHrBias: 1.18,
    validatedMirnas: [
      { mature: 'hsa-miR-34a-5p', precursor: 'hsa-mir-34a', databases: ['miRTarBase', 'TargetScan', 'miRDB'], seedType: '8mer-1a', baseR: -0.43 },
      { mature: 'hsa-miR-200c-3p', precursor: 'hsa-mir-200c', databases: ['miRTarBase', 'TargetScan'], seedType: '8mer-1a', baseR: -0.39 },
      { mature: 'hsa-miR-142-5p', precursor: 'hsa-mir-142', databases: ['miRTarBase', 'miRDB'], seedType: '7mer-m8', baseR: -0.34 },
    ],
  },
  BRCA1: {
    symbol: 'BRCA1',
    ensemblId: 'ENSG00000012048',
    hgncId: 'HGNC:1100',
    fullName: 'BRCA1 DNA Repair Associated',
    chromosome: '17q21.31',
    summary: 'Homologous recombination repair scaffold preserving genomic stability during S/G2 phase.',
    coexpressedPartners: ['BARD1', 'RAD51', 'PALB2', 'BRCA2', 'CHEK1', 'ATR', 'FANCD2', 'TOP2A', 'FOXM1', 'RBBP8'],
    pathways: ['Homologous Recombination', 'G2M Checkpoint', 'DNA Repair', 'Fanconi Anemia Pathway'],
    defaultLog2FcBias: 1.08,
    defaultHrBias: 1.24,
    validatedMirnas: [
      { mature: 'hsa-miR-146a-5p', precursor: 'hsa-mir-146a', databases: ['miRTarBase', 'TargetScan'], seedType: '8mer-1a', baseR: -0.39 },
      { mature: 'hsa-miR-182-5p', precursor: 'hsa-mir-182', databases: ['miRTarBase', 'TargetScan', 'miRDB'], seedType: '8mer-1a', baseR: -0.45 },
      { mature: 'hsa-miR-155-5p', precursor: 'hsa-mir-155', databases: ['miRTarBase'], seedType: '7mer-m8', baseR: -0.32 },
    ],
  },
  FOXM1: {
    symbol: 'FOXM1',
    ensemblId: 'ENSG00000111206',
    hgncId: 'HGNC:3818',
    fullName: 'Forkhead Box M1',
    chromosome: '12p13.33',
    summary: 'Proliferation-associated transcription factor governing G2/M transition, mitotic spindle integrity, and chromosomal instability.',
    coexpressedPartners: ['AURKA', 'AURKB', 'PLK1', 'CCNB1', 'CDK1', 'BIRC5', 'TOP2A', 'MKI67', 'CDC20', 'KIF2C'],
    pathways: ['G2M Checkpoint', 'Mitotic Spindle', 'E2F Targets', 'Cell Cycle'],
    defaultLog2FcBias: 1.85,
    defaultHrBias: 1.52,
    validatedMirnas: [
      { mature: 'hsa-miR-134-5p', precursor: 'hsa-mir-134', databases: ['miRTarBase', 'TargetScan'], seedType: '8mer-1a', baseR: -0.44 },
      { mature: 'hsa-miR-370-3p', precursor: 'hsa-mir-370', databases: ['miRTarBase', 'miRDB'], seedType: '7mer-m8', baseR: -0.38 },
      { mature: 'hsa-miR-149-5p', precursor: 'hsa-mir-149', databases: ['TargetScan', 'miRDB'], seedType: '7mer-m8', baseR: -0.35 },
    ],
  },
};

export interface MirnaDictionaryEntry {
  mature: string;
  precursor: string;
  targetGenes: string[];
  summary: string;
}

export const MIRBASE_INDEX: MirnaDictionaryEntry[] = [
  { mature: 'hsa-miR-122-5p', precursor: 'hsa-mir-122', targetGenes: ['HSPD1', 'FUT8', 'PKM', 'CCNG1', 'ADAM10'], summary: 'Liver-enriched tumor-suppressive miRNA targeting mitochondrial HSPD1 and glycolytic/glycosylation effectors.' },
  { mature: 'hsa-let-7a-5p', precursor: 'hsa-let-7a-1', targetGenes: ['MYC', 'HSPD1', 'HMGA2', 'KRAS', 'CCND1'], summary: 'Conserved tumor-suppressor miRNA repressing MYC, RAS, and chaperonin transcripts.' },
  { mature: 'hsa-miR-29a-3p', precursor: 'hsa-mir-29a', targetGenes: ['HSPD1', 'DNMT3A', 'DNMT3B', 'COL1A1', 'MCL1'], summary: 'Regulator of extracellular matrix remodeling, DNA methylation, and mitochondrial stress.' },
  { mature: 'hsa-miR-34a-5p', precursor: 'hsa-mir-34a', targetGenes: ['CD274', 'MYC', 'FUT8', 'EGFR', 'BCL2', 'NOTCH1'], summary: 'p53-induced miRNA suppressing immune checkpoint CD274, MYC, and receptor tyrosine kinases.' },
  { mature: 'hsa-miR-125b-5p', precursor: 'hsa-mir-125b-1', targetGenes: ['TP53', 'ERBB2', 'ERBB3', 'BAK1'], summary: 'Dual-context miRNA targeting ERBB2/3 and TP53 3\'-UTR.' },
  { mature: 'hsa-miR-7-5p', precursor: 'hsa-mir-7-1', targetGenes: ['EGFR', 'IGF1R', 'PAK1', 'IRS2'], summary: 'Direct 3\'-UTR suppressor of EGFR and downstream AKT/ERK signaling.' },
  { mature: 'hsa-miR-26a-5p', precursor: 'hsa-mir-26a-1', targetGenes: ['FUT8', 'EZH2', 'CCND2', 'CCNE2'], summary: 'Tumor-suppressive miRNA repressing FUT8 core fucosylation and PRC2 subunit EZH2.' },
  { mature: 'hsa-miR-1-3p', precursor: 'hsa-mir-1-1', targetGenes: ['HSPD1', 'MET', 'FOXP1', 'HDAC4'], summary: 'Suppressed across solid carcinomas; directly targets HSPD1 and MET.' },
  { mature: 'hsa-miR-206', precursor: 'hsa-mir-206', targetGenes: ['HSPD1', 'MET', 'ESR1', 'NOTCH3'], summary: 'miR-1/206 family member repressing HSPD1 and receptor signaling.' },
  { mature: 'hsa-miR-21-5p', precursor: 'hsa-mir-21', targetGenes: ['PTEN', 'PDCD4', 'TPM1', 'TIMP3'], summary: 'Canonical oncogenic miRNA overexpressed in solid tumors, targeting PTEN and PDCD4.' },
  { mature: 'hsa-miR-145-5p', precursor: 'hsa-mir-145', targetGenes: ['MYC', 'HSPD1', 'POU5F1', 'MUC1'], summary: 'Vascular & epithelial tumor suppressor targeting MYC and HSPD1.' },
  { mature: 'hsa-miR-182-5p', precursor: 'hsa-mir-182', targetGenes: ['BRCA1', 'FOXO1', 'FOXO3'], summary: 'DNA repair modulator repressing BRCA1 in breast and ovarian cancers.' },
  { mature: 'hsa-miR-200c-3p', precursor: 'hsa-mir-200c', targetGenes: ['CD274', 'ZEB1', 'ZEB2', 'BMI1'], summary: 'Epithelial identity guardian suppressing ZEB1/2 and PD-L1 (CD274).' },
];

export const ENSEMBL_TO_SYMBOL: Record<string, string> = Object.values(HGNC_GENE_INDEX).reduce(
  (acc, entry) => {
    acc[entry.ensemblId.toUpperCase()] = entry.symbol;
    return acc;
  },
  {
    ENSG00000133703: 'KRAS',
    ENSG00000112715: 'VEGFA',
    ENSG00000171862: 'PTEN',
    ENSG00000121879: 'PIK3CA',
    ENSG00000135446: 'CDK4',
    ENSG00000148773: 'MKI67',
    ENSG00000089685: 'BIRC5',
    ENSG00000087586: 'AURKA',
    ENSG00000113580: 'NR3C1',
    ENSG00000109846: 'CRYAB',
    ENSG00000112062: 'MAPK14',
    ENSG00000109971: 'HSPA8',
    ENSG00000113013: 'HSPA9',
    ENSG00000126602: 'TRAP1',
  } as Record<string, string>
);

export const AUTOCOMPLETE_SUGGESTIONS = [
  ...Object.values(HGNC_GENE_INDEX).map((g) => ({
    id: g.symbol,
    label: `${g.symbol} (${g.ensemblId})`,
    sublabel: `${g.hgncId} · ${g.fullName}`,
    kind: 'Gene (HGNC)' as const,
  })),
  ...MIRBASE_INDEX.map((m) => ({
    id: m.mature,
    label: `${m.mature} (${m.precursor})`,
    sublabel: `miRBase · Targets: ${m.targetGenes.slice(0, 3).join(', ')}`,
    kind: 'miRNA (miRBase)' as const,
  })),
  {
    id: 'HSPD1, HSPE1, HSPA9, TRAP1',
    label: 'HSPD1, HSPE1, HSPA9, TRAP1',
    sublabel: 'Multi-gene signature · Mitochondrial Chaperone Axis',
    kind: 'Signature' as const,
  },
  {
    id: 'HSPD1 miRNA survival in breast and lung cancer',
    label: 'HSPD1 miRNA survival in breast and lung cancer',
    sublabel: 'Free-text biomedical query example',
    kind: 'Free-text Query' as const,
  },
];
