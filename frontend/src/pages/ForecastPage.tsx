import { useEffect, useId, useRef, useState, type FormEvent } from "react"
import { motion, useReducedMotion } from "framer-motion"
import { LoadingIndicator } from "@/components/ui/loading-state"
import { ArrowRight, CalendarDays, Droplets, Info, LoaderCircle, MapPin } from "lucide-react"
import {
  getStations,
  getStationAvailability,
  predictGroundwaterRisk,
  type Station,
  type StationAvailability,
  type Prediction,
  type RiskClass,
} from "@/lib/api"

const risks: RiskClass[] = ["Normal", "Moderate", "High"]
const accent: Record<RiskClass, string> = {
  Normal: "var(--risk-normal)",
  Moderate: "var(--risk-moderate)",
  High: "var(--risk-high)",
}
const descriptions: Record<RiskClass, string> = {
  Normal: "Predicted groundwater depth is in the normal seasonal risk class for this station.",
  Moderate: "Predicted groundwater depth is in the moderately elevated seasonal risk class for this station.",
  High: "Predicted groundwater depth is in the high seasonal risk class for this station.",
}
const selectClasses = "jw-forecast-select mt-2 w-full min-w-0 rounded-lg border border-input bg-background px-3 py-3 text-base sm:text-sm text-foreground disabled:opacity-60"
const buttonClasses = "jw-forecast-action inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-primary px-5 py-3 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong. Please try again."
}

function formatDate(date: string) {
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric", month: "short", year: "numeric", timeZone: "UTC",
  }).format(new Date(`${date}T00:00:00Z`))
}

// Decorative aquifer cross-section. All levels are schematic and deliberately
// unscaled: the classifier returns a seasonal risk class, not predicted metres.
function RiskLandscape({ risk }: { risk: RiskClass | null }) {
  const uid = useId()
  const surface = risk === "Normal" ? 92 : risk === "Moderate" ? 118 : risk === "High" ? 145 : 115
  const tone = risk ? accent[risk] : "var(--muted-foreground)"
  return (
    <svg className="jw-risk-landscape" viewBox="0 0 300 190" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={`${uid}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="currentColor" stopOpacity=".045" />
          <stop offset="1" stopColor="currentColor" stopOpacity=".10" />
        </linearGradient>
        <linearGradient id={`${uid}-water`} x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="currentColor" stopOpacity=".27" />
          <stop offset="1" stopColor="currentColor" stopOpacity=".08" />
        </linearGradient>
        <clipPath id={`${uid}-ground`}>
          <path d="M0 73 Q40 62 81 73 T165 71 T248 73 T300 68 V190 H0Z" />
        </clipPath>
      </defs>
      <g style={{ color: tone }}>
        <rect width="300" height="190" rx="14" fill={`url(#${uid}-sky)`} />
        <g fill="none" stroke="currentColor" strokeWidth="1.1" opacity=".26">
          <path d="M0 52 Q52 26 105 46 T207 34 T300 39" />
          <path d="M0 60 Q47 42 100 57 T210 47 T300 49" />
          <path d="M24 53V33m0 6-13-7m13 13 14-10m-14 6 9-17M274 48V31m0 6-11-9m11 14 13-9" />
        </g>
        <circle cx="233" cy="25" r="13" fill="currentColor" opacity=".12" />
        <path d="M0 73 Q40 62 81 73 T165 71 T248 73 T300 68 V190 H0Z" fill="currentColor" opacity=".09" />
        <g clipPath={`url(#${uid}-ground)`}>
          <g fill="none" stroke="currentColor" strokeWidth="1.2" opacity=".22">
            <path d="M-10 83 Q43 77 82 86 T174 83 T259 84 T310 79" />
            <path d="M-10 106 Q45 91 96 106 T191 104 T310 100" />
            <path d="M-10 134 Q47 121 99 135 T192 131 T310 129" />
            <path d="M-10 165 Q52 150 98 166 T197 165 T310 159" />
            <path d="M-10 181 Q52 174 98 183 T197 181 T310 176" />
          </g>
          {risk && <path d={`M0 ${surface} Q42 ${surface - 5} 83 ${surface} T166 ${surface} T249 ${surface} T300 ${surface} V190 H0Z`} fill={`url(#${uid}-water)`} />}
          <path d={`M0 ${surface} Q42 ${surface - 5} 83 ${surface} T166 ${surface} T249 ${surface} T300 ${surface}`} fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray={risk ? undefined : "5 6"} opacity={risk ? ".85" : ".35"} />
          <g fill="currentColor" opacity=".16">
            <circle cx="48" cy="95" r="2" /><circle cx="90" cy="120" r="1.5" />
            <circle cx="24" cy="151" r="2" /><circle cx="215" cy="112" r="2" />
            <circle cx="263" cy="154" r="2" /><circle cx="184" cy="174" r="1.5" />
          </g>
        </g>
        <path d="M0 73 Q40 62 81 73 T165 71 T248 73 T300 68" fill="none" stroke="currentColor" strokeWidth="1.7" opacity=".65" />
        {/* Observation well and a schematic water-level marker. */}
        <rect x="136" y="62" width="23" height="105" rx="3" fill="var(--card)" stroke="currentColor" strokeWidth="1.8" />
        <rect x="132" y="57" width="31" height="7" rx="3" fill="currentColor" />
        {risk && <rect x="142" y={surface} width="11" height={161 - surface} rx="2" fill="currentColor" opacity=".65" />}
        <path d="M143 81H148M143 96H148M143 111H148M143 126H148M143 141H148" stroke="currentColor" strokeWidth="1" opacity=".35" />
        <circle cx="148" cy="50" r="3.5" fill="currentColor" />
        <path d="M148 44V33" stroke="currentColor" strokeWidth="1.4" opacity=".7" />
      </g>
    </svg>
  )
}

function ForecastResult({ result, station }: { result: Prediction; station: Station }) {
  const reduced = useReducedMotion()
  const historical = result.data_status === "stale"
  return (
    <motion.section
      aria-labelledby="result-title"
      initial={reduced ? false : { opacity: 0.45, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduced ? 0 : 0.35, ease: "easeOut" }}
      className="jw-panel jw-forecast-panel min-w-0 overflow-hidden rounded-2xl border border-border bg-card"
    >
      {historical && (
        <div role="status" className="flex items-start gap-2 border-b border-border bg-muted/60 p-4 text-sm sm:px-6">
          <Info size={18} className="mt-0.5 shrink-0" style={{ color: accent.Moderate }} />
          <div>
            <p className="font-semibold">Historical estimate · stale observations</p>
            <p className="mt-1 text-muted-foreground">
              Groundwater readings from {formatDate(result.forecast_origin)} are older than seven days.
              This estimate covers {formatDate(result.target_start_date)} – {formatDate(result.target_end_date)}.
              Fresh readings are needed for a current forecast.
            </p>
          </div>
        </div>
      )}
      <div className="jw-result-hero p-4 sm:p-6">
        <div className="min-w-0">
          <p className="jw-forecast-kicker text-xs font-medium uppercase tracking-widest text-muted-foreground">{historical ? "Historical seasonal risk estimate" : "Seasonal risk forecast"}</p>
          <p className="mt-2 flex items-start gap-1.5 text-sm text-muted-foreground"><MapPin size={15} className="mt-0.5 shrink-0" /> {station.station_name}</p>
          <h2 id="result-title" className="font-heading mt-3 text-[clamp(2rem,4vw,3.3rem)] leading-tight font-semibold tracking-tight" style={{ color: accent[result.risk_class] }}>
            {result.risk_class} risk
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{descriptions[result.risk_class]}</p>
        </div>
        <figure className="min-w-0">
          <RiskLandscape risk={result.risk_class} />
          <figcaption className="mt-2 text-xs leading-snug text-muted-foreground">Conceptual illustration, not measured depth.</figcaption>
        </figure>
      </div>
      <div className="border-t border-border p-4 sm:p-6">
        <dl className="jw-forecast-dates grid gap-4 sm:grid-cols-2">
          <div>
            <dt className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><CalendarDays size={14} /> Observation origin</dt>
            <dd className="mt-1 font-medium tabular-nums">{formatDate(result.forecast_origin)}</dd>
          </div>
          <div>
            <dt className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><CalendarDays size={14} /> Target period · days 8–14</dt>
            <dd className="mt-1 font-medium tabular-nums">{formatDate(result.target_start_date)} – {formatDate(result.target_end_date)}</dd>
          </div>
        </dl>
        <h3 className="font-heading mt-7 text-base font-semibold">Model class scores</h3>
        <div className="mt-3 space-y-4">
          {risks.map(risk => (
            <div key={risk}>
              <div className="flex justify-between gap-2 text-sm">
                <span className={risk === result.risk_class ? "font-semibold" : undefined}>{risk}</span>
                <span className="font-medium tabular-nums">{(result.class_scores[risk] * 100).toFixed(1)}%</span>
              </div>
              <div aria-hidden="true" className="mt-2 h-2.5 overflow-hidden rounded-full bg-muted">
                <motion.div
                  className="h-full w-full origin-left rounded-full"
                  initial={reduced ? false : { scaleX: 0 }}
                  animate={{ scaleX: result.class_scores[risk] }}
                  transition={{ duration: reduced ? 0 : 0.55, ease: "easeOut" }}
                  style={{ background: accent[risk] }}
                />
              </div>
            </div>
          ))}
        </div>
        <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
          Scores indicate model preference for each class; they are not guarantees or exact probabilities of water availability.
        </p>
        <div className="mt-6 border-t border-border pt-4">
          <p className="text-xs text-muted-foreground">Model {result.model_version} · Data status: {result.data_status}</p>
          <ul className="mt-3 list-disc space-y-1 pl-4 text-xs text-muted-foreground">
            {result.limitations.map(limitation => <li key={limitation}>{limitation}</li>)}
          </ul>
        </div>
      </div>
    </motion.section>
  )
}

function ForecastPlaceholder({ predicting }: { predicting: boolean }) {
  return (
    <section className="jw-panel jw-forecast-panel min-w-0 overflow-hidden rounded-2xl border border-border bg-card">
      <div className="jw-result-hero p-4 sm:p-6">
        <div>
          <p className="jw-forecast-kicker text-xs font-medium uppercase tracking-widest text-muted-foreground">Seasonal risk forecast</p>
          <h2 className="font-heading mt-3 text-2xl font-semibold tracking-tight">{predicting ? "Forecast in progress" : "Your forecast awaits."}</h2>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            {predicting ? "The model is preparing your forecast from the available data." : "Select an available monitoring station to see its upcoming seasonal groundwater risk."}
          </p>
          {predicting && <LoadingIndicator label="Generating forecast..." className="mt-4" />}
        </div>
        <figure className="min-w-0"><RiskLandscape risk={null} /><figcaption className="mt-2 text-xs text-muted-foreground">Conceptual station illustration.</figcaption></figure>
      </div>
      <div className="border-t border-border p-4 sm:p-6">
        <h3 className="font-heading text-sm font-semibold">Three possible risk classes</h3>
        <div className="mt-3 flex flex-wrap gap-2">
          {risks.map(risk => <span key={risk} className="jw-risk-chip inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-xs font-medium"><span className="size-2 rounded-full" style={{ background: accent[risk] }} />{risk}</span>)}
        </div>
        <p className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-muted-foreground"><Info size={15} className="mt-0.5 shrink-0" /> Experimental station-level forecasts are not official groundwater availability assessments.</p>
      </div>
    </section>
  )
}

export default function ForecastPage() {
  const [stations, setStations] = useState<Station[]>([])
  const [loadingStations, setLoadingStations] = useState(true)
  const [stationError, setStationError] = useState("")
  const [stationAttempt, setStationAttempt] = useState(0)
  const [district, setDistrict] = useState("")
  const [stationId, setStationId] = useState("")
  const [availability, setAvailability] = useState<StationAvailability | null>(null)
  const [availabilityError, setAvailabilityError] = useState("")
  const [checking, setChecking] = useState(false)
  const [availabilityAttempt, setAvailabilityAttempt] = useState(0)
  const [result, setResult] = useState<Prediction | null>(null)
  const [predicting, setPredicting] = useState(false)
  const [predictionError, setPredictionError] = useState("")
  const predictionController = useRef<AbortController | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    getStations(controller.signal)
      .then(data => { if (!controller.signal.aborted) setStations(data) })
      .catch(error => { if (!controller.signal.aborted) setStationError(errorMessage(error)) })
      .finally(() => { if (!controller.signal.aborted) setLoadingStations(false) })
    return () => controller.abort()
  }, [stationAttempt])

  useEffect(() => {
    if (!stationId) return
    const controller = new AbortController()
    getStationAvailability(stationId, controller.signal)
      .then(data => { if (!controller.signal.aborted) setAvailability(data) })
      .catch(error => { if (!controller.signal.aborted) setAvailabilityError(errorMessage(error)) })
      .finally(() => { if (!controller.signal.aborted) setChecking(false) })
    return () => controller.abort()
  }, [stationId, availabilityAttempt])

  useEffect(() => () => predictionController.current?.abort(), [])

  const districts = [...new Set(stations.map(station => station.district))].sort((a, b) => a.localeCompare(b))
  const districtStations = stations.filter(station => station.district === district)
    .sort((a, b) => a.station_name.localeCompare(b.station_name))
  const selectedStation = stations.find(station => station.station_id === stationId)
  const historical = Boolean(availability && !availability.available && availability.historical_forecast_origin)
  const canPredict = Boolean(selectedStation && availability && (availability.available || historical) &&
    availability.station_id === stationId && !checking && !predicting)

  function clearPrediction() {
    predictionController.current?.abort()
    setResult(null)
    setPredictionError("")
    setPredicting(false)
  }

  function changeStation(value: string) {
    clearPrediction()
    setStationId(value)
    setAvailability(null)
    setAvailabilityError("")
    setChecking(Boolean(value))
  }

  function changeDistrict(value: string) {
    setDistrict(value)
    changeStation("")
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!canPredict) return
    clearPrediction()
    const controller = new AbortController()
    predictionController.current = controller
    setPredicting(true)
    try {
      const data = await predictGroundwaterRisk(stationId, controller.signal, historical)
      if (!controller.signal.aborted) setResult(data)
    } catch (error) {
      if (!controller.signal.aborted) setPredictionError(errorMessage(error))
    } finally {
      if (!controller.signal.aborted) setPredicting(false)
    }
  }

  const activeRisk = result && result.station_id === stationId
    ? result.risk_class.toLowerCase()
    : "neutral"

  return (
    <main className="jw-forecast text-foreground" data-risk={activeRisk}>
      <div className="relative mx-auto min-w-0 max-w-7xl px-4 py-10 sm:px-6 md:py-16">
        <p className="jw-forecast-kicker text-xs font-medium uppercase tracking-widest text-muted-foreground">JalWatch / Forecast</p>
        <h1 className="font-heading mt-3 text-3xl font-medium tracking-tight sm:text-4xl md:text-5xl">Groundwater Forecast</h1>
        <p className="mt-4 max-w-2xl text-muted-foreground">
          Select a monitoring station. JalWatch checks available observations and estimates relative groundwater risk for days 8–14 after the observation origin.
        </p>

        <div className="jw-forecast-layout mt-8 grid min-w-0 grid-cols-1 gap-6 lg:items-start">
          <form onSubmit={submit} className="jw-panel jw-forecast-panel min-w-0 rounded-2xl border border-border bg-card p-4 sm:p-6">
            <div className="flex items-center gap-3">
              <span className="jw-forecast-icon grid size-10 shrink-0 place-items-center rounded-full border border-border bg-muted" aria-hidden="true"><Droplets size={20}/></span>
              <h2 className="font-heading text-xl font-semibold">Select monitoring station</h2>
            </div>
            <p className="mt-2 text-sm text-muted-foreground">No historical readings or rainfall values are required from you.</p>

            {loadingStations && <LoadingIndicator label="Loading monitoring stations..." className="mt-4" />}
            {stationError && (
              <div role="alert" className="mt-4 space-y-3">
                <p className="text-sm">{stationError}</p>
                <button type="button" className={buttonClasses} onClick={() => {
                  setStationError(""); setLoadingStations(true); setStationAttempt(value => value + 1)
                }}>Retry</button>
              </div>
            )}
            {!loadingStations && !stationError && stations.length === 0 && <p className="mt-4 text-sm">No monitoring stations were returned.</p>}

            <label htmlFor="forecast-district" className="mt-6 block text-sm font-medium">District</label>
            <select id="forecast-district" className={selectClasses} value={district}
              disabled={loadingStations || Boolean(stationError) || districts.length === 0}
              onChange={event => changeDistrict(event.target.value)} required>
              <option value="">Select a district</option>
              {districts.map(value => <option key={value} value={value}>{value}</option>)}
            </select>

            <label htmlFor="forecast-station" className="mt-5 block text-sm font-medium">Monitoring station</label>
            <select id="forecast-station" className={selectClasses} value={stationId}
              disabled={!district || districtStations.length === 0}
              onChange={event => changeStation(event.target.value)} required>
              <option value="">Select a station</option>
              {districtStations.map(station => <option key={station.station_id} value={station.station_id}>{station.station_name}</option>)}
            </select>

            <div aria-live="polite" className="jw-availability mt-5 rounded-lg border border-border bg-background p-3 text-sm">
              {!stationId && <p className="text-muted-foreground">Choose a station to check forecast availability.</p>}
              {checking && <LoadingIndicator label="Checking forecast availability..." />}
              {availabilityError && (
                <div className="space-y-3">
                  <p>{availabilityError}</p>
                  <button type="button" className="underline" onClick={() => {
                    setAvailabilityError(""); setChecking(true); setAvailabilityAttempt(value => value + 1)
                  }}>Check again</button>
                </div>
              )}
              {availability?.station_id === stationId && (
                availability.available ? (
                  <p className="font-medium" style={{ color: accent.Normal }}>
                    Forecast available{availability.forecast_origin ? ` · observation origin: ${formatDate(availability.forecast_origin)}` : ""}
                  </p>
                ) : (
                  <div className="space-y-2">
                    <p className="font-medium" style={{ color: accent.Moderate }}>
                      Live forecast unavailable: {availability.reason || "Insufficient recent valid observations."}
                    </p>
                    {availability.historical_forecast_origin && (
                      <p className="text-muted-foreground">
                        View the historical estimate using observations from {formatDate(availability.historical_forecast_origin)}.
                      </p>
                    )}
                  </div>
                )
              )}
            </div>

            <button type="submit" className={`${buttonClasses} mt-6 w-full`} disabled={!canPredict}>
              {predicting ? <><LoaderCircle size={17} className="shrink-0 motion-safe:animate-spin" aria-hidden="true" /> Generating forecast…</> : <>{historical ? "View historical estimate" : "Generate forecast"} <ArrowRight size={17} aria-hidden="true" /></>}
            </button>
            {predictionError && <p role="alert" className="mt-4 text-sm">{predictionError}</p>}
          </form>

          <div className="min-w-0" aria-live="polite" aria-busy={predicting}>
            {result && selectedStation && result.station_id === selectedStation.station_id ? (
              <ForecastResult key={result.station_id + result.forecast_origin + result.risk_class} result={result} station={selectedStation} />
            ) : (
              <ForecastPlaceholder predicting={predicting} />
            )}
          </div>
        </div>
      </div>
    </main>
  )
}