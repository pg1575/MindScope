"use client";

import { Doughnut, Line, Radar } from "react-chartjs-2";
import { axis, baseOptions, useChartTheme } from "@/lib/chartTheme";
import { formatDate, formatDayLabel } from "@/lib/format";

const MOOD_LABELS = ["", "Very low", "Low", "Okay", "Good", "Great"];

export function MoodTrendChart({ daily }: { daily: { date: string; average: number | null; count: number }[] }) {
  const theme = useChartTheme();
  if (!theme) return null;
  const logged = daily.filter((d) => d.average !== null);
  return (
    <Line
      role="img"
      aria-label={`Daily average mood for ${daily.length} days, ${logged.length} days with entries.`}
      data={{
        labels: daily.map((d) => formatDayLabel(d.date)),
        datasets: [
          {
            label: "Average mood",
            data: daily.map((d) => d.average),
            borderColor: theme.ink,
            backgroundColor: theme.ink,
            pointBackgroundColor: daily.map((d) => (d.average ? theme.mood[Math.round(d.average) - 1] : theme.ink)),
            pointBorderColor: theme.ink,
            pointRadius: daily.length > 40 ? 3 : 5,
            pointHoverRadius: 7,
            borderWidth: 2,
            spanGaps: true,
            tension: 0.3,
          },
        ],
      }}
      options={{
        ...baseOptions(theme),
        plugins: {
          ...baseOptions(theme).plugins,
          legend: { display: false },
          tooltip: {
            ...baseOptions(theme).plugins.tooltip,
            callbacks: {
              label: (ctx) => {
                const day = daily[ctx.dataIndex];
                return `${MOOD_LABELS[Math.round(day.average ?? 0)]} (${day.average?.toFixed(1)}) from ${day.count} ${day.count === 1 ? "entry" : "entries"}`;
              },
            },
          },
        },
        scales: {
          x: axis(theme, { grid: { display: false }, ticks: { color: theme.inkSoft, maxTicksLimit: 8, maxRotation: 0 } }),
          y: axis(theme, { min: 1, max: 5, ticks: { stepSize: 1, color: theme.inkSoft, callback: (v: number | string) => MOOD_LABELS[Number(v)] } }),
        },
      }}
    />
  );
}

export function MoodMixChart({ distribution }: { distribution: number[] }) {
  const theme = useChartTheme();
  if (!theme) return null;
  const total = distribution.reduce((a, b) => a + b, 0);
  return (
    <Doughnut
      role="img"
      aria-label={`Mood mix: ${distribution.map((count, i) => `${MOOD_LABELS[i + 1]} ${count}`).join(", ")}.`}
      data={{
        labels: MOOD_LABELS.slice(1),
        datasets: [{ data: distribution, backgroundColor: theme.mood, borderColor: theme.sheet, borderWidth: 3 }],
      }}
      options={{
        ...baseOptions(theme),
        cutout: "62%",
        plugins: {
          ...baseOptions(theme).plugins,
          legend: { position: "bottom", labels: { color: theme.ink, boxWidth: 12, boxHeight: 12, padding: 12 } },
          tooltip: {
            ...baseOptions(theme).plugins.tooltip,
            callbacks: { label: (ctx) => `${ctx.label}: ${ctx.raw} (${total ? Math.round((Number(ctx.raw) / total) * 100) : 0}%)` },
          },
        },
      }}
    />
  );
}

export function ScoreTrendChart({
  points,
  max,
  label,
  reference,
}: {
  points: { score: number; createdAt: string }[];
  max: number;
  label: string;
  reference?: { value: number; label: string };
}) {
  const theme = useChartTheme();
  if (!theme) return null;
  const labels = points.map((p) => formatDate(p.createdAt));
  return (
    <Line
      role="img"
      aria-label={`${label} over ${points.length} check-ins: ${points.map((p) => p.score).join(", ")}.`}
      data={{
        labels,
        datasets: [
          {
            label,
            data: points.map((p) => p.score),
            borderColor: theme.ink,
            backgroundColor: theme.ink,
            pointRadius: 5,
            pointHoverRadius: 7,
            borderWidth: 2,
            tension: 0.25,
          },
          ...(reference
            ? [
                {
                  label: reference.label,
                  data: points.map(() => reference.value),
                  borderColor: theme.inkSoft,
                  borderDash: [6, 6],
                  borderWidth: 1.5,
                  pointRadius: 0,
                  pointHoverRadius: 0,
                },
              ]
            : []),
        ],
      }}
      options={{
        ...baseOptions(theme),
        plugins: { ...baseOptions(theme).plugins, legend: { position: "bottom", labels: { color: theme.ink, boxWidth: 14 } } },
        scales: {
          x: axis(theme, { grid: { display: false }, ticks: { color: theme.inkSoft, maxTicksLimit: 6, maxRotation: 0 } }),
          y: axis(theme, { min: 0, max }),
        },
      }}
    />
  );
}

function withAlpha(color: string, alpha: number): string {
  if (!color.startsWith("#")) return color;
  const n = parseInt(color.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

/** Strain profile across the five factor categories (Stress Factors Check). */
export function FactorRadar({ categories }: { categories: { label: string; strain: number }[] }) {
  const theme = useChartTheme();
  if (!theme) return null;
  return (
    <Radar
      role="img"
      aria-label={`Strain by area: ${categories.map((c) => `${c.label} ${c.strain}`).join(", ")}`}
      data={{
        labels: categories.map((c) => c.label),
        datasets: [
          {
            label: "Strain (0–100)",
            data: categories.map((c) => c.strain),
            backgroundColor: withAlpha(theme.accent, 0.2),
            borderColor: theme.ink,
            borderWidth: 2,
            pointBackgroundColor: theme.ink,
            pointRadius: 4,
          },
        ],
      }}
      options={{
        ...baseOptions(theme),
        plugins: { ...baseOptions(theme).plugins, legend: { display: false } },
        scales: {
          r: {
            min: 0,
            max: 100,
            ticks: { stepSize: 25, display: false },
            grid: { color: theme.rule },
            angleLines: { color: theme.rule },
            pointLabels: { color: theme.ink, font: { size: 13, weight: "bold" } },
          },
        },
      }}
    />
  );
}
