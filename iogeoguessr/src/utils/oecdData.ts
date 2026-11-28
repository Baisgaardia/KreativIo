/**
 * Indlæsning, validering og nøgletalsberegning ud fra de uploadede OECD JSON-filer.
 * Alle tal stammer udelukkende fra de faktiske JSON-filer; manglende år springes sikkert over.
 */

import {
  CurriculumTopicId,
  EconomicMetricKey,
  getMetricSpec,
  roundToDecimals,
} from '../config/curriculumTopics';
import { COUNTRY_DATA_FILES } from '../data/oecdTranslations';

export interface RawOecdFile {
  years: number[];
  dataMap: Record<string, Record<string, number | null | undefined>>;
}

export interface ChartDataPoint {
  year: number;
  pdty: number | null;
  ulcdr: number | null;
  cpidr: number | null;
  gdp: number | null;
  unr: number | null;
  cpi: number | null;
  core: number | null;
  debt: number | null;
  deficit: number | null;
  cb: number | null;
}

export interface MetricSnapshot {
  latestYear: number | null;
  latestValue: number | null;
  referenceYear: number | null;
  referenceValue: number | null;
  change: number | null;
  percentChange: number | null;
}

export interface RecentMetricRow {
  code: string;
  labelDa: string;
  unit: string;
  values: Array<{ year: number; value: number | null }>;
}

export interface Metrics2025 {
  pdty: number | null;
  ulcdr: number | null;
  cpidr: number | null;
  gdp: number | null;
  unr: number | null;
  cpi: number | null;
  core: number | null;
  debt: number | null;
  deficit: number | null;
  cb: number | null;
}

export interface CountryEconomicSummary {
  countryCode: string;
  series: ChartDataPoint[];
  pdty: MetricSnapshot;
  ulcdr: MetricSnapshot;
  cpidr: MetricSnapshot;
  metrics2025: Metrics2025;
  latestInflation: { year: number; value: number } | null;
  latestCoreInflation: { year: number; value: number } | null;
  latestCurrentAccount: { year: number; value: number } | null;
  latestGdpGrowth: { year: number; value: number } | null;
  latestUnemployment: { year: number; value: number } | null;
  latestPublicDebt: { year: number; value: number } | null;
  hintGroups: {
    pricesAndGrowth: RecentMetricRow[];
    laborAndDebt: RecentMetricRow[];
    externalBalance: RecentMetricRow[];
  };
  missingYearsCount: number;
}

const dataCache = new Map<string, RawOecdFile>();
const summaryCache = new Map<string, CountryEconomicSummary>();

function toFiniteNumber(val: unknown): number | null {
  if (typeof val === 'number' && Number.isFinite(val)) {
    return val;
  }
  return null;
}

export async function fetchCountryOecdData(countryCode: string): Promise<RawOecdFile> {
  const cached = dataCache.get(countryCode);
  if (cached) return cached;

  const fileUrl = COUNTRY_DATA_FILES[countryCode];
  if (!fileUrl) {
    throw new Error(`Ingen OECD-datafil registreret for landekoden "${countryCode}".`);
  }

  const response = await fetch(fileUrl);
  if (!response.ok) {
    throw new Error(`Kunne ikke hente OECD-data for ${countryCode} (HTTP ${response.status}).`);
  }

  const json = (await response.json()) as RawOecdFile;
  if (!json || !Array.isArray(json.years) || typeof json.dataMap !== 'object') {
    throw new Error(`Ugyldigt dataformat i OECD-filen for ${countryCode}.`);
  }

  dataCache.set(countryCode, json);
  return json;
}

export async function fetchCountrySummary(
  countryCode: string
): Promise<CountryEconomicSummary> {
  const cached = summaryCache.get(countryCode);
  if (cached) return cached;
  const raw = await fetchCountryOecdData(countryCode);
  const analyzed = analyzeCountryData(countryCode, raw);
  summaryCache.set(countryCode, analyzed);
  return analyzed;
}

function getLatestEntry(
  indicatorMap: Record<string, number | null | undefined> | undefined,
  years: number[],
  maxYear = 2025
): { year: number; value: number } | null {
  if (!indicatorMap) return null;
  const sorted = [...years].filter((y) => y <= maxYear).sort((a, b) => b - a);
  for (const year of sorted) {
    const val = toFiniteNumber(indicatorMap[String(year)]);
    if (val !== null) {
      return { year, value: val };
    }
  }
  return null;
}

function getExactYearValue(
  indicatorMap: Record<string, number | null | undefined> | undefined,
  year: number
): number | null {
  if (!indicatorMap) return null;
  return toFiniteNumber(indicatorMap[String(year)]);
}

function buildRecentRow(
  dataMap: RawOecdFile['dataMap'],
  code: string,
  labelDa: string,
  unit: string,
  targetYears = [2023, 2024, 2025]
): RecentMetricRow {
  const indicatorMap = dataMap?.[code] ?? {};
  return {
    code,
    labelDa,
    unit,
    values: targetYears.map((year) => ({
      year,
      value: toFiniteNumber(indicatorMap[String(year)]),
    })),
  };
}

function buildSnapshot(
  indicatorMap: Record<string, number | null | undefined> | undefined,
  years: number[],
  preferredRefYear = 2015,
  preferredLatestYear = 2025
): MetricSnapshot {
  if (!indicatorMap) {
    return {
      latestYear: null,
      latestValue: null,
      referenceYear: null,
      referenceValue: null,
      change: null,
      percentChange: null,
    };
  }

  const latest = getLatestEntry(indicatorMap, years, preferredLatestYear);

  let reference: { year: number; value: number } | null = null;
  const candidateRefVal = toFiniteNumber(indicatorMap[String(preferredRefYear)]);
  if (candidateRefVal !== null) {
    reference = { year: preferredRefYear, value: candidateRefVal };
  } else {
    const available = years
      .filter((y) => toFiniteNumber(indicatorMap[String(y)]) !== null && (!latest || y < latest.year))
      .sort((a, b) => Math.abs(a - preferredRefYear) - Math.abs(b - preferredRefYear));
    if (available.length > 0) {
      const y = available[0];
      const v = toFiniteNumber(indicatorMap[String(y)]);
      if (v !== null) reference = { year: y, value: v };
    }
  }

  const change = latest && reference ? latest.value - reference.value : null;
  const percentChange =
    latest && reference && reference.value !== 0
      ? ((latest.value - reference.value) / reference.value) * 100
      : null;

  return {
    latestYear: latest?.year ?? null,
    latestValue: latest?.value ?? null,
    referenceYear: reference?.year ?? null,
    referenceValue: reference?.value ?? null,
    change,
    percentChange,
  };
}

export function analyzeCountryData(
  countryCode: string,
  raw: RawOecdFile
): CountryEconomicSummary {
  const pdtyMap = raw.dataMap?.PDTY ?? {};
  const ulcdrMap = raw.dataMap?.ULCDR ?? {};
  const cpidrMap = raw.dataMap?.CPIDR ?? {};
  const gdpMap = raw.dataMap?.GDPV_ANNPCT ?? {};
  const unrMap = raw.dataMap?.UNR ?? {};
  const cpiMap = raw.dataMap?.CPI_YTYPCT ?? {};
  const coreMap = raw.dataMap?.PCORE_YTYPCT ?? {};
  const debtMap = raw.dataMap?.GGFLMQ ?? {};
  const deficitMap = raw.dataMap?.NLGXQ ?? {};
  const cbMap = raw.dataMap?.CBGDPR ?? {};

  // Filtrerer åbenlyse enhedsfejl i rådata fra (f.eks. Mexico hvor NLGXQ er angivet i mia. pesos frem for % af BNP)
  const toValidPercentOfGdp = (value: unknown): number | null => {
    const num = toFiniteNumber(value);
    if (num === null || Math.abs(num) > 50) return null;
    return num;
  };

  let missingYearsCount = 0;
  const series: ChartDataPoint[] = [];

  for (const year of raw.years) {
    const key = String(year);
    const pdty = toFiniteNumber(pdtyMap[key]);
    const ulcdr = toFiniteNumber(ulcdrMap[key]);
    const cpidr = toFiniteNumber(cpidrMap[key]);
    const gdp = toFiniteNumber(gdpMap[key]);
    const unr = toFiniteNumber(unrMap[key]);
    const cpi = toFiniteNumber(cpiMap[key]);
    const core = toFiniteNumber(coreMap[key]);
    const debt = toFiniteNumber(debtMap[key]);
    const deficit = toValidPercentOfGdp(deficitMap[key]);
    const cb = toFiniteNumber(cbMap[key]);

    if (
      pdty === null &&
      ulcdr === null &&
      cpidr === null &&
      gdp === null &&
      unr === null &&
      cpi === null &&
      core === null &&
      debt === null &&
      deficit === null &&
      cb === null
    ) {
      missingYearsCount += 1;
      continue;
    }

    series.push({ year, pdty, ulcdr, cpidr, gdp, unr, cpi, core, debt, deficit, cb });
  }

  const metrics2025: Metrics2025 = {
    pdty: getExactYearValue(pdtyMap, 2025),
    ulcdr: getExactYearValue(ulcdrMap, 2025),
    cpidr: getExactYearValue(cpidrMap, 2025),
    gdp: getExactYearValue(gdpMap, 2025),
    unr: getExactYearValue(unrMap, 2025),
    cpi: getExactYearValue(cpiMap, 2025),
    core: getExactYearValue(coreMap, 2025),
    debt: getExactYearValue(debtMap, 2025),
    deficit: toValidPercentOfGdp(deficitMap['2025']),
    cb: getExactYearValue(cbMap, 2025),
  };

  return {
    countryCode,
    series,
    pdty: buildSnapshot(pdtyMap, raw.years, 2015, 2025),
    ulcdr: buildSnapshot(ulcdrMap, raw.years, 2015, 2025),
    cpidr: buildSnapshot(cpidrMap, raw.years, 2015, 2025),
    metrics2025,
    latestInflation: getLatestEntry(cpiMap, raw.years, 2025),
    latestCoreInflation: getLatestEntry(coreMap, raw.years, 2025),
    latestCurrentAccount: getLatestEntry(cbMap, raw.years, 2025),
    latestGdpGrowth: getLatestEntry(gdpMap, raw.years, 2025),
    latestUnemployment: getLatestEntry(unrMap, raw.years, 2025),
    latestPublicDebt: getLatestEntry(debtMap, raw.years, 2025),
    hintGroups: {
      pricesAndGrowth: [
        buildRecentRow(raw.dataMap, 'GDPV_ANNPCT', 'BNP-vækst', '%'),
        buildRecentRow(raw.dataMap, 'CPI_YTYPCT', 'Samlet inflation', '%'),
        buildRecentRow(raw.dataMap, 'PCORE_YTYPCT', 'Kerneinflation', '%'),
      ],
      laborAndDebt: [
        buildRecentRow(raw.dataMap, 'UNR', 'Arbejdsløshed', '%'),
        buildRecentRow(raw.dataMap, 'GGFLMQ', 'Offentlig gæld', '% af BNP'),
      ],
      externalBalance: [
        buildRecentRow(raw.dataMap, 'CBGDPR', 'Betalingsbalance', '% af BNP'),
        buildRecentRow(raw.dataMap, 'XGSV_ANNPCT', 'Eksportvækst', '%'),
        buildRecentRow(raw.dataMap, 'MGSV_ANNPCT', 'Importvækst', '%'),
      ],
    },
    missingYearsCount,
  };
}

/**
 * Returnerer 2025-værdien afrundet til præcis den decimalpræcision, som vises på grafkortet,
 * så tærskeltjek og synlige tal altid stemmer 100 % overens.
 */
export function getDisplayedMetric2025(
  summary: CountryEconomicSummary,
  key: EconomicMetricKey
): number | null {
  const raw = summary.metrics2025[key];
  if (raw === null || !Number.isFinite(raw)) return null;
  const spec = getMetricSpec(key);
  return roundToDecimals(raw, spec.decimals);
}

export function formatDaNumber(value: number | null, decimals = 1): string {
  if (value === null || !Number.isFinite(value)) return '–';
  return value.toFixed(decimals).replace('.', ',');
}

export function formatSignedDaNumber(value: number | null, decimals = 1): string {
  if (value === null || !Number.isFinite(value)) return '–';
  const sign = value > 0 ? '+' : '';
  return `${sign}${value.toFixed(decimals).replace('.', ',')}`;
}

export function formatMetricValue(
  key: EconomicMetricKey,
  value: number | null
): string {
  if (value === null || !Number.isFinite(value)) return '–';
  const spec = getMetricSpec(key);
  const formatted = spec.signed
    ? formatSignedDaNumber(value, spec.decimals)
    : formatDaNumber(value, spec.decimals);
  return `${formatted}${spec.unitSuffix}`;
}

/**
 * Genererer en faktabaseret, kort dansk opsummering tilpasset det valgte kernestofområde.
 */
export function buildFactualEconomicSummary(
  countryNameDa: string,
  summary: CountryEconomicSummary,
  topicId: CurriculumTopicId = 'competitiveness'
): string {
  const m = summary.metrics2025;

  if (topicId === 'imbalances') {
    const parts: string[] = [];
    if (m.gdp !== null && m.unr !== null) {
      parts.push(
        `I 2025 har ${countryNameDa} en real BNP-vækst på ${formatSignedDaNumber(m.gdp, 2)} % og en arbejdsløshed på ${formatDaNumber(m.unr, 2)} %.`
      );
    }
    if (m.cpi !== null && m.core !== null) {
      parts.push(
        `Den samlede inflation ligger på ${formatDaNumber(m.cpi, 2)} %, mens kerneinflationen er ${formatDaNumber(m.core, 2)} %.`
      );
    }
    const debtText =
      m.debt !== null
        ? `offentlig bruttogæld på ${formatDaNumber(m.debt, 1)} % af BNP`
        : 'ingen registreret OECD-opgørelse for offentlig gæld i 2025';
    const deficitText =
      m.deficit !== null
        ? `offentlig budgetsaldo på ${formatSignedDaNumber(m.deficit, 2)} % af BNP`
        : null;
    const cbText =
      m.cb !== null
        ? `betalingsbalance på ${formatSignedDaNumber(m.cb, 2)} % af BNP`
        : null;
    const tailParts = [debtText, deficitText, cbText].filter(Boolean) as string[];
    const formattedTail =
      tailParts.length > 1
        ? `${tailParts.slice(0, -1).join(', ')} og ${tailParts[tailParts.length - 1]}`
        : tailParts[0];
    parts.push(`Samtidig viser 2025-tallene ${formattedTail}.`);
    return parts.join(' ');
  }

  if (topicId === 'labor_market') {
    const parts: string[] = [];
    if (m.unr !== null && m.gdp !== null) {
      parts.push(
        `På arbejdsmarkedet i ${countryNameDa} er ledigheden ${formatDaNumber(m.unr, 2)} % i 2025 ved en BNP-vækst på ${formatSignedDaNumber(m.gdp, 2)} %.`
      );
    }
    if (m.cpi !== null && m.core !== null) {
      parts.push(
        `Samlet inflation ligger på ${formatDaNumber(m.cpi, 2)} % og kerneinflationen på ${formatDaNumber(m.core, 2)} %.`
      );
    }
    if (m.cpidr !== null) {
      parts.push(
        `Priskonkurrenceindekset ligger i 2025 på ${formatDaNumber(m.cpidr, 1)} (2021 = 100), hvilket indikerer ${
          m.cpidr > 100
            ? 'et højere relativt prisniveau end i 2021'
            : 'et lavere eller stabilt relativt prisniveau siden 2021'
        }.`
      );
    }
    return parts.join(' ');
  }

  if (topicId === 'inflation') {
    const parts: string[] = [];
    if (m.cpi !== null && m.core !== null) {
      const ecbEval =
        m.cpi > 2
          ? "over ECB's 2 %-mål"
          : m.cpi >= 1
            ? 'inden for intervallet for stabile priser (1–2 %)'
            : 'under 1 %-grænsen for stabile priser';
      parts.push(
        `I 2025 ligger den samlede inflation i ${countryNameDa} på ${formatDaNumber(m.cpi, 2)} % (${ecbEval}), mens kerneinflationen er ${formatDaNumber(m.core, 2)} %.`
      );
    }
    if (m.ulcdr !== null) {
      parts.push(
        `De relative lønomkostninger ligger på indeks ${formatDaNumber(m.ulcdr, 1)} (2021 = 100), hvilket ${
          m.ulcdr > 100
            ? 'viser højere lønomkostningspres relativt til 2021'
            : 'viser afdæmpet lønomkostningspres relativt til 2021'
        }.`
      );
    }
    return parts.join(' ');
  }

  // Standard: Priskonkurrenceevne
  const parts: string[] = [];

  if (summary.pdty.referenceValue !== null && summary.pdty.latestValue !== null) {
    const pct = summary.pdty.percentChange ?? 0;
    const direction =
      pct > 4 ? 'steget markant' : pct > 1 ? 'steget moderat' : pct < -2 ? 'faldet' : 'ligget næsten fladt';
    parts.push(
      `Fra ${summary.pdty.referenceYear} til ${summary.pdty.latestYear} er produktiviteten i ${countryNameDa} ${direction} fra ${formatDaNumber(summary.pdty.referenceValue, 2)} til ${formatDaNumber(summary.pdty.latestValue, 2)} (${formatSignedDaNumber(pct, 1)} %).`
    );
  }

  if (
    summary.ulcdr.referenceValue !== null &&
    summary.ulcdr.latestValue !== null &&
    summary.cpidr.referenceValue !== null &&
    summary.cpidr.latestValue !== null
  ) {
    const ulcDiff = summary.ulcdr.change ?? 0;
    const cpiDiff = summary.cpidr.change ?? 0;
    const compEval =
      cpiDiff >= 5
        ? 'hvilket peger på en mærkbar svækkelse af priskonkurrenceevnen'
        : cpiDiff <= -5
          ? 'hvilket peger på en tydelig forbedring af priskonkurrenceevnen'
          : 'hvilket afspejler en relativt stabil priskonkurrenceevne';

    parts.push(
      `I samme periode ændrede lønomkostningsindekset sig fra ${formatDaNumber(summary.ulcdr.referenceValue, 1)} til ${formatDaNumber(summary.ulcdr.latestValue, 1)} (${formatSignedDaNumber(ulcDiff, 1)} indekspoint), mens priskonkurrenceindekset gik fra ${formatDaNumber(summary.cpidr.referenceValue, 1)} til ${formatDaNumber(summary.cpidr.latestValue, 1)}, ${compEval}.`
    );
  }

  if (summary.latestCurrentAccount !== null || summary.latestInflation !== null) {
    const extras: string[] = [];
    if (summary.latestInflation !== null) {
      extras.push(
        `samlet inflation på ${formatDaNumber(summary.latestInflation.value, 2)} % (${summary.latestInflation.year})`
      );
    }
    if (summary.latestCurrentAccount !== null) {
      extras.push(
        `betalingsbalance på ${formatSignedDaNumber(summary.latestCurrentAccount.value, 2)} % af BNP (${summary.latestCurrentAccount.year})`
      );
    }
    if (summary.latestPublicDebt !== null) {
      extras.push(
        `offentlig gæld på ${formatDaNumber(summary.latestPublicDebt.value, 1)} % af BNP`
      );
    }
    parts.push(`Som makroøkonomisk bagtæppe registreres ${extras.join(', ')}.`);
  }

  return parts.join(' ');
}

/**
 * Genererer et temarelevant refleksionsspørgsmål til makkerparret / klassen.
 */
export function buildTopicReflectionQuestion(
  topicId: CurriculumTopicId,
  countryNameDa: string,
  defaultReflectionQuestion: string,
  summary: CountryEconomicSummary | null
): string {
  if (topicId === 'competitiveness' || !summary) {
    return defaultReflectionQuestion;
  }

  const m = summary.metrics2025;
  if (topicId === 'imbalances') {
    if (m.debt !== null && m.debt > 100) {
      return `Hvordan begrænser den meget høje offentlige gæld (${formatDaNumber(m.debt, 1)} % af BNP) i ${countryNameDa} mulighederne for at føre ekspansiv finanspolitik, hvis væksten bremser op?`;
    }
    if (m.deficit !== null && m.deficit < -3) {
      return `${countryNameDa} har et offentligt underskud på ${formatSignedDaNumber(m.deficit, 2)} % af BNP i 2025 (større end EU's 3 %-grænse). Hvilke finanspolitiske dilemmaer skaber det i forhold til vækst og beskæftigelse?`;
    }
    if (m.cb !== null && m.cb < -4) {
      return `${countryNameDa} har et stort betalingsbalanceunderskud (${formatSignedDaNumber(m.cb, 2)} % af BNP, under Six-Pack-grænsen på −4 %). Hvordan kan landet styrke sin konkurrenceevne og eksport?`;
    }
    if (m.unr !== null && m.unr < 4 && m.cpi !== null && m.cpi > 2) {
      return `${countryNameDa} kombinerer lav arbejdsløshed (${formatDaNumber(m.unr, 2)} %) med inflation over 2 %. Hvilke målkonflikter opstår i den økonomiske politik?`;
    }
    if (m.cb !== null && m.cb > 6) {
      return `${countryNameDa} har et stort betalingsbalanceoverskud (${formatSignedDaNumber(m.cb, 2)} % af BNP). Hvorfor kan vedvarende store overskud også ses som en makroøkonomisk ubalance?`;
    }
    return `Hvilken af de påviste 2025-ubalancer i ${countryNameDa} vurderer I som mest alvorlig, og hvilke økonomisk-politiske instrumenter vil I bruge for at rette op på den?`;
  }

  if (topicId === 'labor_market') {
    if (m.unr !== null && m.unr < 4) {
      return `Med en arbejdsløshed på ${formatDaNumber(m.unr, 2)} % i ${countryNameDa}: Hvilke strukturpolitiske tiltag kan øge arbejdsudbuddet og modvirke flaskehalse og lønpres?`;
    }
    if (m.unr !== null && m.unr > 8) {
      return `Ledigheden i ${countryNameDa} er ${formatDaNumber(m.unr, 2)} % i 2025. Hvordan kan I skelne mellem konjunkturledighed og strukturel ledighed, og hvilken politik kræver de to typer?`;
    }
    return `Hvordan hænger udviklingen i arbejdsløshed, inflation og priskonkurrenceevne i ${countryNameDa} sammen via Phillips-kurven og arbejdsmarkedets struktur?`;
  }

  // inflation
  if (m.core !== null && m.cpi !== null && m.core > m.cpi) {
    return `I ${countryNameDa} er kerneinflationen (${formatDaNumber(m.core, 2)} %) højere end den samlede inflation (${formatDaNumber(m.cpi, 2)} %). Hvorfor er det særligt vigtigt for centralbankens rentesætning?`;
  }
  return `Vurdér inflationsbilledet i ${countryNameDa} (samlet inflation ${formatDaNumber(m.cpi, 2)} % mod ECB's 2 %-mål): Bør pengepolitikken strammes, fastholdes eller lempes – og hvordan spiller lønomkostningerne ind?`;
}
