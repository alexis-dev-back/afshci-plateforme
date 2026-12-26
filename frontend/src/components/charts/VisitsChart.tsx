import { useMemo, useState } from "react";
import type { VisitPoint } from "@/types";
import { formatNumber } from "@/lib/format";

interface VisitsChartProps {
  data: VisitPoint[];
  labelIndexes?: number[];
}

interface Point {
  x: number;
  y: number;
  value: number;
  label: string;
}

function smoothPath(points: Point[]): string {
  if (points.length === 0) return "";
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let path = `M ${points[0].x} ${points[0].y}`;
  for (let index = 0; index < points.length - 1; index += 1) {
    const p0 = points[index - 1] ?? points[index];
    const p1 = points[index];
    const p2 = points[index + 1];
    const p3 = points[index + 2] ?? p2;
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    path += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${p2.x} ${p2.y}`;
  }
  return path;
}

export function VisitsChart({ data, labelIndexes }: VisitsChartProps) {
  const [hovered, setHovered] = useState<number | null>(null);
  const width = 900;
  const height = 264;
  const padding = { top: 18, right: 24, bottom: 46, left: 48 };
  const plotWidth = width - padding.left - padding.right;
  const plotHeight = height - padding.top - padding.bottom;
  const maxValue = useMemo(() => {
    const peak = Math.max(...data.map((point) => point.value), 1);
    return Math.max(2000, Math.ceil(peak / 500) * 500);
  }, [data]);

  const points = useMemo<Point[]>(() => {
    return data.map((point, index) => {
      const x =
        padding.left +
        (data.length === 1 ? plotWidth / 2 : (index / (data.length - 1)) * plotWidth);
      const y = padding.top + plotHeight - (point.value / maxValue) * plotHeight;
      return { x, y, value: point.value, label: point.label };
    });
  }, [data, maxValue, plotHeight, plotWidth]);

  const line = smoothPath(points);
  const area = `${line} L ${points[points.length - 1]?.x ?? padding.left} ${
    padding.top + plotHeight
  } L ${padding.left} ${padding.top + plotHeight} Z`;
  const gridLines = Array.from({ length: 5 }, (_, index) => {
    const value = (maxValue / 4) * index;
    const y = padding.top + plotHeight - (index / 4) * plotHeight;
    return { value, y };
  });
  const activePoint = hovered !== null ? points[hovered] : null;
  const tooltipLeft = activePoint ? (activePoint.x / width) * 100 : 0;
  const visibleLabels = labelIndexes ?? points.map((_, index) => index);

  return (
    <div className="relative">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label="Graphique de l'audience du site"
        className="w-full"
        onMouseLeave={() => setHovered(null)}
      >
        <defs>
          <linearGradient id="audience-area" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#8D45AE" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#8D45AE" stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {gridLines.map((line) => (
          <g key={line.y}>
            <line
              x1={padding.left}
              x2={width - padding.right}
              y1={line.y}
              y2={line.y}
              stroke="#EEEDF4"
              strokeWidth="1"
            />
            <text
              x={padding.left - 12}
              y={line.y + 3.5}
              textAnchor="end"
              className="fill-ink-400 text-[14px]"
            >
              {formatNumber(Math.round(line.value))}
            </text>
          </g>
        ))}

        <path d={area} fill="url(#audience-area)" />
        <path
          d={line}
          fill="none"
          stroke="#7A2E9E"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {points.map((point, index) => (
          <g key={`${point.label}-${index}`}>
            <rect
              x={point.x - plotWidth / Math.max(data.length - 1, 1) / 2}
              y={padding.top}
              width={plotWidth / Math.max(data.length - 1, 1)}
              height={plotHeight}
              fill="transparent"
              onMouseEnter={() => setHovered(index)}
              onFocus={() => setHovered(index)}
              tabIndex={-1}
            />
            {index % 2 === 0 || index === points.length - 1 ? (
              <circle
                cx={point.x}
                cy={point.y}
                r={hovered === index ? 5.5 : 3.6}
                fill="#FFFFFF"
                stroke="#7A2E9E"
                strokeWidth="2.1"
                className="transition-all duration-100"
              />
            ) : null}
          </g>
        ))}

        {activePoint ? (
          <line
            x1={activePoint.x}
            x2={activePoint.x}
            y1={padding.top}
            y2={padding.top + plotHeight}
            stroke="#C9A2DB"
            strokeWidth="1"
            strokeDasharray="3 3"
          />
        ) : null}

        {visibleLabels.map((index) => {
          const point = points[index];
          if (!point) return null;
          return (
            <text
              key={`label-${index}`}
              x={point.x}
              y={height - 12}
              textAnchor="middle"
              className="fill-ink-400 text-[13.5px]"
            >
              {point.label}
            </text>
          );
        })}
      </svg>

      {activePoint ? (
        <div
          className="pointer-events-none absolute top-0 z-10 min-w-[116px] -translate-x-1/2 rounded-xl border border-ink-100 bg-white px-3 py-2 shadow-raised"
          style={{ left: `${Math.min(Math.max(tooltipLeft, 9), 91)}%` }}
        >
          <p className="text-[9px] uppercase tracking-wide text-ink-400">{activePoint.label}</p>
          <p className="mt-0.5 text-sm font-semibold text-ink-900">
            {formatNumber(activePoint.value)}{" "}
            <span className="text-[10px] font-normal text-ink-500">visites</span>
          </p>
        </div>
      ) : null}
    </div>
  );
}
