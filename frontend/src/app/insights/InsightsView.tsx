"use client";

import { useEffect, useMemo, useState } from "react";
import { ChartFrame, DataTable } from "@/components/charts/ChartFrame";
import {
  CategoryStrengthChart,
  CorrelationChart,
  ExplorerChart,
  Heatmap,
  MeansByLevelChart,
  StressLevelsChart,
} from "@/components/charts/LazyCharts";
import { ErrorState, Loading, Segmented } from "@/components/ui/Basics";
import { useApi } from "@/lib/hooks";
import { formatDate, formatR } from "@/lib/format";
import type { Insights } from "@/lib/types";
import styles from "./insights.module.css";

export function InsightsView({ initial = null }: { initial?: Insights | null }) {
  const fetched = useApi<Insights>(initial ? null : "/insights");
  const data = initial ?? fetched.data;
  const { error, loading, reload } = fetched;
  useEffect(() => {
    try {
      localStorage.setItem("ms-visited-insights", "1");
    } catch {
      /* private mode: the checklist just won't tick this off */
    }
  }, []);
  const [corrCategory, setCorrCategory] = useState("all");
  const [heatmapSet, setHeatmapSet] = useState<"key" | "all">("key");
  const [meansCategory, setMeansCategory] = useState("physiological");
  const [explorerVar, setExplorerVar] = useState("sleep_quality");

  const labels = useMemo(() => {
    const map: Record<string, string> = { stress_level: "Stress level" };
    data?.variables.forEach((v) => (map[v.name] = v.label));
    return map;
  }, [data]);

  if (loading && !data) return <div className="page"><Loading label="Loading dataset insights…" /></div>;
  if (error || !data) {
    return (
      <div className="page">
        <ErrorState message={error?.message ?? "Couldn't load the insights."} onRetry={reload} />
      </div>
    );
  }

  const categoryOptions = [{ value: "all", label: "All" }, ...data.categories.map((c) => ({ value: c.key, label: c.label }))];
  const corrRows = data.correlations.withStress.filter((r) => corrCategory === "all" || r.category === corrCategory);
  const meansRows = data.meansByLevel.filter((r) => r.category === meansCategory);
  const heatNames = heatmapSet === "key" ? data.correlations.keyVariables : data.correlations.allVariables;
  const heatMatrix = heatmapSet === "key" ? data.correlations.keyMatrix : data.correlations.fullMatrix;
  const explorer = data.explorer[explorerVar];
  const total = data.meta.rows.toLocaleString("en-IN");

  return (
    <div className="page">
      <div className="pageGrid">
        <Contents />
        <div className="stack-lg">
        <header className={`${styles.hero} sheet-grid`}>
          <span className={styles.publicBadge}>Public dataset, not your personal data</span>
          <h1>What {total} students&apos; answers show</h1>
          <p>
            Patterns from the {data.meta.datasetName}: {data.meta.featureCount} psychological, physical, academic, social and
            environmental factors, each compared with a stress level the dataset records as 0, 1 or 2. Everything here
            describes the dataset as a whole. It can&apos;t tell you anything about your own stress.
          </p>
          <ul className={styles.facts}>
            <li>
              <strong>{total}</strong> records
            </li>
            <li>
              <strong>{data.meta.featureCount}</strong> factors
            </li>
            <li>
              Source: <strong>{data.meta.platform}</strong>, {data.meta.owner}
            </li>
            <li>
              Licence: <strong>{data.meta.licence}</strong>
            </li>
            <li>Analysed {formatDate(data.meta.generatedAt)}</li>
          </ul>
        </header>

        <section id="findings" aria-labelledby="findings-title">
          <h2 id="findings-title">Key findings</h2>
          <ul className={styles.findings}>
            {data.findings.map((finding) => (
              <li key={finding.id}>
                <h3>{finding.title}</h3>
                <p>{finding.body}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="sheet">
          <ChartFrame
            id="levels"
            title="How the records split across stress levels"
            description="Each record carries a stress level coded 0, 1 or 2. The three groups are close to equal in size."
            howToRead="Each slice is one stress level. Level 0 is the lowest and Level 2 the highest, as the dataset codes them."
            caveat="MindScope keeps the dataset's own codes (Level 0–2) rather than inventing clinical labels."
            height={260}
            table={
              <DataTable
                head={["Level", "Records", "Share"]}
                rows={data.stressLevels.map((l) => [l.label, l.count, `${l.percent.toFixed(1)}%`])}
                numeric={[1, 2]}
              />
            }
          >
            <StressLevelsChart levels={data.stressLevels} />
          </ChartFrame>
        </section>

        <section className="sheet">
          <ChartFrame
            id="correlations"
            title="How each factor moves with stress level"
            description="Correlation (r) runs from −1 to +1. Gold bars rose with stress level; blue bars were higher at lower stress levels."
            howToRead="Longer bars mean a factor and stress level moved together more consistently. Around ±0.7 is a strong association."
            caveat="Correlation is not causation: a factor that moves with stress doesn't necessarily cause it."
            height={Math.max(220, corrRows.length * 28 + 50)}
            table={
              <DataTable
                head={["Factor", "Category", "r", "Strength"]}
                rows={corrRows.map((r) => [r.label, r.category, formatR(r.r), r.strength])}
                numeric={[2]}
              />
            }
          >
            <CorrelationChart rows={corrRows} />
          </ChartFrame>
          <div className={styles.controls}>
            <Segmented label="Filter factors by category" options={categoryOptions} value={corrCategory} onChange={setCorrCategory} />
          </div>
        </section>

        <section className="sheet">
          <ChartFrame
            id="heatmap"
            title="How the factors relate to each other"
            description="Each cell is the correlation between two variables. Many factors move together, not just with stress."
            howToRead="Gold cells moved in the same direction; blue cells in opposite directions. Darker means stronger."
            caveat="Strong links between factors mean their individual effects can't be separated with this data."
            height="auto"
          >
            <Heatmap names={heatNames} labels={labels} matrix={heatMatrix} />
          </ChartFrame>
          <div className={styles.controls}>
            <Segmented
              label="Variables shown in the heatmap"
              options={[
                { value: "key", label: "7 key variables" },
                { value: "all", label: "All 21 variables" },
              ]}
              value={heatmapSet}
              onChange={setHeatmapSet}
            />
          </div>
        </section>

        <section className="sheet">
          <ChartFrame
            id="means"
            title="Average factor values at each stress level"
            description="Factors use different scales (0–1, 0–5, 0–30), so each average is shown as a percentage of that factor's range."
            howToRead="Compare the three bars for one factor. A big gap between Level 0 and Level 2 means the groups differed a lot. Hover for raw averages."
            caveat="Not every factor rises in a straight line: blood pressure is lowest at Level 1, not Level 0."
            height={Math.max(260, meansRows.length * 70 + 60)}
            table={
              <DataTable
                head={["Factor", "Scale", "Level 0", "Level 1", "Level 2"]}
                rows={meansRows.map((r) => [r.label, `${r.min}–${r.max}`, ...r.means.map((m) => m.toFixed(2))])}
                numeric={[2, 3, 4]}
              />
            }
          >
            <MeansByLevelChart rows={meansRows} />
          </ChartFrame>
          <div className={styles.controls}>
            <Segmented label="Category" options={categoryOptions.slice(1)} value={meansCategory} onChange={setMeansCategory} />
          </div>
        </section>

        <section className="sheet">
          <ChartFrame
            id="explorer"
            title={`Explore one factor: ${explorer.label.toLowerCase()}`}
            description="For each value of the factor, the share of records at each stress level."
            howToRead="Each bar adds up to 100%. If the dark segment grows as you move between values, higher stress levels were more common there. n is the number of records with that value."
            caveat="Values are the dataset's own codes; their exact wording isn't documented."
            height={Math.max(220, explorer.values.length * 42 + 70)}
            table={
              <DataTable
                head={["Value", "Records", "Level 0", "Level 1", "Level 2"]}
                rows={explorer.values.map((value, i) => [
                  value,
                  explorer.counts[i],
                  ...(explorer.levelShares[i] ?? [null, null, null]).map((s) => (s === null ? "–" : `${s}%`)),
                ])}
                numeric={[1, 2, 3, 4]}
              />
            }
          >
            <ExplorerChart entry={explorer} />
          </ChartFrame>
          <div className={styles.controls}>
            <label htmlFor="explorer-var" className="small" style={{ fontWeight: 700 }}>
              Factor
            </label>
            <select
              id="explorer-var"
              className={`select ${styles.selectInline}`}
              value={explorerVar}
              onChange={(event) => setExplorerVar(event.target.value)}
            >
              {data.variables.map((v) => (
                <option key={v.name} value={v.name}>
                  {v.label}
                </option>
              ))}
            </select>
          </div>
        </section>

        <section className="sheet">
          <ChartFrame
            id="categories"
            title="Which categories are most closely linked to stress"
            description="The average strength of association (|r|) of the factors in each category."
            howToRead="Higher bars mean the factors in that category moved with stress level more consistently overall."
            caveat="Categories have four factors each, so one very strong or weak factor can shift the average."
            height={260}
            table={
              <DataTable
                head={["Category", "Average |r|", "Strongest factor", "r"]}
                rows={data.categorySummary.map((c) => [c.label, c.meanAbsR.toFixed(2), c.strongestLabel, formatR(c.strongestR)])}
                numeric={[1, 3]}
              />
            }
          >
            <CategoryStrengthChart rows={data.categorySummary} />
          </ChartFrame>
        </section>

        <section id="limits" aria-labelledby="limits-title" className="notice notice-dataset">
          <h2 id="limits-title">Limitations</h2>
          <ul>
            {data.limitations.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>

        <section id="dictionary" aria-labelledby="dictionary-title">
          <h2 id="dictionary-title">Data dictionary</h2>
          <p className="muted">Ranges are the values observed in the file. r is the Pearson correlation with stress level.</p>
          <DataTable
            label="Data dictionary"
            head={["Variable", "Category", "Range", "Mean", "r", "Description"]}
            rows={data.variables.map((v) => [v.label, v.category, `${v.min}–${v.max}`, v.mean.toFixed(2), formatR(v.rWithStress), v.description])}
            numeric={[3, 4]}
          />
        </section>

        <section aria-labelledby="about-title">
          <h2 id="about-title">About this analysis</h2>
          <p>
            The data was checked before analysis: {data.validation.checks.filter((c) => c.passed).length} of{" "}
            {data.validation.checks.length} quality checks passed. The numbers are produced by MindScope&apos;s Python pipeline
            (v{data.meta.pipelineVersion}, pandas) and tested against independent recalculations from the raw file.
          </p>
          <details>
            <summary>See the data-quality checks</summary>
            <ul>
              {data.validation.checks.map((check) => (
                <li key={check.id}>
                  {check.passed ? "Passed" : "Failed"}: {check.label} ({check.detail})
                </li>
              ))}
            </ul>
          </details>
          <p className="small muted" style={{ marginTop: "var(--space-4)" }}>
            {data.meta.sourceNote}
          </p>
        </section>
        </div>
      </div>
    </div>
  );
}

const CONTENTS = [
  { id: "findings", label: "Key findings" },
  { id: "levels", label: "Stress levels" },
  { id: "correlations", label: "Factor links" },
  { id: "heatmap", label: "Heatmap" },
  { id: "means", label: "Averages by level" },
  { id: "explorer", label: "Factor explorer" },
  { id: "categories", label: "Categories" },
  { id: "limits", label: "Limitations" },
  { id: "dictionary", label: "Data dictionary" },
];

/** Sticky contents in the notebook margin, highlighting the section being read. */
function Contents() {
  const [active, setActive] = useState("findings");
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (visible) setActive(visible.target.id);
      },
      { rootMargin: "-15% 0px -70% 0px" },
    );
    CONTENTS.forEach(({ id }) => {
      const element = document.getElementById(id);
      if (element) observer.observe(element);
    });
    return () => observer.disconnect();
  }, []);
  return (
    <nav className={styles.toc} aria-label="On this page">
      <p className={styles.tocNote}>Public dataset. Nothing on this page is about you.</p>
      <ol>
        {CONTENTS.map(({ id, label }) => (
          <li key={id}>
            <a href={`#${id}`} aria-current={active === id ? "true" : undefined}>
              {label}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
