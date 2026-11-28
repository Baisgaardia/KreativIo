import { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BarChart3,
  Check,
  CheckCircle2,
  Clock,
  HelpCircle,
  Loader2,
  Lock,
  Sparkles,
  Unlock,
  XCircle,
} from 'lucide-react';
import {
  CurriculumTopicId,
  getCurriculumTopic,
} from '../config/curriculumTopics';
import { OECD_SOURCE_CITATION } from '../data/oecdTranslations';
import {
  EconomicChallenge,
  evaluateMultiSelectAttempt,
  getAnalysisPointsForAttempt,
  MultiSelectEvaluation,
} from '../utils/bonusQuestion';
import { formatPoints } from '../utils/geo';
import {
  CountryEconomicSummary,
  getDisplayedMetric2025,
} from '../utils/oecdData';
import { TopicMetricChart } from './TopicMetricChart';

interface FullScreenAnalysisStageProps {
  topicId: CurriculumTopicId;
  summary: CountryEconomicSummary | null;
  challenge: EconomicChallenge | null;
  isLoading: boolean;
  error: string | null;
  timerSeconds: number;
  onUnlocked: (attemptsUsed: number, pointsEarned: number) => void;
}

export function FullScreenAnalysisStage({
  topicId,
  summary,
  challenge,
  isLoading,
  error,
  timerSeconds,
  onUnlocked,
}: FullScreenAnalysisStageProps) {
  const topic = useMemo(() => getCurriculumTopic(topicId), [topicId]);

  // Tilstand for både single-select (Priskonkurrenceevne) og multi-select (de 3 nye områder)
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [wrongSingleIds, setWrongSingleIds] = useState<string[]>([]);
  const [attemptsMade, setAttemptsMade] = useState<number>(0);
  const [multiFeedback, setMultiFeedback] = useState<MultiSelectEvaluation | null>(null);
  const [showHint, setShowHint] = useState<boolean>(false);
  const [solvedResult, setSolvedResult] = useState<{
    attemptsUsed: number;
    pointsEarned: number;
  } | null>(null);

  const filteredSeries = useMemo(() => {
    if (!summary) return [];
    return summary.series.filter(
      (pt) => pt.year >= topic.yearMin && pt.year <= topic.yearMax
    );
  }, [summary, topic.yearMin, topic.yearMax]);

  const currentAttemptNumber = attemptsMade + 1;
  const potentialPoints = getAnalysisPointsForAttempt(currentAttemptNumber);

  const handleToggleCheckbox = (optionId: string) => {
    if (solvedResult) return;
    setSelectedIds((prev) =>
      prev.includes(optionId)
        ? prev.filter((id) => id !== optionId)
        : [...prev, optionId]
    );
  };

  const handleSelectSingle = (optionId: string) => {
    if (!challenge || solvedResult || wrongSingleIds.includes(optionId)) return;
    const attemptNum = attemptsMade + 1;
    setAttemptsMade(attemptNum);

    if (challenge.correctOptionIds.includes(optionId)) {
      const earned = getAnalysisPointsForAttempt(attemptNum);
      setSelectedIds([optionId]);
      setSolvedResult({ attemptsUsed: attemptNum, pointsEarned: earned });
    } else {
      setWrongSingleIds((prev) => [...prev, optionId]);
    }
  };

  const handleSubmitMulti = () => {
    if (!challenge || solvedResult) return;
    const attemptNum = attemptsMade + 1;
    setAttemptsMade(attemptNum);

    const evaluation = evaluateMultiSelectAttempt(
      selectedIds,
      challenge.correctOptionIds
    );
    setMultiFeedback(evaluation);

    if (evaluation.isCorrect) {
      const earned = getAnalysisPointsForAttempt(attemptNum);
      setSolvedResult({ attemptsUsed: attemptNum, pointsEarned: earned });
    }
  };

  const chartGridClass =
    topic.charts.length >= 4
      ? 'grid gap-3.5 md:grid-cols-2'
      : 'grid gap-3.5 md:grid-cols-2 xl:grid-cols-1';

  return (
    <div className="h-full w-full overflow-y-auto bg-[#090D16] text-slate-100">
      <div className="mx-auto grid w-full max-w-[1520px] grid-cols-1 gap-5 px-4 py-5 lg:grid-cols-12 lg:px-6">
        {/* VENSTRE ZONE (65%): Separate OECD-grafer i fuld skærm */}
        <div className="space-y-4 lg:col-span-7 xl:col-span-8">
          {/* Komprimeret header over grafområdet */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-[#0F172A]/95 px-5 py-3.5">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-emerald-500/35 bg-emerald-500/15 text-emerald-400">
                <BarChart3 className="h-4.5 w-4.5" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-emerald-400">
                    Trin 1 · Dataanalyse
                  </span>
                  <span className="text-slate-600">·</span>
                  <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                    Periode {topic.periodLabel}
                  </span>
                </div>
                <h1 className="text-base font-extrabold tracking-tight text-white sm:text-lg">
                  {topic.nameDa} · Ukendt OECD-land
                </h1>
              </div>
            </div>

            {timerSeconds > 0 && (
              <div className="flex items-center gap-2 rounded-xl border border-sky-500/35 bg-sky-500/10 px-3 py-1.5 text-xs text-sky-200">
                <Clock className="h-3.5 w-3.5 shrink-0 text-sky-400" />
                <span>
                  Timer sat på pause – starter først når Street View åbner
                </span>
              </div>
            )}
          </div>

          {isLoading && (
            <div className="grid gap-3.5 md:grid-cols-2">
              {topic.charts.map((c) => (
                <div
                  key={c.key}
                  className="flex h-[240px] items-center justify-center rounded-xl border border-slate-800 bg-[#0F172A]/60"
                >
                  <Loader2 className="h-5 w-5 animate-spin text-emerald-400" />
                </div>
              ))}
            </div>
          )}

          {error && !isLoading && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-950/30 p-5 text-sm text-rose-200">
              <p className="font-bold">Kunne ikke indlæse OECD-data</p>
              <p className="mt-1 text-xs text-rose-300/90">{error}</p>
            </div>
          )}

          {summary && !isLoading && !error && (
            <>
              <div className={chartGridClass}>
                {topic.charts.map((spec) => (
                  <TopicMetricChart
                    key={spec.key}
                    spec={spec}
                    series={filteredSeries}
                    value2025={getDisplayedMetric2025(summary, spec.key)}
                    height={topic.charts.length >= 5 ? 168 : 196}
                  />
                ))}
              </div>

              <p className="px-1 text-[11px] text-slate-500">
                Datakilde: {OECD_SOURCE_CITATION}. Alle tærskler i opgaven vurderes ud fra de nøjagtige 2025-tal vist øverst til højre på hvert grafkort.
              </p>
            </>
          )}
        </div>

        {/* HØJRE ZONE (35%): Diagnose- & Oplåsningspanel */}
        <div className="lg:col-span-5 xl:col-span-4">
          <div className="sticky top-4 flex flex-col rounded-2xl border border-slate-700/85 bg-[#0D1424]/95 p-5 shadow-2xl">
            {/* Topstatus */}
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${
                    solvedResult
                      ? 'border-emerald-500/45 bg-emerald-500/15 text-emerald-400'
                      : 'border-amber-400/40 bg-amber-400/12 text-amber-300'
                  }`}
                >
                  {solvedResult ? (
                    <Unlock className="h-4.5 w-4.5" />
                  ) : (
                    <Lock className="h-4.5 w-4.5" />
                  )}
                </div>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                    {solvedResult ? 'Street View låst op' : 'Lås Street View op'}
                  </p>
                  <p className="text-xs text-slate-400">
                    {topic.mode === 'multi'
                      ? 'Markér alle rigtige udsagn (2025)'
                      : 'Vælg den rigtige økonomiske profil'}
                  </p>
                </div>
              </div>

              <div className="rounded-lg border border-slate-800 bg-[#090D16] px-2.5 py-1.5 text-right">
                <p className="text-[10px] uppercase tracking-wider text-slate-500">
                  {solvedResult ? 'Optjent' : 'IØ-point'}
                </p>
                <p className="font-mono text-sm font-bold text-emerald-400 tabular-nums">
                  +{formatPoints(solvedResult ? solvedResult.pointsEarned : potentialPoints)}
                </p>
              </div>
            </div>

            {isLoading || !challenge ? (
              <div className="flex items-center justify-center gap-2 py-14 text-sm text-slate-300">
                <Loader2 className="h-4 w-4 animate-spin text-emerald-400" />
                <span>Klargør IØ-analyseopgave…</span>
              </div>
            ) : (
              <>
                <h2 className="mt-4 text-base font-extrabold leading-snug text-white">
                  {challenge.prompt}
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-slate-400">
                  {challenge.subtitleDa}
                </p>

                {/* Svarmuligheder */}
                {challenge.mode === 'multi' ? (
                  <div className="mt-4 space-y-2">
                    {challenge.options.map((option) => {
                      const isChecked = selectedIds.includes(option.id);
                      const isCorrectItem =
                        solvedResult !== null &&
                        challenge.correctOptionIds.includes(option.id);

                      return (
                        <button
                          key={option.id}
                          type="button"
                          disabled={solvedResult !== null}
                          onClick={() => handleToggleCheckbox(option.id)}
                          aria-pressed={isChecked}
                          className={`group flex w-full items-start gap-3 rounded-xl border px-3.5 py-2.5 text-left transition ${
                            isCorrectItem
                              ? 'border-emerald-400 bg-emerald-500/15'
                              : isChecked
                                ? 'border-sky-400/80 bg-sky-500/12'
                                : solvedResult !== null
                                  ? 'border-slate-800/60 bg-[#090D16]/40 opacity-45'
                                  : 'border-slate-800 bg-[#0B1120] hover:border-slate-600 hover:bg-slate-800/60'
                          }`}
                        >
                          <span
                            className={`mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded border transition ${
                              isCorrectItem
                                ? 'border-emerald-400 bg-emerald-400 text-slate-950'
                                : isChecked
                                  ? 'border-sky-400 bg-sky-400 text-slate-950'
                                  : 'border-slate-600 bg-[#090D16] group-hover:border-slate-400'
                            }`}
                          >
                            {(isChecked || isCorrectItem) && (
                              <Check className="h-3 w-3 stroke-[3]" />
                            )}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span
                              className={`block text-[13px] font-semibold leading-snug ${
                                isCorrectItem
                                  ? 'text-emerald-200'
                                  : isChecked
                                    ? 'text-white'
                                    : 'text-slate-100'
                              }`}
                            >
                              {option.title}
                            </span>
                            <span className="mt-0.5 block text-[11px] leading-snug text-slate-400">
                              {option.description}
                            </span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="mt-4 space-y-2.5">
                    {challenge.options.map((option) => {
                      const isWrong = wrongSingleIds.includes(option.id);
                      const isCorrect =
                        solvedResult !== null &&
                        challenge.correctOptionIds.includes(option.id);

                      return (
                        <button
                          key={option.id}
                          type="button"
                          disabled={isWrong || solvedResult !== null}
                          onClick={() => handleSelectSingle(option.id)}
                          className={`group flex w-full items-start gap-3 rounded-xl border px-3.5 py-3 text-left transition ${
                            isCorrect
                              ? 'border-emerald-400 bg-emerald-500/15'
                              : isWrong
                                ? 'cursor-not-allowed border-rose-500/35 bg-rose-950/20 opacity-55'
                                : 'border-slate-800 bg-[#0B1120] hover:border-emerald-500/60 hover:bg-slate-800/75'
                          }`}
                        >
                          <span className="mt-0.5 shrink-0">
                            {isCorrect ? (
                              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                            ) : isWrong ? (
                              <XCircle className="h-4 w-4 text-rose-400" />
                            ) : (
                              <span className="mt-0.5 inline-block h-3.5 w-3.5 rounded-full border border-slate-500 transition group-hover:border-emerald-400" />
                            )}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span
                              className={`block text-[13px] font-semibold leading-snug ${
                                isCorrect
                                  ? 'text-emerald-200'
                                  : isWrong
                                    ? 'text-slate-400 line-through'
                                    : 'text-slate-100 group-hover:text-white'
                              }`}
                            >
                              {option.title}
                            </span>
                            <span className="mt-0.5 block text-[11.5px] leading-relaxed text-slate-400">
                              {option.description}
                            </span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Fejlfeedback ved forkerte forsøg */}
                {!solvedResult && challenge.mode === 'multi' && multiFeedback && !multiFeedback.isCorrect && (
                  <div className="mt-3.5 flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-950/30 px-3.5 py-2.5 text-xs text-rose-200">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                    <div>
                      <p className="font-semibold text-rose-100">
                        Ikke helt endnu (forsøg {attemptsMade})
                      </p>
                      <p className="mt-0.5 leading-relaxed text-rose-200/90">
                        {multiFeedback.feedbackDa}
                      </p>
                    </div>
                  </div>
                )}

                {!solvedResult && challenge.mode === 'single' && wrongSingleIds.length > 0 && (
                  <div className="mt-3.5 flex items-start gap-2 rounded-xl border border-amber-500/35 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
                    <span>
                      Ikke helt – tjek kurvernes udvikling fra 2015 til 2025 og prøv igen. Næste forsøg giver +{formatPoints(potentialPoints)} IØ-point.
                    </span>
                  </div>
                )}

                {/* Knap til at tjekke svar i multi-select */}
                {!solvedResult && challenge.mode === 'multi' && (
                  <button
                    type="button"
                    disabled={selectedIds.length === 0}
                    onClick={handleSubmitMulti}
                    className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 py-3.5 text-sm font-extrabold text-slate-950 shadow-lg shadow-amber-400/20 transition hover:bg-amber-300 active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-slate-800 disabled:text-slate-500"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    <span>
                      {selectedIds.length === 0
                        ? 'Markér mindst ét udsagn'
                        : `Tjek svar (${selectedIds.length} valgt)`}
                    </span>
                  </button>
                )}

                {/* Succes-boks + videre til Street View (starter timeren her!) */}
                {solvedResult && (
                  <div className="mt-4 space-y-3 rounded-xl border border-emerald-500/45 bg-emerald-500/12 p-4">
                    <div className="flex items-start gap-2.5">
                      <Sparkles className="mt-0.5 h-4.5 w-4.5 shrink-0 text-emerald-400" />
                      <div>
                        <p className="text-sm font-extrabold text-emerald-200">
                          Korrekt aflæst! (+{formatPoints(solvedResult.pointsEarned)} IØ-point)
                        </p>
                        <p className="mt-1 text-xs leading-relaxed text-slate-200">
                          {challenge.explanationDa}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        onUnlocked(solvedResult.attemptsUsed, solvedResult.pointsEarned)
                      }
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-3.5 text-sm font-extrabold text-slate-950 shadow-lg shadow-emerald-500/25 transition hover:bg-emerald-400 active:scale-[0.99]"
                    >
                      <span>
                        {timerSeconds > 0
                          ? 'Åbn Street View & start timer'
                          : 'Åbn Street View & find landet'}
                      </span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                )}

                {/* Hjælpetip til aflæsning */}
                <div className="mt-4 border-t border-slate-800/80 pt-3">
                  <button
                    type="button"
                    onClick={() => setShowHint((h) => !h)}
                    className="flex items-center gap-1.5 text-[11.5px] font-medium text-sky-400 transition hover:text-sky-300"
                  >
                    <HelpCircle className="h-3.5 w-3.5" />
                    <span>{showHint ? 'Skjul aflæsningstip' : 'Brug for hjælp til at aflæse graferne?'}</span>
                  </button>
                  {showHint && (
                    <p className="mt-2 rounded-lg border border-sky-500/25 bg-sky-500/8 px-3 py-2 text-[11.5px] leading-relaxed text-slate-300">
                      {challenge.hintDa}
                    </p>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
