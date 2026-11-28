/**
 * IØ-analyseopgaver til oplåsning af Street View i hver runde for alle 4 kernestofområder.
 * Alle profiler og tærskeltjek udledes 100 % ud fra landets faktiske OECD-data og afrundes
 * til præcis de viste decimaltal for 2025.
 */

import { CurriculumTopicId } from '../config/curriculumTopics';
import {
  CountryEconomicSummary,
  formatDaNumber,
  formatSignedDaNumber,
  getDisplayedMetric2025,
} from './oecdData';

export const ANALYSIS_MAX_POINTS = 1500;
export const HINT_COST_POINTS = 250;

export type EconomicPatternId =
  | 'IMPROVED_BOTH'
  | 'PDTY_BOOM_LOW_ULC'
  | 'CATCHUP_OVERHEAT'
  | 'COST_PRESSURE'
  | 'ULC_UP_CPI_FLAT'
  | 'ULC_DOWN_CPI_STABLE'
  | 'CPI_UP_MODEST_ULC'
  | 'STABLE_BALANCED';

export interface EconomicChallengeOption {
  id: string;
  title: string;
  description: string;
}

export interface EconomicChallenge {
  topicId: CurriculumTopicId;
  mode: 'single' | 'multi';
  prompt: string;
  subtitleDa: string;
  options: EconomicChallengeOption[];
  correctOptionIds: string[];
  hintDa: string;
  explanationDa: string;
}

export interface MultiSelectEvaluation {
  isCorrect: boolean;
  missingCount: number;
  extraCount: number;
  correctSelectedCount: number;
  totalCorrectCount: number;
  feedbackDa: string;
}

const PATTERN_CATALOG: Record<EconomicPatternId, EconomicChallengeOption> = {
  IMPROVED_BOTH: {
    id: 'IMPROVED_BOTH',
    title: 'Tydeligt forbedret priskonkurrenceevne',
    description:
      'Både lønomkostninger og priskonkurrenceindeks falder markant siden 2015 – typisk hjulpet af en svækket valuta eller lavere prisstigninger end udlandet.',
  },
  PDTY_BOOM_LOW_ULC: {
    id: 'PDTY_BOOM_LOW_ULC',
    title: 'Produktivitetshop presser lønomkostninger ned',
    description:
      'Produktiviteten stiger eksplosivt siden 2015 og sænker de relative lønomkostninger markant, selv uden fald i priskonkurrenceindekset.',
  },
  CATCHUP_OVERHEAT: {
    id: 'CATCHUP_OVERHEAT',
    title: 'Høj produktivitet – men endnu hurtigere omkostningsstigning',
    description:
      'Produktiviteten vokser pænt, men både lønomkostninger og priskonkurrenceindeks stiger endnu kraftigere, så priskonkurrenceevnen svækkes.',
  },
  COST_PRESSURE: {
    id: 'COST_PRESSURE',
    title: 'Svag produktivitet og stigende omkostningspres',
    description:
      'Produktiviteten står næsten stille eller falder, mens lønomkostninger og priskonkurrenceindeks stiger – det forværrer priskonkurrenceevnen.',
  },
  ULC_UP_CPI_FLAT: {
    id: 'ULC_UP_CPI_FLAT',
    title: 'Stigende lønomkostninger trods stabilt/faldende prisindeks',
    description:
      'De relative lønomkostninger stiger tydeligt siden 2015, mens priskonkurrenceindekset ligger stabilt eller falder.',
  },
  ULC_DOWN_CPI_STABLE: {
    id: 'ULC_DOWN_CPI_STABLE',
    title: 'Faldende lønomkostninger og stabil priskonkurrence',
    description:
      'Løntilbageholdenhed eller produktivitetsfremgang sænker de relative lønomkostninger, mens priskonkurrenceindekset er stabilt eller svagt faldende.',
  },
  CPI_UP_MODEST_ULC: {
    id: 'CPI_UP_MODEST_ULC',
    title: 'Stigende prisniveau svækker priskonkurrenceevnen',
    description:
      'Priskonkurrenceindekset stiger tydeligt fra 2015 til 2025 og gør landet relativt dyrere, selvom lønomkostningerne kun stiger moderat.',
  },
  STABLE_BALANCED: {
    id: 'STABLE_BALANCED',
    title: 'Relativt stabil konkurrenceevne uden store skred',
    description:
      'Lønomkostninger og priskonkurrenceindeks bevæger sig kun beskedent fra 2015 til 2025 uden store op- eller nedture.',
  },
};

const DISTRACTORS_BY_PATTERN: Record<EconomicPatternId, EconomicPatternId[]> = {
  IMPROVED_BOTH: ['CATCHUP_OVERHEAT', 'COST_PRESSURE', 'STABLE_BALANCED'],
  PDTY_BOOM_LOW_ULC: ['COST_PRESSURE', 'CATCHUP_OVERHEAT', 'IMPROVED_BOTH'],
  CATCHUP_OVERHEAT: ['IMPROVED_BOTH', 'ULC_DOWN_CPI_STABLE', 'STABLE_BALANCED'],
  COST_PRESSURE: ['IMPROVED_BOTH', 'PDTY_BOOM_LOW_ULC', 'ULC_DOWN_CPI_STABLE'],
  ULC_UP_CPI_FLAT: ['IMPROVED_BOTH', 'ULC_DOWN_CPI_STABLE', 'CATCHUP_OVERHEAT'],
  ULC_DOWN_CPI_STABLE: ['CATCHUP_OVERHEAT', 'COST_PRESSURE', 'CPI_UP_MODEST_ULC'],
  CPI_UP_MODEST_ULC: ['IMPROVED_BOTH', 'ULC_DOWN_CPI_STABLE', 'PDTY_BOOM_LOW_ULC'],
  STABLE_BALANCED: ['IMPROVED_BOTH', 'CATCHUP_OVERHEAT', 'COST_PRESSURE'],
};

export function classifyCountryPattern(
  summary: CountryEconomicSummary
): EconomicPatternId {
  const pdtyPct = summary.pdty.percentChange ?? 0;
  const ulcDiff = summary.ulcdr.change ?? 0;
  const cpiDiff = summary.cpidr.change ?? 0;

  if (cpiDiff <= -4 && ulcDiff <= -3) return 'IMPROVED_BOTH';
  if (pdtyPct >= 10 && ulcDiff <= -3) return 'PDTY_BOOM_LOW_ULC';
  if (pdtyPct >= 7 && ulcDiff >= 7 && cpiDiff >= 5) return 'CATCHUP_OVERHEAT';
  if ((ulcDiff >= 4 && cpiDiff >= 5) || (ulcDiff >= 8 && cpiDiff >= 3)) {
    return 'COST_PRESSURE';
  }
  if (ulcDiff >= 5 && cpiDiff < 3) return 'ULC_UP_CPI_FLAT';
  if (ulcDiff <= -3 && cpiDiff > -4) return 'ULC_DOWN_CPI_STABLE';
  if (cpiDiff >= 5 && ulcDiff < 4) return 'CPI_UP_MODEST_ULC';
  return 'STABLE_BALANCED';
}

export function getAnalysisPointsForAttempt(attemptNumber: number): number {
  if (attemptNumber <= 1) return 1500;
  if (attemptNumber === 2) return 750;
  if (attemptNumber === 3) return 250;
  return 0;
}

interface RuleDefinition {
  id: string;
  title: string;
  description: string;
  check: (vals: Displayed2025Values) => boolean;
}

interface Displayed2025Values {
  gdp: number | null;
  unr: number | null;
  cpi: number | null;
  core: number | null;
  debt: number | null;
  deficit: number | null;
  cb: number | null;
  cpidr: number | null;
  ulcdr: number | null;
}

const IMBALANCES_RULES: RuleDefinition[] = [
  {
    id: 'DEBT_60_100',
    title: 'Offentlig gæld over EU-kravet (60–100 % af BNP)',
    description: 'Gælden ligger over 60 %, men højst 100 % af BNP i 2025.',
    check: (v) => v.debt !== null && v.debt > 60 && v.debt <= 100,
  },
  {
    id: 'DEBT_OVER_100',
    title: 'Meget høj offentlig gæld (> 100 % af BNP)',
    description: 'Den offentlige bruttogæld overstiger 100 % af BNP i 2025.',
    check: (v) => v.debt !== null && v.debt > 100,
  },
  {
    id: 'PUBLIC_DEFICIT',
    title: 'Stort offentligt underskud (< −3 % af BNP)',
    description: 'Den offentlige budgetsaldo viser et underskud større end EU-grænsen på 3 % af BNP i 2025.',
    check: (v) => v.deficit !== null && v.deficit < -3,
  },
  {
    id: 'HIGH_INFLATION',
    title: 'Høj samlet inflation (> 4 %)',
    description: 'Samlet forbrugerprisstigning ligger over 4 % i 2025.',
    check: (v) => v.cpi !== null && v.cpi > 4,
  },
  {
    id: 'LOW_INFLATION',
    title: 'Meget lav inflation / deflationsrisiko (< 1 %)',
    description: 'Samlet forbrugerprisstigning ligger under 1 % i 2025.',
    check: (v) => v.cpi !== null && v.cpi < 1,
  },
  {
    id: 'CORE_ABOVE_CPI',
    title: 'Indenlandsk prispres (kerneinflation > samlet inflation)',
    description: 'Kerneinflationen ligger højere end den samlede inflation i 2025.',
    check: (v) => v.core !== null && v.cpi !== null && v.core > v.cpi,
  },
  {
    id: 'FULL_EMPLOYMENT',
    title: 'Fuld beskæftigelse / risiko for flaskehalse (ledighed < 4 %)',
    description: 'Arbejdsløsheden ligger under 4 % af arbejdsstyrken i 2025.',
    check: (v) => v.unr !== null && v.unr < 4,
  },
  {
    id: 'HIGH_UNEMPLOYMENT',
    title: 'Høj / strukturel ledighed (ledighed > 8 %)',
    description: 'Arbejdsløsheden overstiger 8 % af arbejdsstyrken i 2025.',
    check: (v) => v.unr !== null && v.unr > 8,
  },
  {
    id: 'BOOM',
    title: 'Højkonjunktur / mulig overophedning (BNP-vækst > 2 %)',
    description: 'Real BNP-vækst ligger over 2 % i 2025.',
    check: (v) => v.gdp !== null && v.gdp > 2,
  },
  {
    id: 'RECESSION',
    title: 'Lavkonjunktur (BNP-vækst < 1 %)',
    description: 'Real BNP-vækst ligger under 1 % i 2025.',
    check: (v) => v.gdp !== null && v.gdp < 1,
  },
  {
    id: 'CA_SURPLUS',
    title: 'Stort betalingsbalanceoverskud (> 6 % af BNP)',
    description: 'Overskuddet på betalingsbalancen overstiger 6 % af BNP i 2025.',
    check: (v) => v.cb !== null && v.cb > 6,
  },
  {
    id: 'CA_DEFICIT',
    title: 'Stort betalingsbalanceunderskud (< −4 % af BNP)',
    description: 'Underskuddet på betalingsbalancen overstiger Six-Pack-grænsen på −4 % af BNP i 2025.',
    check: (v) => v.cb !== null && v.cb < -4,
  },
];

const LABOR_MARKET_RULES: RuleDefinition[] = [
  {
    id: 'FULL_EMPLOYMENT',
    title: 'Fuld beskæftigelse / flaskehalse (arbejdsløshed < 4 %)',
    description: 'Meget stramt arbejdsmarked med ledighed under 4 % i 2025.',
    check: (v) => v.unr !== null && v.unr < 4,
  },
  {
    id: 'HIGH_UNEMPLOYMENT',
    title: 'Høj / strukturel ledighed (arbejdsløshed > 8 %)',
    description: 'Arbejdsløsheden ligger over 8 % i 2025.',
    check: (v) => v.unr !== null && v.unr > 8,
  },
  {
    id: 'BOOM',
    title: 'Højkonjunktur / pres på arbejdsmarkedet (BNP-vækst > 2 %)',
    description: 'Real BNP-vækst over 2 % øger efterspørgslen efter arbejdskraft.',
    check: (v) => v.gdp !== null && v.gdp > 2,
  },
  {
    id: 'RECESSION',
    title: 'Lavkonjunktur / svag efterspørgsel (BNP-vækst < 1 %)',
    description: 'Real BNP-vækst under 1 % dæmper jobskabelsen i 2025.',
    check: (v) => v.gdp !== null && v.gdp < 1,
  },
  {
    id: 'CPI_OVER_ECB',
    title: "Samlet inflation over ECB's mål (> 2 %)",
    description: 'Samlet inflation overstiger 2 % i 2025.',
    check: (v) => v.cpi !== null && v.cpi > 2,
  },
  {
    id: 'CORE_ABOVE_CPI',
    title: 'Indenlandsk prispres (kerneinflation > samlet inflation)',
    description: 'Underliggende prisstigninger er højere end den samlede inflation i 2025.',
    check: (v) => v.core !== null && v.cpi !== null && v.core > v.cpi,
  },
  {
    id: 'WEAK_COMP',
    title: 'Svækket priskonkurrenceevne siden 2021 (indeks > 100)',
    description: 'Priskonkurrenceindekset ligger over basisåret 100 i 2025.',
    check: (v) => v.cpidr !== null && v.cpidr > 100,
  },
];

const INFLATION_RULES: RuleDefinition[] = [
  {
    id: 'CPI_STABLE',
    title: 'Stabile priser (samlet inflation mellem 1 % og 2 %)',
    description: 'Samlet inflation ligger i det stabile 1–2 %-interval i 2025.',
    check: (v) => v.cpi !== null && v.cpi >= 1 && v.cpi <= 2,
  },
  {
    id: 'CPI_OVER_ECB',
    title: "Over ECB's mål (samlet inflation > 2 %)",
    description: "Samlet inflation overstiger ECB's 2 %-mål i 2025.",
    check: (v) => v.cpi !== null && v.cpi > 2,
  },
  {
    id: 'CPI_UNDER_1',
    title: 'Lav inflation (samlet inflation < 1 %)',
    description: 'Samlet inflation ligger under 1 % i 2025.',
    check: (v) => v.cpi !== null && v.cpi < 1,
  },
  {
    id: 'CORE_ABOVE_CPI',
    title: 'Indenlandsk prispres (kerneinflation > samlet inflation)',
    description: 'Kerneinflationen ligger højere end den samlede inflation i 2025.',
    check: (v) => v.core !== null && v.cpi !== null && v.core > v.cpi,
  },
  {
    id: 'ULC_OVER_100',
    title: 'Stigende relative lønomkostninger siden 2021 (indeks > 100)',
    description: 'Lønomkostningsindekset ligger over 100 i 2025 (løn-pris-pres).',
    check: (v) => v.ulcdr !== null && v.ulcdr > 100,
  },
];

function extractDisplayed2025(summary: CountryEconomicSummary): Displayed2025Values {
  return {
    gdp: getDisplayedMetric2025(summary, 'gdp'),
    unr: getDisplayedMetric2025(summary, 'unr'),
    cpi: getDisplayedMetric2025(summary, 'cpi'),
    core: getDisplayedMetric2025(summary, 'core'),
    debt: getDisplayedMetric2025(summary, 'debt'),
    deficit: getDisplayedMetric2025(summary, 'deficit'),
    cb: getDisplayedMetric2025(summary, 'cb'),
    cpidr: getDisplayedMetric2025(summary, 'cpidr'),
    ulcdr: getDisplayedMetric2025(summary, 'ulcdr'),
  };
}

export function getDetectedImbalancesForTopic(
  topicId: CurriculumTopicId,
  summary: CountryEconomicSummary
): Array<{ id: string; title: string }> {
  const vals = extractDisplayed2025(summary);
  const rules =
    topicId === 'imbalances'
      ? IMBALANCES_RULES
      : topicId === 'labor_market'
        ? LABOR_MARKET_RULES
        : topicId === 'inflation'
          ? INFLATION_RULES
          : [];
  return rules
    .filter((r) => r.check(vals))
    .map((r) => ({ id: r.id, title: r.title }));
}

export function evaluateMultiSelectAttempt(
  selectedIds: string[],
  correctIds: string[]
): MultiSelectEvaluation {
  const selectedSet = new Set(selectedIds);
  const correctSet = new Set(correctIds);

  let correctSelectedCount = 0;
  let extraCount = 0;
  for (const id of selectedSet) {
    if (correctSet.has(id)) {
      correctSelectedCount += 1;
    } else {
      extraCount += 1;
    }
  }
  const missingCount = correctIds.length - correctSelectedCount;
  const isCorrect = missingCount === 0 && extraCount === 0;

  if (isCorrect) {
    return {
      isCorrect: true,
      missingCount: 0,
      extraCount: 0,
      correctSelectedCount,
      totalCorrectCount: correctIds.length,
      feedbackDa: 'Alle 2025-forhold er aflæst korrekt – Street View er nu låst op!',
    };
  }

  const feedbackParts: string[] = [];
  if (missingCount > 0) {
    feedbackParts.push(
      missingCount === 1
        ? 'Du mangler 1 rigtig markering'
        : `Du mangler ${missingCount} rigtige markeringer`
    );
  }
  if (extraCount > 0) {
    feedbackParts.push(
      extraCount === 1
        ? 'du har sat 1 markering, som ikke passer på 2025-tallene'
        : `du har sat ${extraCount} markeringer, som ikke passer på 2025-tallene`
    );
  }

  const joined =
    feedbackParts.length === 2
      ? `${feedbackParts[0]}, og ${feedbackParts[1]}.`
      : `${feedbackParts[0]}.`;

  return {
    isCorrect: false,
    missingCount,
    extraCount,
    correctSelectedCount,
    totalCorrectCount: correctIds.length,
    feedbackDa: `${joined} Tjek de præcise 2025-tal på grafkortene og prøv igen.`,
  };
}

export function buildEconomicChallenge(
  summary: CountryEconomicSummary | null,
  roundIndex: number,
  topicId: CurriculumTopicId = 'competitiveness'
): EconomicChallenge | null {
  if (!summary) return null;

  if (topicId === 'competitiveness') {
    const correctId = classifyCountryPattern(summary);
    const distractorIds = DISTRACTORS_BY_PATTERN[correctId];
    const rawOptions = [
      PATTERN_CATALOG[correctId],
      ...distractorIds.map((id) => PATTERN_CATALOG[id]),
    ];

    const shift =
      (summary.countryCode.charCodeAt(0) +
        summary.countryCode.charCodeAt(1) +
        roundIndex) %
      rawOptions.length;
    const options = rawOptions.map(
      (_, idx) => rawOptions[(idx + shift) % rawOptions.length]
    );

    const refYear = summary.cpidr.referenceYear ?? 2015;
    const latYear = summary.cpidr.latestYear ?? 2025;
    const pdtyPct = formatSignedDaNumber(summary.pdty.percentChange, 1);
    const ulcDiff = formatSignedDaNumber(summary.ulcdr.change, 1);
    const cpiDiff = formatSignedDaNumber(summary.cpidr.change, 1);

    return {
      topicId: 'competitiveness',
      mode: 'single',
      prompt: `Aflæs de tre grafer (${refYear}–${latYear}). Hvilken økonomisk sammenhæng passer på dette land?`,
      subtitleDa: 'Vælg det rigtige udsagn for at låse Street View op.',
      options,
      correctOptionIds: [correctId],
      hintDa:
        'Sammenlign kurvernes niveau i 2015 med 2025. Stigende lønomkostnings- og priskonkurrenceindeks betyder dyrere varer (svækket priskonkurrenceevne), mens faldende indeks betyder forbedret priskonkurrenceevne.',
      explanationDa: `Fra ${refYear} til ${latYear} ændrede produktiviteten sig med ${pdtyPct} %, lønomkostningerne med ${ulcDiff} indekspoint og priskonkurrenceindekset med ${cpiDiff} indekspoint.`,
    };
  }

  const vals = extractDisplayed2025(summary);
  const rules =
    topicId === 'imbalances'
      ? IMBALANCES_RULES
      : topicId === 'labor_market'
        ? LABOR_MARKET_RULES
        : INFLATION_RULES;

  const matched = rules.filter((r) => r.check(vals));
  const options: EconomicChallengeOption[] = rules.map((r) => ({
    id: r.id,
    title: r.title,
    description: r.description,
  }));

  let correctOptionIds = matched.map((r) => r.id);
  // Sikkerhedsnet hvis et land har 0 udløste tærskler
  if (correctOptionIds.length === 0) {
    options.push({
      id: 'NONE',
      title: 'Ingen af ovenstående forhold gælder i 2025',
      description: 'Alle nøgletal ligger inden for normalområderne i 2025.',
    });
    correctOptionIds = ['NONE'];
  }

  if (topicId === 'imbalances') {
    return {
      topicId,
      mode: 'multi',
      prompt: 'Find ALLE makroøkonomiske ubalancer i 2025',
      subtitleDa:
        'Aflæs de præcise 2025-tal på de syv grafer og sæt kryds ved alle forhold, der gælder.',
      options,
      correctOptionIds,
      hintDa:
        'Brug de stiplede tærskellinjer på hver graf samt de nøjagtige 2025-tal i øverste højre hjørne. Husk offentlig gæld (60–100 % vs. > 100 %), offentligt underskud (< −3 %), inflation (< 1 % eller > 4 %) og betalingsbalance (< −4 % eller > +6 %).',
      explanationDa: `2025-nøgletal: BNP-vækst ${formatSignedDaNumber(vals.gdp, 2)} %, arbejdsløshed ${formatDaNumber(vals.unr, 2)} %, samlet inflation ${formatDaNumber(vals.cpi, 2)} %, kerneinflation ${formatDaNumber(vals.core, 2)} %, gæld ${vals.debt !== null ? `${formatDaNumber(vals.debt, 1)} %` : 'mangler data'}, offentlig saldo ${vals.deficit !== null ? `${formatSignedDaNumber(vals.deficit, 2)} %` : 'mangler data'}, betalingsbalance ${formatSignedDaNumber(vals.cb, 2)} %.`,
    };
  }

  if (topicId === 'labor_market') {
    return {
      topicId,
      mode: 'multi',
      prompt: 'Find ALLE forhold for arbejdsmarked & konjunktur i 2025',
      subtitleDa:
        'Aflæs 2025-tallene på de fem grafer og sæt kryds ved alle udsagn, der passer på landet.',
      options,
      correctOptionIds,
      hintDa:
        'Tjek arbejdsløshed (under 4 % eller over 8 %), BNP-vækst (over 2 % eller under 1 %), inflation over 2 %, om kerneinflationen overstiger den samlede inflation, samt om priskonkurrenceindekset ligger over 100.',
      explanationDa: `2025-nøgletal: Arbejdsløshed ${formatDaNumber(vals.unr, 2)} %, BNP-vækst ${formatSignedDaNumber(vals.gdp, 2)} %, samlet inflation ${formatDaNumber(vals.cpi, 2)} %, kerneinflation ${formatDaNumber(vals.core, 2)} %, priskonkurrenceindeks ${formatDaNumber(vals.cpidr, 1)}.`,
    };
  }

  // inflation
  return {
    topicId: 'inflation',
    mode: 'multi',
    prompt: 'Find ALLE forhold for inflation & prisstabilitet i 2025',
    subtitleDa:
      "Sammenlign 2025-tallene med ECB's 2 %-mål, det stabile 1–2 %-interval og lønomkostningerne.",
    options,
    correctOptionIds,
    hintDa:
      "Det grønne bånd viser stabile priser (1–2 %) med ECB's mål ved 2 %. Tjek om samlet inflation er under 1 %, mellem 1 % og 2 % eller over 2 %, om kerneinflationen overstiger samlet inflation, og om lønomkostningerne ligger over indeks 100.",
    explanationDa: `2025-nøgletal: Samlet inflation ${formatDaNumber(vals.cpi, 2)} %, kerneinflation ${formatDaNumber(vals.core, 2)} %, relative lønomkostninger ${formatDaNumber(vals.ulcdr, 1)}.`,
  };
}
