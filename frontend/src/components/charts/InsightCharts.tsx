"use client";

import { Bar, Doughnut } from "react-chartjs-2";
import { axis, baseOptions, useChartTheme, type ChartTheme } from "@/lib/chartTheme";
import { formatR } from "@/lib/format";
import type { Insights } from "@/lib/types";
import styles from "./charts.module.css";

const LEVEL_LABELS = ["Level 0", "Level 1", "Level 2"];

export function StressLevelsChart({ levels }: { levels: Insights["stressLevels"] }) {
  const theme = useChartTheme();
  if (!theme) return null;
  return (
    <Doughnut
      role="img"
      aria-label={levels.map((l) => `${l.label}: ${l.count} records (${l.percent.toFixed(1)}%)`).join(", ")}
      data={{
        labels: levels.map((l) => l.label),
        datasets: [{ data: levels.map((l) => l.count), backgroundColor: theme.levels, borderColor: theme.sheet, borderWidth: 3 }],
      }}
      options={{
        ...baseOptions(theme),
        cutout: "55%",
        plugins: {
          ...baseOptions(theme).plugins,
          legend: { position: "right", labels: { color: theme.ink, boxWidth: 14, padding: 14 } },
          tooltip: {
            ...baseOptions(theme).plugins.tooltip,
            callbacks: { label: (ctx) => `${ctx.label}: ${ctx.raw} records (${levels[ctx.dataIndex].percent.toFixed(1)}%)` },
          },
        },
      }}
    />
  );
}

export function CorrelationChart({ rows }: { rows: Insights["correlations"]["withStress"] }) {
  const theme = useChartTheme();
  if (!theme) return null;
  return (
    <Bar
      role="img"
      aria-label={`Correlation with stress level: ${rows.map((r) => `${r.label} ${formatR(r.r)}`).join(", ")}`}
      data={{
        labels: rows.map((r) => r.label),
        datasets: [
          {
            label: "Correlation with stress level (r)",
            data: rows.map((r) => r.r),
            backgroundColor: rows.map((r) => (r.r > 0 ? theme.rPositive : theme.rNegative)),
            borderRadius: 4,
            barThickness: 16,
          },
        ],
      }}
      options={{
        ...baseOptions(theme),
        indexAxis: "y" as const,
        plugins: {
          ...baseOptions(theme).plugins,
          legend: { display: false },
          tooltip: {
            ...baseOptions(theme).plugins.tooltip,
            callbacks: {
              label: (ctx) => {
                const row = rows[ctx.dataIndex];
                return `r = ${formatR(row.r)}: ${row.strength}, ${row.direction}`;
              },
            },
          },
        },
        scales: {
          x: axis(theme, { min: -1, max: 1, ticks: { color: theme.inkSoft, stepSize: 0.25 } }),
          y: axis(theme, { grid: { display: false }, ticks: { color: theme.ink, font: { size: 12 } } }),
        },
      }}
    />
  );
}

// ---- Heatmap (HTML table, so every value is readable without a canvas) ----

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  const full = clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean;
  const n = parseInt(full.slice(0, 6), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function mix(a: string, b: string, t: number): [number, number, number] {
  const [r1, g1, b1] = hexToRgb(a);
  const [r2, g2, b2] = hexToRgb(b);
  return [Math.round(r1 + (r2 - r1) * t), Math.round(g1 + (g2 - g1) * t), Math.round(b1 + (b2 - b1) * t)];
}

function luminance([r, g, b]: [number, number, number]): number {
  const channel = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

const contrast = (a: number, b: number) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
const LIGHT_TEXT = 1; // luminance of #ffffff
const DARK_TEXT = luminance([20, 32, 74]); // #14204a

/**
 * Cell colour shows the strength of r; the text colour is whichever of white or dark
 * ink contrasts more. If neither reaches WCAG AA (4.5:1), the cell colour is softened
 * until one does, so every number stays readable in light and dark mode.
 */
function cellStyle(theme: ChartTheme, r: number) {
  let intensity = Math.min(1, Math.abs(r));
  for (let attempt = 0; attempt < 12; attempt += 1) {
    const rgb = mix(theme.sheet, r >= 0 ? theme.rPositive : theme.rNegative, intensity);
    const lum = luminance(rgb);
    const light = contrast(LIGHT_TEXT, lum);
    const dark = contrast(DARK_TEXT, lum);
    if (Math.max(light, dark) >= 4.6 || attempt === 11) {
      return { background: `rgb(${rgb.join(",")})`, color: light >= dark ? "#ffffff" : "#14204a" };
    }
    intensity *= 0.88;
  }
  return {};
}

export function Heatmap({ names, labels, matrix }: { names: string[]; labels: Record<string, string>; matrix: number[][] }) {
  const theme = useChartTheme();
  if (!theme) return null;
  const negative = mix(theme.sheet, theme.rNegative, 1);
  const positive = mix(theme.sheet, theme.rPositive, 1);
  return (
    <>
      <div className={styles.heatmapWrap} tabIndex={0} role="region" aria-label="Correlation heatmap (scrolls sideways on small screens)">
        <table className={styles.heatmap}>
          <caption className="visually-hidden">Pearson correlations between variables</caption>
          <thead>
            <tr>
              <td />
              {names.map((name) => (
                <th key={name} scope="col">
                  {labels[name] ?? name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {names.map((row, i) => (
              <tr key={row}>
                <th scope="row">{labels[row] ?? row}</th>
                {matrix[i].map((value, j) => (
                  <td key={names[j]} style={cellStyle(theme, value)} title={`${labels[row]} × ${labels[names[j]]}: r = ${formatR(value)}`}>
                    {formatR(value)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className={styles.legendScale} aria-hidden="true">
        <span>−1 (opposite directions)</span>
        <span
          className={styles.legendGradient}
          style={{ background: `linear-gradient(90deg, rgb(${negative.join(",")}), ${theme.sheet}, rgb(${positive.join(",")}))` }}
        />
        <span>+1 (same direction)</span>
      </div>
    </>
  );
}

export function MeansByLevelChart({ rows }: { rows: Insights["meansByLevel"] }) {
  const theme = useChartTheme();
  if (!theme) return null;
  return (
    <Bar
      role="img"
      aria-label={rows
        .map((r) => `${r.label}: ${r.normalised.map((n, i) => `${LEVEL_LABELS[i]} ${n}%`).join(", ")}`)
        .join("; ")}
      data={{
        labels: rows.map((r) => r.label),
        datasets: [0, 1, 2].map((level) => ({
          label: LEVEL_LABELS[level],
          data: rows.map((r) => r.normalised[level]),
          backgroundColor: theme.levels[level],
          borderRadius: 3,
          barPercentage: 0.85,
          categoryPercentage: 0.75,
        })),
      }}
      options={{
        ...baseOptions(theme),
        indexAxis: "y" as const,
        plugins: {
          ...baseOptions(theme).plugins,
          legend: { position: "top", align: "end", labels: { color: theme.ink, boxWidth: 14 } },
          tooltip: {
            ...baseOptions(theme).plugins.tooltip,
            callbacks: {
              label: (ctx) => {
                const row = rows[ctx.dataIndex];
                return `${ctx.dataset.label}: average ${row.means[ctx.datasetIndex].toFixed(2)} on a ${row.min}–${row.max} scale (${row.normalised[ctx.datasetIndex]}%)`;
              },
            },
          },
        },
        scales: {
          x: axis(theme, { min: 0, max: 100, ticks: { color: theme.inkSoft, callback: (v: number | string) => `${v}%` } }),
          y: axis(theme, { grid: { display: false }, ticks: { color: theme.ink } }),
        },
      }}
    />
  );
}

export function ExplorerChart({ entry }: { entry: Insights["explorer"][string] }) {
  const theme = useChartTheme();
  if (!theme) return null;
  const rows = entry.values
    .map((value, i) => ({ value, count: entry.counts[i], shares: entry.levelShares[i] }))
    .filter((row) => row.shares !== null) as { value: number; count: number; shares: number[] }[];
  return (
    <Bar
      role="img"
      aria-label={rows
        .map((r) => `${entry.label} ${r.value} (${r.count} records): ${r.shares.map((s, i) => `${LEVEL_LABELS[i]} ${s}%`).join(", ")}`)
        .join("; ")}
      data={{
        labels: rows.map((r) => `${r.value}  (n=${r.count})`),
        datasets: [0, 1, 2].map((level) => ({
          label: LEVEL_LABELS[level],
          data: rows.map((r) => r.shares[level]),
          backgroundColor: theme.levels[level],
          borderColor: theme.sheet,
          borderWidth: 1,
        })),
      }}
      options={{
        ...baseOptions(theme),
        indexAxis: "y" as const,
        plugins: {
          ...baseOptions(theme).plugins,
          legend: { position: "top", align: "end", labels: { color: theme.ink, boxWidth: 14 } },
          tooltip: {
            ...baseOptions(theme).plugins.tooltip,
            callbacks: { label: (ctx) => `${ctx.dataset.label}: ${ctx.raw}% of records` },
          },
        },
        scales: {
          x: axis(theme, { stacked: true, min: 0, max: 100, ticks: { color: theme.inkSoft, callback: (v: number | string) => `${v}%` } }),
          y: axis(theme, {
            stacked: true,
            grid: { display: false },
            ticks: { color: theme.ink },
            title: { display: true, text: `${entry.label} (value as encoded)`, color: theme.inkSoft },
          }),
        },
      }}
    />
  );
}

export function CategoryStrengthChart({ rows }: { rows: Insights["categorySummary"] }) {
  const theme = useChartTheme();
  if (!theme) return null;
  return (
    <Bar
      role="img"
      aria-label={rows.map((r) => `${r.label}: average |r| ${r.meanAbsR.toFixed(2)}`).join(", ")}
      data={{
        labels: rows.map((r) => r.label),
        datasets: [{ label: "Average |r|", data: rows.map((r) => r.meanAbsR), backgroundColor: theme.ink, borderRadius: 4, barThickness: 22 }],
      }}
      options={{
        ...baseOptions(theme),
        indexAxis: "y" as const,
        plugins: {
          ...baseOptions(theme).plugins,
          legend: { display: false },
          tooltip: {
            ...baseOptions(theme).plugins.tooltip,
            callbacks: {
              label: (ctx) => {
                const row = rows[ctx.dataIndex];
                return `Average |r| ${row.meanAbsR.toFixed(2)}; strongest: ${row.strongestLabel} (${formatR(row.strongestR)})`;
              },
            },
          },
        },
        scales: {
          x: axis(theme, { min: 0, max: 1 }),
          y: axis(theme, { grid: { display: false }, ticks: { color: theme.ink } }),
        },
      }}
    />
  );
}
