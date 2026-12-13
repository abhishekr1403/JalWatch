import { Link } from "react-router-dom"
import { ArrowRight, ArrowUpRight, CalendarDays, Database, Droplets, GitBranch, Layers, ShieldCheck } from "lucide-react"

const pipeline = [
  { number: "01", title: "Observe", detail: "Groundwater telemetry and manual reference measurements, with historical gridded precipitation.", icon: Database },
  { number: "02", title: "Validate", detail: "Screen sensor codes and implausible readings; harmonize supported depth conventions and aggregate daily.", icon: ShieldCheck },
  { number: "03", title: "Engineer", detail: "22 features combine recent groundwater history, rainfall, seasonal references and station context.", icon: Layers },
  { number: "04", title: "Classify", detail: "The calibrated hybrid estimates relative seasonal risk for days 8–14 after the observation origin.", icon: GitBranch },
]
const periods = [
  { period: "2021–2022", title: "Initial reference", detail: "Historical station-month seasonal thresholds for 2023 training." },
  { period: "2021–2023", title: "Expanded reference", detail: "Earlier observations establish thresholds for 2024 training." },
  { period: "2023–2024", title: "Supervised training", detail: "40,952 labeled samples; time-ordered cross-validation." },
  { period: "2025", title: "Validation & calibration", detail: "Candidate comparison and a separate reserved calibration subset." },
  { period: "2026", title: "Held-out evaluation", detail: "Frozen model scored on 19,264 station-date samples." },
]
const classes = [
  { name: "Normal", band: "Lower seasonal depth band", text: "Depth is in the lower band of the local historical seasonal distribution.", color: "var(--risk-normal)" },
  { name: "Moderate", band: "Between seasonal thresholds", text: "Depth is elevated relative to the station’s seasonal distribution.", color: "var(--risk-moderate)" },
  { name: "High", band: "Upper seasonal depth band", text: "Depth is in the highest relative seasonal risk band.", color: "var(--risk-high)" },
]
const metrics = [
  { label: "Test accuracy", value: "81.17%" },
  { label: "Macro F1", value: "0.725" },
  { label: "Balanced accuracy", value: "0.736" },
  { label: "High-risk recall", value: "0.792" },
]
const classMetrics = [
  { name: "Normal", f1: 0.89, support: "12,054", tone: "var(--risk-normal)" },
  { name: "Moderate", f1: 0.49, support: "2,397", tone: "var(--risk-moderate)" },
  { name: "High", f1: 0.79, support: "4,813", tone: "var(--risk-high)" },
]

function SectionHeading({ number, id, title, description }: { number: string; id: string; title: string; description?: string }) {
  return (
    <div className="jw-about-section-heading">
      <span className="jw-about-number font-medium tabular-nums text-muted-foreground" aria-hidden="true">{number}</span>
      <div>
        <h2 id={id} className="font-heading text-2xl font-medium tracking-tight sm:text-3xl">{title}</h2>
        {description && <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground sm:text-base">{description}</p>}
      </div>
    </div>
  )
}

function ScoreBar({ label, value, tone, note }: { label: string; value: number; tone: string; note?: string }) {
  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-sm">
        <span className="font-medium">{label}</span>
        <span className="flex items-baseline gap-2"><strong className="tabular-nums font-semibold">{value.toFixed(3).replace(/0$/, "")}</strong>{note && <span className="text-xs text-muted-foreground">{note}</span>}</span>
      </div>
      <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-muted" aria-hidden="true"><div className="h-full rounded-full" style={{ width: `${value * 100}%`, background: tone }} /></div>
    </div>
  )
}

export default function AboutPage() {
  return (
    <main className="jw-about-page min-w-0 text-foreground">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 md:px-12 md:py-20">
        <header>
          <p className="jw-about-eyebrow text-xs font-medium uppercase text-muted-foreground">JalWatch / The project</p>
          <div className="mt-4 grid items-end gap-5 lg:grid-cols-[1.15fr_1fr] lg:gap-14">
            <h1 className="font-heading max-w-3xl text-4xl font-medium leading-tight tracking-tight sm:text-5xl md:text-6xl">From observations to groundwater intelligence.</h1>
            <p className="max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">JalWatch is an experimental machine learning project for understanding relative groundwater risk at monitored stations in Keralam, India. Built to turn historical observations into interpretable short-term forecasts.</p>
          </div>
          <div className="jw-about-summary mt-9 grid grid-cols-2 overflow-hidden rounded-2xl border border-border bg-card md:grid-cols-4">
            {[
              { value: "40,952", label: "Labeled training samples" },
              { value: "22", label: "Model features" },
              { value: "14 days", label: "Forecast horizon" },
              { value: "100", label: "Stations in held-out test" },
            ].map(item => <div key={item.label} className="min-w-0 p-4 sm:p-5"><p className="font-heading text-2xl font-semibold tracking-tight tabular-nums sm:text-3xl">{item.value}</p><p className="mt-2 text-xs leading-snug text-muted-foreground sm:text-sm">{item.label}</p></div>)}
          </div>
        </header>

        <section aria-labelledby="methodology" className="jw-about-section mt-12 border-t border-border pt-8">
          <SectionHeading number="01" id="methodology" title="How the forecast is made" description="A reproducible path from observed data to a three-class risk forecast." />
          <ol className="jw-method-flow mt-7 grid gap-0 overflow-hidden rounded-2xl border border-border bg-card sm:grid-cols-2 lg:grid-cols-4">
            {pipeline.map(({ number, title, detail, icon: Icon }, index) => (
              <li key={number} className="relative min-w-0 p-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="jw-about-icon grid size-11 shrink-0 place-items-center rounded-full border border-border bg-muted"><Icon size={20} aria-hidden="true"/></span>
                  <span className="text-xs font-medium tabular-nums text-muted-foreground">{number}</span>
                </div>
                <h3 className="font-heading mt-5 text-lg font-semibold">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{detail}</p>
                {index < pipeline.length - 1 && <ArrowRight className="jw-method-arrow absolute -right-2 top-8 z-10 hidden lg:block" size={17} aria-hidden="true"/>}
              </li>
            ))}
          </ol>
          <p className="mt-4 text-xs leading-relaxed text-muted-foreground">Only supported, quality-screened observations are used. Missing observations are not represented as zero groundwater depth or rainfall.</p>
        </section>

        <section aria-labelledby="hybrid" className="jw-about-section mt-12 border-t border-border pt-8">
          <SectionHeading number="02" id="hybrid" title="The hybrid model" description="The final candidate combines learned patterns with a strong persistence benchmark." />
          <div className="mt-7 grid gap-5 lg:grid-cols-[1fr_1fr]">
            <div className="jw-panel rounded-2xl border border-border bg-card p-5 sm:p-6">
              <h3 className="font-heading text-lg font-semibold">Model contribution</h3>
              <div className="jw-hybrid-bar mt-5 flex h-12 overflow-hidden rounded-lg" aria-hidden="true">
                <div style={{width:"75%"}} className="grid place-items-center bg-primary text-sm font-semibold text-primary-foreground">75%</div>
                <div style={{width:"25%"}} className="jw-persistence-fill grid place-items-center text-sm font-semibold">25%</div>
              </div>
              <dl className="mt-5 space-y-4">
                <div><dt className="flex items-center gap-2 text-sm font-semibold"><span className="size-2.5 rounded-sm bg-primary" aria-hidden="true"/> Histogram Gradient Boosting · 75%</dt><dd className="mt-1 text-sm leading-relaxed text-muted-foreground">Learns nonlinear relationships in the engineered historical features.</dd></div>
                <div><dt className="flex items-center gap-2 text-sm font-semibold"><span className="jw-persistence-fill size-2.5 rounded-sm" aria-hidden="true"/> Persistence · 25%</dt><dd className="mt-1 text-sm leading-relaxed text-muted-foreground">Uses the tendency of groundwater conditions to change gradually.</dd></div>
              </dl>
              <p className="mt-5 border-t border-border pt-4 text-xs leading-relaxed text-muted-foreground">These are blending weights, not class probabilities. Temperature scaling was fitted on a reserved calibration subset.</p>
            </div>
            <div className="jw-panel rounded-2xl border border-border bg-card p-5 sm:p-6">
              <div className="flex items-center gap-2"><CalendarDays size={19} aria-hidden="true"/><h3 className="font-heading text-lg font-semibold">Time-ordered development</h3></div>
              <ol className="jw-about-timeline mt-5">
                {periods.map(item => <li key={item.title} className="relative pb-4 pl-5 last:pb-0"><span className="jw-timeline-dot" aria-hidden="true"/><p className="text-xs font-medium tabular-nums text-muted-foreground">{item.period}</p><p className="mt-1 text-sm font-semibold">{item.title}</p><p className="mt-1 text-xs leading-relaxed text-muted-foreground">{item.detail}</p></li>)}
              </ol>
            </div>
          </div>
          <p className="mt-4 text-sm leading-relaxed text-muted-foreground">MLflow tracked candidate experiments and hyperparameter searches. The model was frozen before final test evaluation; the test set was not used to select the candidate.</p>
        </section>

        <section aria-labelledby="classes" className="jw-about-section mt-12 border-t border-border pt-8">
          <SectionHeading number="03" id="classes" title="What the classes mean" description="A relative seasonal classification rather than a direct prediction of water volume or depth in metres." />
          <div className="jw-panel mt-7 overflow-hidden rounded-2xl border border-border bg-card p-5 sm:p-6">
            <p className="flex items-start gap-2 text-sm leading-relaxed text-muted-foreground"><Droplets size={18} className="mt-0.5 shrink-0 text-[var(--risk-normal)]" aria-hidden="true"/> Groundwater depth over days 8–14 is compared with historical station-month reference thresholds. The 70th and 90th percentiles define the seasonal risk bands.</p>
            <div className="jw-threshold-bar mt-6 flex h-3 overflow-hidden rounded-full" aria-hidden="true">
              <span style={{width:"70%", background:"var(--risk-normal)"}}/>
              <span style={{width:"20%", background:"var(--risk-moderate)"}}/>
              <span style={{width:"10%", background:"var(--risk-high)"}}/>
            </div>
            <div className="relative mt-2 h-5 text-xs tabular-nums text-muted-foreground" aria-hidden="true">
              <span className="absolute left-0">0</span><span className="absolute left-[70%] -translate-x-1/2">P70</span><span className="absolute left-[90%] -translate-x-1/2">P90</span><span className="absolute right-0 hidden sm:block">100</span>
            </div>
            <dl className="mt-5 grid gap-5 sm:grid-cols-3">
              {classes.map(item => <div key={item.name} className="min-w-0 border-t border-border pt-4"><dt className="font-heading text-xl font-semibold" style={{color:item.color}}>{item.name}</dt><dd className="mt-1 text-xs font-medium">{item.band}</dd><dd className="mt-2 text-sm leading-relaxed text-muted-foreground">{item.text}</dd></div>)}
            </dl>
            <p className="mt-5 text-xs leading-relaxed text-muted-foreground">The band diagram illustrates reference percentile boundaries, not predicted class probabilities or the actual distribution of test labels. Higher depth generally means groundwater is deeper below the surface.</p>
          </div>
        </section>

        <section aria-labelledby="evaluation" className="jw-about-section mt-12 border-t border-border pt-8">
          <SectionHeading number="04" id="evaluation" title="Model evaluation" description="The frozen model was evaluated on 19,264 held-out 2026 station-date samples across 100 stations in 13 districts." />
          <dl className="jw-about-summary mt-7 grid grid-cols-2 overflow-hidden rounded-2xl border border-border bg-card md:grid-cols-4">
            {metrics.map(metric => <div key={metric.label} className="min-w-0 p-4 sm:p-5"><dt className="text-xs leading-snug text-muted-foreground sm:text-sm">{metric.label}</dt><dd className="font-heading mt-2 text-2xl font-semibold tracking-tight tabular-nums sm:text-3xl">{metric.value}</dd></div>)}
          </dl>
          <div className="mt-5 grid gap-5 lg:grid-cols-2">
            <div className="jw-panel rounded-2xl border border-border bg-card p-5 sm:p-6">
              <h3 className="font-heading text-lg font-semibold">Macro F1 against the baseline</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Same held-out test dataset, scale 0–1.</p>
              <div className="mt-6 space-y-5">
                <ScoreBar label="Hybrid candidate" value={0.725} tone="var(--risk-normal)" />
                <ScoreBar label="Persistence baseline" value={0.704} tone="var(--jw-about-baseline)" />
              </div>
              <p className="mt-5 border-t border-border pt-4 text-sm leading-relaxed text-muted-foreground">A modest +0.021 macro F1 improvement. Persistence remains a strong benchmark.</p>
            </div>
            <div className="jw-panel rounded-2xl border border-border bg-card p-5 sm:p-6">
              <h3 className="font-heading text-lg font-semibold">Class-wise test F1</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Approximate rounded scores; support is the number of actual test samples.</p>
              <div className="mt-5 space-y-4">
                {classMetrics.map(item => <ScoreBar key={item.name} label={item.name} value={item.f1} tone={item.tone} note={`n = ${item.support}`} />)}
              </div>
              <p className="mt-5 border-t border-border pt-4 text-sm leading-relaxed text-muted-foreground">Moderate risk is the hardest class to predict. Test metrics describe historical evaluation, not guaranteed future performance.</p>
            </div>
          </div>
        </section>

        <section aria-labelledby="sources" className="jw-about-section mt-12 border-t border-border pt-8">
          <SectionHeading number="05" id="sources" title="Data sources & architecture" description="Groundwater telemetry, historical rainfall and a reproducible Python machine learning pipeline." />
          <div className="mt-7 grid gap-5 lg:grid-cols-2">
            <div className="rounded-2xl border border-border bg-card p-5 sm:p-6">
              <h3 className="font-heading text-lg font-semibold">Data provenance</h3>
              <ul className="mt-4 divide-y divide-border">
                <li className="pb-4"><a href="https://nwdp.nwic.gov.in/" target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 font-medium underline underline-offset-4">National Water Data Portal <ArrowUpRight size={15} aria-hidden="true"/></a><p className="mt-2 text-sm leading-relaxed text-muted-foreground">Keralam Ground Water Department telemetry and manual reference observations.</p></li>
                <li className="pt-4"><a href="https://open-meteo.com/" target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 font-medium underline underline-offset-4">Open-Meteo <ArrowUpRight size={15} aria-hidden="true"/></a><p className="mt-2 text-sm leading-relaxed text-muted-foreground">Historical gridded precipitation data.</p></li>
              </ul>
            </div>
            <div className="rounded-2xl border border-border bg-card p-5 sm:p-6">
              <h3 className="font-heading text-lg font-semibold">Product architecture</h3>
              <ol className="mt-4 grid gap-2">
                {["React + TypeScript · Station selection", "FastAPI + Pydantic · Validation and features", "Scikit-learn hybrid · Frozen model inference", "React · Risk classes, scores and observation dates"].map((step, i) => <li key={step} className="min-w-0 flex items-center gap-2 rounded-lg border border-border bg-background p-3 text-sm"><span className="shrink-0 text-xs font-medium tabular-nums text-muted-foreground">{String(i + 1).padStart(2, "0")}</span>{step}</li>)}
              </ol>
              <a href="https://github.com/abhishekr1403/JalWatch" target="_blank" rel="noreferrer" className="mt-4 inline-flex items-center gap-2 text-sm font-medium underline underline-offset-4">Project repository <ArrowUpRight size={15} aria-hidden="true"/></a>
            </div>
          </div>
        </section>

        <section aria-labelledby="limitations" className="jw-about-section mt-12 border-t border-border pt-8">
          <SectionHeading number="06" id="limitations" title="Limitations and responsible use" />
          <div className="jw-about-limitations mt-7 rounded-2xl border border-border bg-card p-5 sm:p-6">
            <ul className="grid gap-x-10 gap-y-4 text-sm leading-relaxed text-muted-foreground md:grid-cols-2">
              {[
                "Forecasts cover supported stations only and require sufficiently recent, quality-screened observations. The 100 evaluated stations do not imply 100 live forecasts.",
                "The forecast horizon is fixed; JalWatch does not predict for arbitrary future dates or years.",
                "Model scores are imperfectly calibrated, not guarantees of water availability or estimates of usable water volume.",
                "JalWatch is an experimental awareness tool, not an official groundwater availability, safety or drought assessment.",
              ].map(text => <li key={text} className="relative pl-5"><span aria-hidden="true" className="absolute left-0 top-[.5rem] size-2 rounded-full bg-primary"/>{text}</li>)}
            </ul>
          </div>
        </section>
        <div className="mt-10 flex flex-wrap gap-3 border-t border-border pt-7">
          <Link to="/forecast" className="inline-flex min-h-11 items-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-medium text-primary-foreground">Explore forecasts <ArrowRight size={16} aria-hidden="true"/></Link>
          <Link to="/stations" className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border px-6 py-3 text-sm font-medium hover:bg-muted">Explore stations <ArrowRight size={16} aria-hidden="true"/></Link>
        </div>
      </div>
    </main>
  )
}
