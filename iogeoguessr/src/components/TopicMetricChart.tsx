import { useMemo } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceArea,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertCircle } from 'lucide-react';
import { TopicChartSpec } from '../config/curriculumTopics';
import {
  ChartDataPoint,
  formatDaNumber,
  formatMetricValue,
} from '../utils/oecdData';

export interface TopicMetricChartProps {
  spec: TopicChartSpec;
  series: ChartDataPoint[];
  comparisonSeries?: ChartDataPoint[] | null;
  comparisonLabel?: string;
  value2025: number | null;
  height?: number;
  compact?: boolean;
}

interface ChartRow {
  year: number;
  val: number | null;
  cmpVal: number | null;
}

interface TooltipProps {
  active?: boolean;
  payload?: Array<{
    name: string;
    value: number | null;
    color: string;
    dataKey: string;
  }>;
  label?: number | string;
  spec: TopicChartSpec;
}

function MetricTooltip({ active, payload, label, spec }: TooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const validItems = payload.filter(
    (item) => typeof item.value === 'number' && Number.isFinite(item.value)
  );
  if (validItems.length === 0) return null;

  return (
    <div className="rounded-lg border border-slate-700/90 bg-[#0D1424]/96 px-3 py-2 text-xs shadow-xl backdrop-blur-md">
      <div className="mb-1 font-mono text-[11px] font-semibold text-slate-300 tabular-nums">
        År {label}
      </div>
      <div className="space-y-1">
        {validItems.map((item) => (
          <div key={item.dataKey} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-slate-300">
              <span
                className="inline-block h-2 w-2 rounded-full"
                style={{ backgroundColor: item.color }}
              />
              {item.name}
            </span>
            <span className="font-mono font-semibold text-white tabular-nums">
              {formatMetricValue(spec.key, item.value)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function TopicMetricChart({
  spec,
  series,
  comparisonSeries = null,
  comparisonLabel = 'Danmark',
  value2025,
  height = 172,
  compact = false,
}: TopicMetricChartProps) {
  const data = useMemo<ChartRow[]>(() => {
    const cmpByYear = new Map<number, number | null>();
    if (comparisonSeries) {
      for (const pt of comparisonSeries) {
        cmpByYear.set(pt.year, pt[spec.key]);
      }
    }
    return series.map((pt) => ({
      year: pt.year,
      val: pt[spec.key],
      cmpVal: cmpByYear.get(pt.year) ?? null,
    }));
  }, [series, comparisonSeries, spec.key]);

  const numericValues = useMemo(() => {
    const out: number[] = [];
    for (const row of data) {
      if (row.val !== null && Number.isFinite(row.val)) out.push(row.val);
      if (row.cmpVal !== null && Number.isFinite(row.cmpVal)) out.push(row.cmpVal);
    }
    return out;
  }, [data]);

  const hasAnyData = numericValues.length > 0;

  // Beregn Y-akse-domæne så tærskellinjer er pænt med uden at mase ekstreme værdier
  const yDomain = useMemo<[number, number]>(() => {
    if (!hasAnyData) return [0, 10];
    let minVal = Math.min(...numericValues);
    let maxVal = Math.max(...numericValues);

    // Inkludér relevante tærskler hvis de ligger rimeligt tæt på data
    if (spec.key === 'cpi' || spec.key === 'core') {
      minVal = Math.min(minVal, 0);
      maxVal = Math.max(maxVal, spec.key === 'cpi' ? 4.5 : 3);
    } else if (spec.key === 'unr') {
      minVal = Math.min(minVal, 2);
      maxVal = Math.max(maxVal, 9);
    } else if (spec.key === 'gdp') {
      minVal = Math.min(minVal, 0);
      maxVal = Math.max(maxVal, 2.5);
    } else if (spec.key === 'debt') {
      minVal = Math.min(minVal, 40);
      maxVal = Math.max(maxVal, 105);
    } else if (spec.key === 'deficit') {
      minVal = Math.min(minVal, -3.5);
      maxVal = Math.max(maxVal, 1);
    } else if (spec.key === 'cb') {
      minVal = Math.min(minVal, -4.5);
      maxVal = Math.max(maxVal, 6.5);
    }

    const span = Math.max(0.5, maxVal - minVal);
    const pad = span * 0.12;
    return [minVal - pad, maxVal + pad];
  }, [hasAnyData, numericValues, spec.key]);

  return (
    <section
      className={`flex flex-col rounded-xl border border-slate-800/90 bg-[#0F172A]/90 ${
        compact ? 'p-3.5' : 'p-4'
      }`}
    >
      {/* Kort-header med nøjagtigt 2025-tal (aldrig afrundet til heltal) */}
      <div className="mb-2.5 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span
              className="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: spec.color }}
            />
            <h3
              className={`truncate font-bold tracking-tight text-slate-100 ${
                compact ? 'text-[13px]' : 'text-sm'
              }`}
            >
              {spec.titleDa}
            </h3>
          </div>
          <p className="mt-0.5 text-[11px] text-slate-400">
            {spec.subtitleDa}
            {comparisonSeries ? ` · Stiplet: ${comparisonLabel}` : ''}
          </p>
        </div>

        <div className="shrink-0 text-right">
          {value2025 !== null ? (
            <div className="rounded-lg border border-slate-700/80 bg-[#090D16] px-2.5 py-1">
              <div className="font-mono text-[10px] font-medium uppercase tracking-wider text-slate-400">
                2025
              </div>
              <div
                className={`font-mono font-extrabold leading-tight tabular-nums ${
                  compact ? 'text-sm' : 'text-base'
                }`}
                style={{ color: spec.color }}
              >
                {formatMetricValue(spec.key, value2025)}
              </div>
            </div>
          ) : (
            <div className="rounded-lg border border-amber-500/35 bg-amber-500/10 px-2.5 py-1 text-right">
              <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-amber-300">
                2025
              </div>
              <div className="text-[11px] font-semibold text-amber-200">
                Mangler data
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Tydelig bånd- eller tærskel-legende hvis relevant */}
      {spec.referenceBand && (
        <div className="mb-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10.5px] text-slate-300">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2 w-3.5 rounded-sm border border-emerald-400/50 bg-emerald-500/20" />
            <span>Stabile priser (1–2 %)</span>
          </span>
          <span className="inline-flex items-center gap-1.5 text-emerald-300">
            <span className="inline-block h-0.5 w-3.5 border-t-2 border-dashed border-emerald-400" />
            <span>ECB&apos;s mål: 2 %</span>
          </span>
        </div>
      )}

      {/* Selve grafen eller manglende-data-besked */}
      {!hasAnyData ? (
        <div
          style={{ height }}
          className="flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-slate-700/80 bg-[#090D16]/60 px-4 text-center"
        >
          <AlertCircle className="h-5 w-5 text-amber-400/80" />
          <p className="text-xs font-semibold text-slate-300">
            {spec.missingDataLabelDa ?? 'Ingen OECD-data i den valgte periode'}
          </p>
          <p className="max-w-xs text-[11px] text-slate-500">
            Landet har ikke indberettet dette nøgletal til OECD for 2025, så tærskler herfor gælder ikke.
          </p>
        </div>
      ) : (
        <div className="relative w-full" style={{ height }}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={data}
              margin={{ top: 8, right: 14, left: -12, bottom: 2 }}
            >
              <CartesianGrid
                stroke="#1E293B"
                strokeDasharray="3 3"
                vertical={false}
              />
              {spec.referenceBand && (
                <ReferenceArea
                  y1={spec.referenceBand.y1}
                  y2={spec.referenceBand.y2}
                  fill={spec.referenceBand.fill}
                  fillOpacity={0.13}
                  ifOverflow="extendDomain"
                />
              )}
              <XAxis
                dataKey="year"
                tick={{ fill: '#94A3B8', fontSize: 10, fontFamily: 'JetBrains Mono' }}
                axisLine={{ stroke: '#334155' }}
                tickLine={false}
                minTickGap={16}
              />
              <YAxis
                domain={yDomain}
                tick={{ fill: '#94A3B8', fontSize: 10, fontFamily: 'JetBrains Mono' }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v: number) =>
                  spec.decimals === 2 && Math.abs(v) < 20
                    ? formatDaNumber(v, 1)
                    : Math.round(v).toString()
                }
              />
              {spec.referenceLines.map((refLine) => (
                <ReferenceLine
                  key={`${spec.key}-${refLine.y}`}
                  y={refLine.y}
                  stroke={refLine.color}
                  strokeDasharray={refLine.y === 2 && (spec.key === 'cpi' || spec.key === 'core') ? '5 3' : '4 4'}
                  strokeWidth={refLine.y === 2 && (spec.key === 'cpi' || spec.key === 'core') ? 1.6 : 1.15}
                  label={{
                    value: refLine.label,
                    position: 'insideTopRight',
                    fill: refLine.color,
                    fontSize: 9.5,
                    fontFamily: 'JetBrains Mono',
                  }}
                />
              ))}
              <Tooltip content={<MetricTooltip spec={spec} />} />
              <Line
                type="monotone"
                dataKey="val"
                name={spec.shortTitleDa}
                stroke={spec.color}
                strokeWidth={2.4}
                dot={data.length <= 12 ? { r: 2.5, fill: spec.color, strokeWidth: 0 } : false}
                activeDot={{ r: 4.5, fill: spec.color, stroke: '#090D16', strokeWidth: 2 }}
                connectNulls={false}
                isAnimationActive={false}
              />
              {comparisonSeries && (
                <Line
                  type="monotone"
                  dataKey="cmpVal"
                  name={comparisonLabel}
                  stroke="#E2E8F0"
                  strokeWidth={1.75}
                  strokeDasharray="5 4"
                  dot={false}
                  activeDot={{ r: 3.5, fill: '#E2E8F0', stroke: '#090D16', strokeWidth: 2 }}
                  connectNulls={false}
                  isAnimationActive={false}
                />
              )}
            </LineChart>
          </ResponsiveContainer>

          {value2025 === null && (
            <div className="pointer-events-none absolute bottom-2 right-2 rounded-md border border-amber-500/40 bg-[#090D16]/90 px-2 py-1 text-[10.5px] font-medium text-amber-200">
              {spec.missingDataLabelDa ?? 'Ingen 2025-data fra OECD'}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
