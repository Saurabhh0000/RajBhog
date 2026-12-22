import { useMemo, useState } from "react";

const CHART_LEFT = 56;
const CHART_RIGHT = 16;
const CHART_TOP = 18;
const CHART_BOTTOM = 34;

function computeNiceMax(rawMax, isCurrency = false) {
  if (!Number.isFinite(rawMax) || rawMax <= 0) {
    return isCurrency ? 1000 : 4;
  }
  const targetSteps = 4;
  const roughStep = rawMax / targetSteps;
  const magnitude = Math.pow(10, Math.floor(Math.log10(roughStep)));
  const fraction = roughStep / magnitude;
  let niceFraction = 1;
  if (fraction <= 1) niceFraction = 1;
  else if (fraction <= 2) niceFraction = 2;
  else if (fraction <= 2.5) niceFraction = 2.5;
  else if (fraction <= 5) niceFraction = 5;
  else niceFraction = 10;

  let niceStep = niceFraction * magnitude;
  if (!isCurrency) {
    niceStep = Math.max(1, Math.ceil(niceStep));
  }
  return niceStep * targetSteps;
}

export function GroupedBarChart({
  buckets = [],
  series = [],
  formatValue = (v) => String(v),
  formatAxis = (v) => String(v),
  isCurrency = false,
  height = 246,
  emptyText = "No activity recorded in this period.",
}) {
  const [hiddenKeys, setHiddenKeys] = useState([]);
  const [activeIndex, setActiveIndex] = useState(null);

  const visibleSeries = useMemo(
    () => series.filter((s) => !hiddenKeys.includes(s.key)),
    [series, hiddenKeys]
  );

  const toggleSeries = (key) => {
    setHiddenKeys((prev) => {
      if (prev.includes(key)) return prev.filter((k) => k !== key);
      // Always keep at least 1 series visible
      if (prev.length >= series.length - 1) return prev;
      return [...prev, key];
    });
  };

  const { maxVal, hasAnyData } = useMemo(() => {
    let max = 0;
    let total = 0;
    for (const b of buckets) {
      for (const s of visibleSeries) {
        const val = Number(b.values?.[s.key] || 0);
        if (val > max) max = val;
        total += val;
      }
    }
    return { maxVal: computeNiceMax(max, isCurrency), hasAnyData: total > 0 };
  }, [buckets, visibleSeries, isCurrency]);

  const bucketCount = Math.max(1, buckets.length);
  const svgWidth = Math.max(540, bucketCount * (bucketCount > 16 ? 26 : 56) + CHART_LEFT + CHART_RIGHT);
  const plotW = svgWidth - CHART_LEFT - CHART_RIGHT;
  const plotH = height - CHART_TOP - CHART_BOTTOM;
  const stepW = plotW / bucketCount;

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((r) => ({
    val: maxVal * r,
    y: CHART_TOP + plotH - plotH * r,
  }));

  const labelStep =
    bucketCount <= 12 ? 1 : bucketCount <= 20 ? 2 : bucketCount <= 32 ? 3 : 4;

  const barCount = Math.max(1, visibleSeries.length);
  const groupPad = Math.min(18, stepW * 0.24);
  const groupW = Math.max(6, stepW - groupPad);
  const barGap = barCount > 1 ? Math.min(3, groupW * 0.08) : 0;
  const barW = Math.max(
    3,
    Math.min(20, (groupW - barGap * (barCount - 1)) / barCount)
  );
  const totalGroupActualW = barW * barCount + barGap * (barCount - 1);

  const activeBucket =
    activeIndex != null && buckets[activeIndex] ? buckets[activeIndex] : null;
  const tooltipLeftPct =
    activeIndex != null
      ? ((CHART_LEFT + stepW * activeIndex + stepW / 2) / svgWidth) * 100
      : 50;

  return (
    <div className="rad-bar-widget">
      {/* Interactive series legend toggles */}
      <div className="rad-series-row" role="group" aria-label="Chart series filter">
        {series.map((s) => {
          const isHidden = hiddenKeys.includes(s.key);
          return (
            <button
              key={s.key}
              type="button"
              className={`rad-series-chip ${isHidden ? "is-off" : ""}`}
              onClick={() => toggleSeries(s.key)}
              aria-pressed={!isHidden}
            >
              <span
                className="rad-series-dot"
                style={{ backgroundColor: s.color }}
                aria-hidden="true"
              />
              <span>{s.label}</span>
            </button>
          );
        })}
      </div>

      {/* Scroll-safe responsive SVG plot */}
      <div
        className="rad-chart-scroll"
        onMouseLeave={() => setActiveIndex(null)}
      >
        <div
          className="rad-chart-stage"
          style={{
            minWidth: bucketCount > 16 ? "620px" : "100%",
          }}
        >
          <svg
            viewBox={`0 0 ${svgWidth} ${height}`}
            className="rad-svg-chart"
            role="img"
            aria-label="Grouped analytics bar chart"
          >
            {/* Horizontal grid lines + Y ticks */}
            {yTicks.map((t, idx) => (
              <g key={t.val}>
                <line
                  x1={CHART_LEFT}
                  x2={svgWidth - CHART_RIGHT}
                  y1={t.y}
                  y2={t.y}
                  stroke={idx === 0 ? "#dfd0ba" : "#efe5d7"}
                  strokeWidth={idx === 0 ? 1.2 : 1}
                  strokeDasharray={idx === 0 ? undefined : "4 4"}
                />
                <text
                  x={CHART_LEFT - 10}
                  y={t.y + 4}
                  textAnchor="end"
                  className="rad-axis-text"
                >
                  {formatAxis(t.val)}
                </text>
              </g>
            ))}

            {/* Bars + interactive hover hit columns */}
            {buckets.map((bucket, bIdx) => {
              const colX = CHART_LEFT + bIdx * stepW;
              const startX = colX + (stepW - totalGroupActualW) / 2;
              const isActive = activeIndex === bIdx;
              const showLabel =
                bIdx % labelStep === 0 || bIdx === bucketCount - 1;

              return (
                <g
                  key={bucket.key}
                  className="rad-bar-group"
                  onMouseEnter={() => setActiveIndex(bIdx)}
                  onClick={() =>
                    setActiveIndex((prev) => (prev === bIdx ? null : bIdx))
                  }
                  onFocus={() => setActiveIndex(bIdx)}
                  onBlur={() => setActiveIndex(null)}
                  tabIndex={0}
                >
                  <rect
                    x={colX}
                    y={CHART_TOP}
                    width={stepW}
                    height={plotH}
                    rx={6}
                    fill={isActive ? "rgba(139, 30, 63, 0.055)" : "transparent"}
                    style={{ transition: "fill 0.16s ease" }}
                  />

                  {visibleSeries.map((s, sIdx) => {
                    const rawVal = Number(bucket.values?.[s.key] || 0);
                    const barH =
                      rawVal > 0
                        ? Math.max(3, (rawVal / maxVal) * plotH)
                        : 0;
                    const x = startX + sIdx * (barW + barGap);
                    const y = CHART_TOP + plotH - barH;
                    const radius = Math.min(4, barW / 2, barH / 2);

                    if (barH <= 0) return null;

                    return (
                      <path
                        key={s.key}
                        d={`
                          M ${x},${y + barH}
                          L ${x},${y + radius}
                          Q ${x},${y} ${x + radius},${y}
                          L ${x + barW - radius},${y}
                          Q ${x + barW},${y} ${x + barW},${y + radius}
                          L ${x + barW},${y + barH}
                          Z
                        `}
                        fill={s.color}
                        opacity={activeIndex == null || isActive ? 0.94 : 0.45}
                        style={{ transition: "opacity 0.16s ease" }}
                      />
                    );
                  })}

                  {showLabel && (
                    <text
                      x={colX + stepW / 2}
                      y={height - 10}
                      textAnchor="middle"
                      className={`rad-axis-text ${
                        isActive ? "rad-axis-text--active" : ""
                      }`}
                    >
                      {bucket.label}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>

          {/* Interactive popover tooltip */}
          {activeBucket && (
            <div
              className={`rad-tooltip ${
                tooltipLeftPct > 68
                  ? "is-right"
                  : tooltipLeftPct < 32
                  ? "is-left"
                  : ""
              }`}
              style={{ left: `${tooltipLeftPct}%` }}
              role="status"
            >
              <div className="rad-tooltip-title">
                {activeBucket.fullLabel || activeBucket.label}
              </div>
              <div className="rad-tooltip-list">
                {visibleSeries.map((s) => (
                  <div key={s.key} className="rad-tooltip-row">
                    <span className="rad-tooltip-name">
                      <span
                        className="rad-series-dot"
                        style={{ backgroundColor: s.color }}
                      />
                      {s.label}
                    </span>
                    <strong>
                      {formatValue(Number(activeBucket.values?.[s.key] || 0))}
                    </strong>
                  </div>
                ))}
              </div>
            </div>
          )}

          {!hasAnyData && (
            <div className="rad-chart-empty">
              <span>{emptyText}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function DonutChart({
  segments = [],
  totalLabel = "Total",
  centerValue = null,
  formatValue = (v) => String(v),
  emptyText = "No records yet",
}) {
  const [hoveredKey, setHoveredKey] = useState(null);

  const size = 176;
  const strokeWidth = 22;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  const total = segments.reduce((sum, s) => sum + Math.max(0, Number(s.value || 0)), 0);
  const nonZero = segments.filter((s) => Number(s.value || 0) > 0);

  let cumulativeOffset = 0;
  const arcs = nonZero.map((seg) => {
    const val = Math.max(0, Number(seg.value || 0));
    const ratio = total > 0 ? val / total : 0;
    const rawLen = ratio * circumference;
    const gap = nonZero.length > 1 ? Math.min(3.5, rawLen * 0.15) : 0;
    const dashLen = Math.max(0, rawLen - gap);
    const offset = -cumulativeOffset;
    cumulativeOffset += rawLen;
    return {
      ...seg,
      ratio,
      pct: Math.round(ratio * 100),
      dashArray: `${dashLen} ${circumference}`,
      dashOffset: offset,
    };
  });

  const activeSeg =
    hoveredKey != null ? arcs.find((a) => a.key === hoveredKey) : null;

  return (
    <div
      className="rad-donut-wrap"
      onMouseLeave={() => setHoveredKey(null)}
    >
      <div className="rad-donut-ring">
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="rad-donut-svg"
          role="img"
          aria-label={totalLabel}
        >
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="#f2e9dc"
            strokeWidth={strokeWidth}
          />
          {arcs.map((arc) => {
            const isActive = hoveredKey === arc.key;
            return (
              <circle
                key={arc.key}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={arc.color}
                strokeWidth={isActive ? strokeWidth + 4 : strokeWidth}
                strokeDasharray={arc.dashArray}
                strokeDashoffset={arc.dashOffset}
                strokeLinecap="butt"
                opacity={hoveredKey == null || isActive ? 1 : 0.36}
                transform={`rotate(-90 ${size / 2} ${size / 2})`}
                className="rad-donut-arc"
                onMouseEnter={() => setHoveredKey(arc.key)}
                onClick={() =>
                  setHoveredKey((prev) => (prev === arc.key ? null : arc.key))
                }
              />
            );
          })}
        </svg>

        <div className="rad-donut-center">
          <span className="rad-donut-kicker">
            {activeSeg ? activeSeg.label : totalLabel}
          </span>
          <strong className="rad-donut-value">
            {activeSeg
              ? formatValue(activeSeg.value)
              : centerValue != null
              ? centerValue
              : formatValue(total)}
          </strong>
          {activeSeg ? (
            <span className="rad-donut-pct">{activeSeg.pct}%</span>
          ) : total === 0 ? (
            <span className="rad-donut-pct">{emptyText}</span>
          ) : null}
        </div>
      </div>

      <div className="rad-donut-legend">
        {segments.map((seg) => {
          const val = Math.max(0, Number(seg.value || 0));
          const pct = total > 0 ? Math.round((val / total) * 100) : 0;
          const isActive = hoveredKey === seg.key;
          return (
            <button
              key={seg.key}
              type="button"
              className={`rad-donut-row ${isActive ? "is-active" : ""}`}
              onMouseEnter={() => setHoveredKey(seg.key)}
              onClick={() =>
                setHoveredKey((prev) => (prev === seg.key ? null : seg.key))
              }
            >
              <span className="rad-donut-row-left">
                <span
                  className="rad-swatch"
                  style={{ backgroundColor: seg.color }}
                  aria-hidden="true"
                />
                <span className="rad-donut-row-text">
                  <strong>{seg.label}</strong>
                  {seg.sub && <small>{seg.sub}</small>}
                </span>
              </span>
              <span className="rad-donut-row-right">
                <strong>{formatValue(val)}</strong>
                <span>{pct}%</span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function MethodBreakdown({
  items = [],
  formatValue = (v) => String(v),
  emptyText = "No payments recorded in this period.",
}) {
  const activeItems = items.filter((item) => item.count > 0 || item.amount > 0);
  if (activeItems.length === 0) {
    return (
      <div className="rad-method-empty">
        <span>{emptyText}</span>
      </div>
    );
  }

  return (
    <div className="rad-method-list">
      {items.map((item) => (
        <div key={item.key} className="rad-method-row">
          <div className="rad-method-head">
            <span className="rad-method-name">
              <span
                className="rad-method-dot"
                style={{ backgroundColor: item.color }}
                aria-hidden="true"
              />
              <strong>{item.label}</strong>
              <small>
                {item.count} {item.count === 1 ? "txn" : "txns"}
              </small>
            </span>
            <span className="rad-method-stat">
              <strong>{formatValue(item.amount)}</strong>
              <span>{item.share}%</span>
            </span>
          </div>
          <div className="rad-method-track" role="presentation">
            <div
              className="rad-method-fill"
              style={{
                width: `${item.amount > 0 ? Math.max(3, item.share) : 0}%`,
                backgroundColor: item.color,
              }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
