import { useMemo, useState } from 'react';
import {
  BarChart3,
  ChevronLeft,
  HelpCircle,
  Lightbulb,
  Lock,
  Unlock,
} from 'lucide-react';
import {
  CurriculumTopicId,
  getCurriculumTopic,
} from '../config/curriculumTopics';
import { OECD_SOURCE_CITATION } from '../data/oecdTranslations';
import { HINT_COST_POINTS } from '../utils/bonusQuestion';
import {
  CountryEconomicSummary,
  formatDaNumber,
  getDisplayedMetric2025,
  RecentMetricRow,
} from '../utils/oecdData';
import { TopicMetricChart } from './TopicMetricChart';

export type HintGroupId = 'pricesAndGrowth' | 'laborAndDebt' | 'externalBalance';

interface EconomyPanelProps {
  topicId: CurriculumTopicId;
  summary: CountryEconomicSummary | null;
  comparisonSummary?: CountryEconomicSummary | null;
  comparisonLabel?: string;
  isLoading: boolean;
  error: string | null;
  isOpen: boolean;
  onClose: () => void;
  revealedCountryName?: string;
  unlockedHints?: HintGroupId[];
  onUnlockHint?: (hintId: HintGroupId) => void;
}

const HINT_METADATA: {
  id: HintGroupId;
  title: string;
  subtitle: string;
  topics: CurriculumTopicId[];
}[] = [
  {
    id: 'pricesAndGrowth',
    title: 'Konjunktur & priser',
    subtitle: 'BNP-vækst, samlet inflation og kerneinflation',
    topics: ['competitiveness'],
  },
  {
    id: 'laborAndDebt',
    title: 'Arbejdsmarked & gæld',
    subtitle: 'Arbejdsløshed og offentlig gæld i % af BNP',
    topics: ['competitiveness', 'inflation'],
  },
  {
    id: 'externalBalance',
    title: 'Udenrigsøkonomi',
    subtitle: 'Betalingsbalance (% af BNP), eksport- og importvækst',
    topics: ['competitiveness', 'labor_market', 'inflation'],
  },
];

function HintMetricTable({ rows }: { rows: RecentMetricRow[] }) {
  return (
    <div className="mt-2 overflow-hidden rounded-lg border border-slate-800/90 bg-[#090D16]/75">
      <table className="w-full border-collapse text-left text-[11px]">
        <thead>
          <tr className="border-b border-slate-800 text-slate-500">
            <th className="px-2.5 py-1.5 font-medium">Nøgletal</th>
            <th className="px-2 py-1.5 text-right font-mono font-medium">2023</th>
            <th className="px-2 py-1.5 text-right font-mono font-medium">2024</th>
            <th className="px-2.5 py-1.5 text-right font-mono font-medium">2025</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-800/70">
          {rows.map((row) => (
            <tr key={row.code}>
              <td className="px-2.5 py-1.5 text-slate-300">
                {row.labelDa}{' '}
                <span className="text-[10px] text-slate-500">({row.unit})</span>
              </td>
              {row.values.map((cell) => (
                <td
                  key={cell.year}
                  className="px-2 py-1.5 text-right font-mono font-semibold text-slate-100 tabular-nums last:px-2.5"
                >
                  {cell.value !== null ? formatDaNumber(cell.value, 2) : '–'}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function EconomyPanel({
  topicId,
  summary,
  comparisonSummary,
  comparisonLabel = 'Danmark',
  isLoading,
  error,
  isOpen,
  onClose,
  revealedCountryName,
  unlockedHints = [],
  onUnlockHint,
}: EconomyPanelProps) {
  const [showGuide, setShowGuide] = useState(false);
  const topic = useMemo(() => getCurriculumTopic(topicId), [topicId]);

  const filteredSeries = useMemo(() => {
    if (!summary) return [];
    return summary.series.filter(
      (pt) => pt.year >= topic.yearMin && pt.year <= topic.yearMax
    );
  }, [summary, topic.yearMin, topic.yearMax]);

  const filteredComparisonSeries = useMemo(() => {
    if (!comparisonSummary) return null;
    return comparisonSummary.series.filter(
      (pt) => pt.year >= topic.yearMin && pt.year <= topic.yearMax
    );
  }, [comparisonSummary, topic.yearMin, topic.yearMax]);

  const relevantHints = useMemo(
    () => HINT_METADATA.filter((h) => h.topics.includes(topicId)),
    [topicId]
  );

  if (!isOpen) return null;

  const hasComparison = Boolean(
    comparisonSummary &&
      summary &&
      comparisonSummary.countryCode !== summary.countryCode
  );

  return (
    <aside
      aria-label="Nøgletal og grafer fra OECD"
      className="fixed bottom-3 left-3 top-[64px] z-30 flex w-[calc(100vw-24px)] max-w-[448px] flex-col overflow-hidden rounded-2xl border border-slate-700/80 bg-[#0B1120]/95 shadow-2xl backdrop-blur-xl"
    >
      {/* Topbar i nøgletalspanelet */}
      <div className="flex items-center justify-between border-b border-slate-800/90 px-4 py-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/12 text-emerald-400">
            <BarChart3 className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold tracking-tight text-white">
              {revealedCountryName ?? 'Ukendt OECD-land'}
            </h2>
            <p className="text-[11px] text-slate-400">
              {topic.nameDa} · {topic.periodLabel}
              {hasComparison ? ` · vs. ${comparisonLabel}` : ''}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          title="Skjul nøgletal"
          className="flex h-8 items-center gap-1 rounded-lg border border-slate-700/80 bg-slate-800/70 px-2.5 text-xs font-medium text-slate-300 transition hover:border-slate-600 hover:bg-slate-800 hover:text-white"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          <span>Skjul</span>
        </button>
      </div>

      {/* Indhold med separate grafer og valgfrie makro-hints */}
      <div className="custom-scrollbar flex-1 space-y-3 overflow-y-auto p-3.5">
        {isLoading && (
          <div className="space-y-3">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-[175px] animate-pulse rounded-xl border border-slate-800 bg-slate-900/60"
              />
            ))}
          </div>
        )}

        {error && !isLoading && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-950/30 p-4 text-xs text-rose-200">
            <p className="font-semibold">Kunne ikke indlæse OECD-data</p>
            <p className="mt-1 text-rose-300/90">{error}</p>
          </div>
        )}

        {summary && !isLoading && !error && (
          <>
            {topic.charts.map((spec) => (
              <TopicMetricChart
                key={spec.key}
                spec={spec}
                series={filteredSeries}
                comparisonSeries={hasComparison ? filteredComparisonSeries : null}
                comparisonLabel={comparisonLabel}
                value2025={getDisplayedMetric2025(summary, spec.key)}
                height={142}
                compact
              />
            ))}

            {/* Ekstra IØ-hints (kun relevante ekstra grupper under Street View) */}
            {onUnlockHint && !revealedCountryName && relevantHints.length > 0 && (
              <section className="rounded-xl border border-amber-500/25 bg-[#121826] p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Lightbulb className="h-4 w-4 text-amber-400" />
                    <h3 className="text-xs font-bold tracking-tight text-amber-100">
                      Ekstra IØ-hints (makrodata)
                    </h3>
                  </div>
                  <span className="font-mono text-[10.5px] text-amber-300/90 tabular-nums">
                    -{HINT_COST_POINTS} pt pr. hint
                  </span>
                </div>

                <div className="mt-2.5 space-y-2">
                  {relevantHints.map((hint) => {
                    const isUnlocked = unlockedHints.includes(hint.id);
                    const rows = summary.hintGroups[hint.id];
                    return (
                      <div
                        key={hint.id}
                        className="rounded-lg border border-slate-800 bg-[#0B1120] p-2.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <p className="text-xs font-semibold text-slate-100">
                              {hint.title}
                            </p>
                            <p className="text-[10.5px] text-slate-400">
                              {hint.subtitle}
                            </p>
                          </div>

                          {isUnlocked ? (
                            <span className="flex items-center gap-1 font-mono text-[10.5px] font-semibold text-emerald-400">
                              <Unlock className="h-3 w-3" />
                              Åbnet
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onUnlockHint(hint.id)}
                              className="flex shrink-0 items-center gap-1 rounded-md border border-amber-500/40 bg-amber-500/12 px-2.5 py-1 font-mono text-[11px] font-semibold text-amber-200 transition hover:bg-amber-500/22 hover:text-white"
                            >
                              <Lock className="h-3 w-3" />
                              <span>-{HINT_COST_POINTS} pt</span>
                            </button>
                          )}
                        </div>

                        {isUnlocked && <HintMetricTable rows={rows} />}
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Kompakt kilde- og aflæsningsnote */}
            <div className="rounded-xl border border-slate-800/80 bg-slate-900/60">
              <button
                type="button"
                onClick={() => setShowGuide((g) => !g)}
                className="flex w-full items-center justify-between px-3.5 py-2.5 text-left text-xs font-medium text-slate-300 transition hover:text-white"
              >
                <span className="flex items-center gap-2">
                  <HelpCircle className="h-3.5 w-3.5 text-sky-400" />
                  Kilde & tærskelværdier
                </span>
                <span className="font-mono text-[11px] text-slate-500">
                  {showGuide ? 'Skjul' : 'Vis'}
                </span>
              </button>
              {showGuide && (
                <div className="space-y-1.5 border-t border-slate-800/80 px-3.5 py-2.5 text-[11.5px] leading-relaxed text-slate-300">
                  <p>
                    <strong className="text-emerald-300">Stabile priser:</strong> 1–2 % samlet inflation med ECB&apos;s mål ved 2 %.
                  </p>
                  <p>
                    <strong className="text-amber-300">Offentlig gæld:</strong> EU-grænse ved 60 % af BNP og meget høj gæld over 100 % af BNP.
                  </p>
                  <p>
                    <strong className="text-sky-300">Konjunktur & ledighed:</strong> Højkonjunktur &gt; 2 %, lavkonjunktur &lt; 1 %, fuld beskæftigelse &lt; 4 %, høj ledighed &gt; 8 %.
                  </p>
                  <p className="text-[10.5px] text-slate-500">
                    Kilde: {OECD_SOURCE_CITATION}.
                  </p>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </aside>
  );
}
