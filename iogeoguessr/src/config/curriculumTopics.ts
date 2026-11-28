/**
 * Konfiguration af spillets 4 kernestofområder til International Økonomi (2.g/3.g A-niveau).
 * Alle grafer vises som separate grafer med tydelige tærskellinjer og nøjagtige 2025-tal.
 */

export type CurriculumTopicId =
  | 'competitiveness'
  | 'imbalances'
  | 'labor_market'
  | 'inflation';

export type EconomicMetricKey =
  | 'pdty'
  | 'ulcdr'
  | 'cpidr'
  | 'gdp'
  | 'unr'
  | 'cpi'
  | 'core'
  | 'debt'
  | 'deficit'
  | 'cb';

export interface ChartReferenceLine {
  y: number;
  label: string;
  color: string;
}

export interface ChartReferenceBand {
  y1: number;
  y2: number;
  label: string;
  fill: string;
}

export interface TopicChartSpec {
  key: EconomicMetricKey;
  titleDa: string;
  shortTitleDa: string;
  subtitleDa: string;
  unitSuffix: string;
  color: string;
  decimals: number;
  signed?: boolean;
  referenceLines: ChartReferenceLine[];
  referenceBand?: ChartReferenceBand;
  missingDataLabelDa?: string;
}

export interface CurriculumTopicConfig {
  id: CurriculumTopicId;
  shortCode: string;
  nameDa: string;
  shortNameDa: string;
  periodLabel: string;
  yearMin: number;
  yearMax: number;
  taglineDa: string;
  descriptionDa: string;
  step1TitleDa: string;
  step1DescDa: string;
  mode: 'single' | 'multi';
  charts: TopicChartSpec[];
  defaultCompareKey: EconomicMetricKey;
}

const CHART_SPECS: Record<EconomicMetricKey, TopicChartSpec> = {
  pdty: {
    key: 'pdty',
    titleDa: 'Arbejdsproduktivitet',
    shortTitleDa: 'Produktivitet',
    subtitleDa: 'Indeks (2021 = 1,00)',
    unitSuffix: '',
    color: '#38BDF8',
    decimals: 2,
    referenceLines: [{ y: 1, label: 'Basisår 1,00', color: '#475569' }],
  },
  ulcdr: {
    key: 'ulcdr',
    titleDa: 'Relative lønomkostninger',
    shortTitleDa: 'Lønomkostninger',
    subtitleDa: 'Indeks i fælles valuta (2021 = 100)',
    unitSuffix: '',
    color: '#F59E0B',
    decimals: 1,
    referenceLines: [{ y: 100, label: 'Basisår 100', color: '#64748B' }],
  },
  cpidr: {
    key: 'cpidr',
    titleDa: 'Priskonkurrenceevne',
    shortTitleDa: 'Priskonkurrence',
    subtitleDa: 'Relativt prisindeks (2021 = 100 · højere = dyrere)',
    unitSuffix: '',
    color: '#34D399',
    decimals: 1,
    referenceLines: [{ y: 100, label: 'Basisår 100', color: '#64748B' }],
  },
  gdp: {
    key: 'gdp',
    titleDa: 'Real BNP-vækst',
    shortTitleDa: 'BNP-vækst',
    subtitleDa: 'Årlig realvækst (%)',
    unitSuffix: ' %',
    color: '#38BDF8',
    decimals: 2,
    signed: true,
    referenceLines: [
      { y: 2, label: '2 % (højkonjunktur)', color: '#34D399' },
      { y: 1, label: '1 % (lavkonjunktur)', color: '#F59E0B' },
      { y: 0, label: '0 %', color: '#475569' },
    ],
  },
  unr: {
    key: 'unr',
    titleDa: 'Arbejdsløshed',
    shortTitleDa: 'Arbejdsløshed',
    subtitleDa: '% af arbejdsstyrken',
    unitSuffix: ' %',
    color: '#A78BFA',
    decimals: 2,
    referenceLines: [
      { y: 8, label: '8 % (høj ledighed)', color: '#F43F5E' },
      { y: 4, label: '4 % (fuld besk.)', color: '#34D399' },
    ],
  },
  cpi: {
    key: 'cpi',
    titleDa: 'Samlet inflation',
    shortTitleDa: 'Samlet inflation',
    subtitleDa: 'Årlig forbrugerprisstigning (%)',
    unitSuffix: ' %',
    color: '#FB923C',
    decimals: 2,
    referenceBand: {
      y1: 1,
      y2: 2,
      label: 'Stabile priser (1–2 %)',
      fill: '#10B981',
    },
    referenceLines: [
      { y: 4, label: '4 % (høj inflation)', color: '#F43F5E' },
      { y: 2, label: "2 % · ECB's mål", color: '#10B981' },
      { y: 1, label: '1 %', color: '#059669' },
    ],
  },
  core: {
    key: 'core',
    titleDa: 'Kerneinflation',
    shortTitleDa: 'Kerneinflation',
    subtitleDa: 'Ekskl. energi og fødevarer (%)',
    unitSuffix: ' %',
    color: '#F472B6',
    decimals: 2,
    referenceBand: {
      y1: 1,
      y2: 2,
      label: 'Stabile priser (1–2 %)',
      fill: '#10B981',
    },
    referenceLines: [
      { y: 2, label: "2 % · ECB's mål", color: '#10B981' },
      { y: 1, label: '1 %', color: '#059669' },
    ],
  },
  debt: {
    key: 'debt',
    titleDa: 'Offentlig bruttogæld',
    shortTitleDa: 'Offentlig gæld',
    subtitleDa: '% af BNP (EU-grænse 60 % · meget høj > 100 %)',
    unitSuffix: ' %',
    color: '#F43F5E',
    decimals: 1,
    referenceLines: [
      { y: 100, label: '100 % (meget høj)', color: '#F43F5E' },
      { y: 60, label: '60 % (EU-krav)', color: '#F59E0B' },
    ],
    missingDataLabelDa: 'Ingen OECD-data for offentlig gæld (2025)',
  },
  deficit: {
    key: 'deficit',
    titleDa: 'Offentlig budgetsaldo',
    shortTitleDa: 'Offentlig saldo',
    subtitleDa: '% af BNP (EU-krav: underskud højst −3 %)',
    unitSuffix: ' %',
    color: '#E879F9',
    decimals: 2,
    signed: true,
    referenceLines: [
      { y: 0, label: '0 % (balance)', color: '#475569' },
      { y: -3, label: '−3 % (EU-krav)', color: '#F43F5E' },
    ],
    missingDataLabelDa: 'Ingen gyldige OECD-data for offentlig saldo (2025)',
  },
  cb: {
    key: 'cb',
    titleDa: 'Betalingsbalance',
    shortTitleDa: 'Betalingsbalance',
    subtitleDa: 'Løbende poster i % af BNP (Six-Pack: −4 % / +6 %)',
    unitSuffix: ' %',
    color: '#2DD4BF',
    decimals: 2,
    signed: true,
    referenceLines: [
      { y: 6, label: '+6 % (stort overskud)', color: '#10B981' },
      { y: 0, label: '0 % (balance)', color: '#475569' },
      { y: -4, label: '−4 % (stort underskud)', color: '#F43F5E' },
    ],
  },
};

export const CURRICULUM_TOPICS: CurriculumTopicConfig[] = [
  {
    id: 'competitiveness',
    shortCode: 'PRK',
    nameDa: 'Priskonkurrenceevne',
    shortNameDa: 'Priskonkurrenceevne',
    periodLabel: '2015–2025',
    yearMin: 2005,
    yearMax: 2025,
    taglineDa: 'Produktivitet, lønomkostninger og priskonkurrence',
    descriptionDa:
      'Afkod sammenhængen i landets OECD-kurver for produktivitet, lønomkostninger og priskonkurrence for at låse Street View op.',
    step1TitleDa: 'Afkod sammenhængen',
    step1DescDa:
      'Læs de tre kurver og vælg den rigtige økonomiske sammenhæng (+1.500 pt) for at låse Street View op.',
    mode: 'single',
    charts: [CHART_SPECS.pdty, CHART_SPECS.ulcdr, CHART_SPECS.cpidr],
    defaultCompareKey: 'cpidr',
  },
  {
    id: 'imbalances',
    shortCode: 'UBAL',
    nameDa: 'Makroøkonomiske ubalancer',
    shortNameDa: 'Makro-ubalancer',
    periodLabel: '2016–2025',
    yearMin: 2016,
    yearMax: 2025,
    taglineDa: 'Vækst, ledighed, inflation, gæld, offentlig saldo og betalingsbalance (2025)',
    descriptionDa:
      'Find ALLE makroøkonomiske ubalancer i landets 2025-nøgletal ud fra syv separate grafer for 2016–2025, inden Street View låses op.',
    step1TitleDa: 'Find alle ubalancer (2025)',
    step1DescDa:
      'Aflæs de syv separate grafer og markér alle ubalancer for 2025 (+1.500 pt) for at åbne Street View.',
    mode: 'multi',
    charts: [
      CHART_SPECS.gdp,
      CHART_SPECS.unr,
      CHART_SPECS.cpi,
      CHART_SPECS.core,
      CHART_SPECS.debt,
      CHART_SPECS.deficit,
      CHART_SPECS.cb,
    ],
    defaultCompareKey: 'gdp',
  },
  {
    id: 'labor_market',
    shortCode: 'ARBM',
    nameDa: 'Arbejdsmarked & strukturpolitik',
    shortNameDa: 'Arbejdsmarked',
    periodLabel: '2016–2025',
    yearMin: 2016,
    yearMax: 2025,
    taglineDa: 'Ledighed, konjunktur, inflation og priskonkurrence (2025)',
    descriptionDa:
      'Diagnosticér arbejdsmarkedets pres, konjunkturstilling, inflation og priskonkurrenceevne i 2025 ud fra fem separate grafer.',
    step1TitleDa: 'Diagnosticér arbejdsmarkedet',
    step1DescDa:
      'Markér alle forhold, der gælder i 2025 for ledighed, vækst, inflation og konkurrenceevne (+1.500 pt).',
    mode: 'multi',
    charts: [
      CHART_SPECS.unr,
      CHART_SPECS.gdp,
      CHART_SPECS.cpi,
      CHART_SPECS.core,
      CHART_SPECS.cpidr,
    ],
    defaultCompareKey: 'unr',
  },
  {
    id: 'inflation',
    shortCode: 'INFL',
    nameDa: 'Inflation & prisstabilitet',
    shortNameDa: 'Inflation & ECB-mål',
    periodLabel: '2016–2025',
    yearMin: 2016,
    yearMax: 2025,
    taglineDa: "Samlet inflation, kerneinflation (ECB's 2 %-mål) og lønpres",
    descriptionDa:
      "Vurdér prisstabilitet (1–2 %), afvigelser fra ECB's 2 %-mål, indenlandsk prispres og lønomkostninger ud fra tre separate grafer.",
    step1TitleDa: "Tjek mod ECB's 2 %-mål",
    step1DescDa:
      'Markér alle udsagn om prisstabilitet, kerneinflation og lønpres, der passer på 2025 (+1.500 pt).',
    mode: 'multi',
    charts: [CHART_SPECS.cpi, CHART_SPECS.core, CHART_SPECS.ulcdr],
    defaultCompareKey: 'cpi',
  },
];

export function isCurriculumTopicId(value: unknown): value is CurriculumTopicId {
  return (
    value === 'competitiveness' ||
    value === 'imbalances' ||
    value === 'labor_market' ||
    value === 'inflation'
  );
}

export function getCurriculumTopic(topicId: CurriculumTopicId): CurriculumTopicConfig {
  return (
    CURRICULUM_TOPICS.find((t) => t.id === topicId) ?? CURRICULUM_TOPICS[0]
  );
}

export function getMetricSpec(key: EconomicMetricKey): TopicChartSpec {
  return CHART_SPECS[key];
}

export function roundToDecimals(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}
