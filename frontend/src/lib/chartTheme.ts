"use client";

import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Filler,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  RadialLinearScale,
  Tooltip,
} from "chart.js";
import { useEffect, useState } from "react";

ChartJS.register(CategoryScale, LinearScale, RadialLinearScale, PointElement, LineElement, BarElement, ArcElement, Tooltip, Legend, Filler);

export interface ChartTheme {
  ink: string;
  inkSoft: string;
  rule: string;
  sheet: string;
  accent: string;
  levels: [string, string, string];
  rPositive: string;
  rNegative: string;
  mood: string[];
  font: string;
}

function readTheme(): ChartTheme {
  const style = getComputedStyle(document.documentElement);
  const v = (name: string) => style.getPropertyValue(name).trim();
  return {
    ink: v("--ink"),
    inkSoft: v("--ink-soft"),
    rule: v("--rule"),
    sheet: v("--sheet"),
    accent: v("--accent"),
    levels: [v("--level-0"), v("--level-1"), v("--level-2")],
    rPositive: v("--r-positive"),
    rNegative: v("--r-negative"),
    mood: [v("--mood-1"), v("--mood-2"), v("--mood-3"), v("--mood-4"), v("--mood-5")],
    font: v("--font-sans"),
  };
}

/** Chart colours come from the CSS tokens, so charts follow light and dark mode. */
export function useChartTheme(): ChartTheme | null {
  const [theme, setTheme] = useState<ChartTheme | null>(null);
  useEffect(() => {
    const update = () => {
      const next = readTheme();
      ChartJS.defaults.font.family = next.font;
      ChartJS.defaults.color = next.inkSoft;
      setTheme(next);
    };
    update();
    const query = window.matchMedia("(prefers-color-scheme: dark)");
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return theme;
}

/** Shared axis/tooltip styling for every chart. */
export function baseOptions(theme: ChartTheme) {
  return {
    responsive: true,
    maintainAspectRatio: false,
    animation: { duration: 400 },
    plugins: {
      legend: { labels: { color: theme.ink, boxWidth: 14, boxHeight: 14, font: { size: 13 } } },
      tooltip: {
        backgroundColor: theme.ink,
        titleColor: theme.sheet,
        bodyColor: theme.sheet,
        padding: 10,
        cornerRadius: 6,
        displayColors: true,
      },
    },
  };
}

export function axis(theme: ChartTheme, extra: Record<string, unknown> = {}) {
  return {
    grid: { color: theme.rule },
    border: { color: theme.rule },
    ticks: { color: theme.inkSoft, font: { size: 12 } },
    ...extra,
  };
}
