"use client";

interface SubjectChartItem {
  shortName: string;
  avgMastery: number;
  avgAssessmentScore: number | null;
}

interface AssessmentTrendItem {
  title: string;
  percentage: number;
}

export function AnalyticsCharts({
  subjects,
  assessments,
}: {
  subjects: SubjectChartItem[];
  assessments: AssessmentTrendItem[];
}) {
  const recent = assessments.slice(0, 8).reverse();
  const chartW = 360;
  const chartH = 140;

  const trendPoints =
    recent.length > 1
      ? recent
          .map((a, idx) => {
            const x = 24 + (idx / (recent.length - 1)) * (chartW - 48);
            const y = chartH - 20 - (a.percentage / 100) * (chartH - 40);
            return `${x.toFixed(1)},${y.toFixed(1)}`;
          })
          .join(" ")
      : "";

  return (
    <div className="grid gap-6 md:grid-cols-2">
      {/* Subject Mastery Visual Bar Chart */}
      <div className="border border-[#E4E4E7] bg-[#F7F7F8] p-5">
        <div className="mb-4 text-xs font-semibold uppercase tracking-wider text-[#111111]">
          Subject Mastery Profile (%)
        </div>
        <div className="space-y-3">
          {subjects.map((s) => (
            <div key={s.shortName}>
              <div className="flex justify-between text-xs tabular-nums">
                <span className="font-semibold text-[#111111]">{s.shortName}</span>
                <span className="text-[#52525B]">
                  Mastery {s.avgMastery}%
                  {s.avgAssessmentScore !== null
                    ? ` · Exam ${s.avgAssessmentScore}%`
                    : ""}
                </span>
              </div>
              <div className="mt-1 h-2.5 w-full border border-[#E4E4E7] bg-white">
                <div
                  className="h-full bg-[#FF4F00] transition-all"
                  style={{ width: `${s.avgMastery}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Assessment Score Trend SVG */}
      <div className="border border-[#E4E4E7] bg-[#F7F7F8] p-5">
        <div className="mb-4 text-xs font-semibold uppercase tracking-wider text-[#111111]">
          Assessment Score Trajectory
        </div>
        {recent.length === 0 ? (
          <div className="flex h-36 items-center justify-center border border-[#E4E4E7] bg-white text-xs text-[#52525B]">
            Complete an assessment to plot your score trend.
          </div>
        ) : recent.length === 1 ? (
          <div className="flex h-36 flex-col items-center justify-center border border-[#E4E4E7] bg-white p-4 text-center">
            <div className="text-3xl font-bold text-[#FF4F00] tabular-nums">
              {recent[0].percentage}%
            </div>
            <div className="mt-1 text-xs text-[#52525B]">{recent[0].title}</div>
          </div>
        ) : (
          <svg
            viewBox={`0 0 ${chartW} ${chartH}`}
            className="w-full border border-[#E4E4E7] bg-white"
          >
            <line x1="24" y1={chartH - 20} x2={chartW - 24} y2={chartH - 20} stroke="#E4E4E7" />
            <line x1="24" y1="20" x2={chartW - 24} y2="20" stroke="#E4E4E7" strokeDasharray="3 3" />
            <polyline
              fill="none"
              stroke="#FF4F00"
              strokeWidth="2.5"
              points={trendPoints}
            />
            {recent.map((a, idx) => {
              const x = 24 + (idx / (recent.length - 1)) * (chartW - 48);
              const y = chartH - 20 - (a.percentage / 100) * (chartH - 40);
              return (
                <g key={idx}>
                  <circle cx={x} cy={y} r="4" fill="#111111" />
                  <text
                    x={x}
                    y={y - 8}
                    textAnchor="middle"
                    fontSize="9"
                    fontWeight="700"
                    fill="#111111"
                  >
                    {a.percentage}%
                  </text>
                </g>
              );
            })}
          </svg>
        )}
      </div>
    </div>
  );
}
