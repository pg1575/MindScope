"use client";

/**
 * Chart.js is the heaviest library in the app, so chart components are loaded on demand
 * (code splitting). Pages render their text immediately and the charts stream in,
 * which keeps the main thread free and improves Lighthouse performance.
 */
import dynamic from "next/dynamic";

const placeholder = () => <div className="skeleton" style={{ height: "100%", minHeight: 180 }} aria-hidden="true" />;

export const StressLevelsChart = dynamic(() => import("./InsightCharts").then((m) => m.StressLevelsChart), { ssr: false, loading: placeholder });
export const CorrelationChart = dynamic(() => import("./InsightCharts").then((m) => m.CorrelationChart), { ssr: false, loading: placeholder });
export const Heatmap = dynamic(() => import("./InsightCharts").then((m) => m.Heatmap), { ssr: false, loading: placeholder });
export const MeansByLevelChart = dynamic(() => import("./InsightCharts").then((m) => m.MeansByLevelChart), { ssr: false, loading: placeholder });
export const ExplorerChart = dynamic(() => import("./InsightCharts").then((m) => m.ExplorerChart), { ssr: false, loading: placeholder });
export const CategoryStrengthChart = dynamic(() => import("./InsightCharts").then((m) => m.CategoryStrengthChart), { ssr: false, loading: placeholder });

export const MoodTrendChart = dynamic(() => import("./PersonalCharts").then((m) => m.MoodTrendChart), { ssr: false, loading: placeholder });
export const MoodMixChart = dynamic(() => import("./PersonalCharts").then((m) => m.MoodMixChart), { ssr: false, loading: placeholder });
export const ScoreTrendChart = dynamic(() => import("./PersonalCharts").then((m) => m.ScoreTrendChart), { ssr: false, loading: placeholder });
export const FactorRadar = dynamic(() => import("./PersonalCharts").then((m) => m.FactorRadar), { ssr: false, loading: placeholder });
