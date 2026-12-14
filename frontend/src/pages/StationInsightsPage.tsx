import { useEffect, useState } from "react"
import { HistorySkeleton, LoadingIndicator, StationCatalogSkeleton } from "@/components/ui/loading-state"
import { ArrowLeft, ArrowRight, CalendarDays, CloudRain, Droplets, Info, MapPin, Search } from "lucide-react"
import { Link, useParams } from "react-router-dom"
import {
  Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer,
  Tooltip, XAxis, YAxis,
} from "recharts"
import {
  getStations, getStationAvailability, getStationHistory,
  type Station, type StationAvailability, type StationHistory,
} from "@/lib/api"

const control = "jw-station-control w-full min-w-0 rounded-lg border border-input bg-background px-3 py-3 text-base text-foreground sm:text-sm"
const btn = "inline-flex min-h-10 items-center justify-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground hover:opacity-90"
const periods = [30, 90, 180, 365]
const formatter = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })
const tickFormatter = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", timeZone: "UTC" })
const formatDate = (value: string | null) => value ? formatter.format(new Date(`${value}T00:00:00Z`)) : "Unavailable"
const formatTick = (value: string) => tickFormatter.format(new Date(`${value}T00:00:00Z`))
const message = (error: unknown) => error instanceof Error ? error.message : "Unable to load station data."

function Catalog({ stations }: { stations: Station[] }) {
  const [district, setDistrict] = useState("")
  const [search, setSearch] = useState("")
  const districts = [...new Set(stations.map(s => s.district))].sort((a,b) => a.localeCompare(b))
  const term = search.trim().toLowerCase()
  const filtered = stations.filter(s => (!district || s.district === district) &&
    (!term || `${s.station_name} ${s.district} ${s.station_id}`.toLowerCase().includes(term)))
    .sort((a,b) => a.station_name.localeCompare(b.station_name))

  return (
    <section className="mt-9">
      <div className="jw-panel rounded-2xl border border-border bg-card p-4 sm:p-6">
        <div className="grid gap-4 sm:grid-cols-[minmax(0,.8fr)_minmax(0,1.2fr)]">
          <label className="min-w-0 text-sm font-medium">District
            <select className={`${control} mt-2`} value={district} onChange={e => setDistrict(e.target.value)}>
              <option value="">All districts</option>
              {districts.map(d => <option key={d} value={d}>{d}</option>)}
            </select>
          </label>
          <label className="min-w-0 text-sm font-medium">Find a monitoring station
            <span className="relative mt-2 block">
              <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" aria-hidden="true"/>
              <input className={`${control} pl-9`} type="search" value={search} placeholder="Station name or ID" onChange={e => setSearch(e.target.value)} />
            </span>
          </label>
        </div>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-muted-foreground" aria-live="polite"><strong className="text-foreground tabular-nums">{filtered.length}</strong> of {stations.length} supported stations</p>
          {(district || search) && <button type="button" className="text-sm font-medium underline underline-offset-4" onClick={() => { setDistrict(""); setSearch("") }}>Clear filters</button>}
        </div>
      </div>
      <div className="jw-station-list mt-6">
        <div className="flex items-center justify-between gap-3 border-b border-border pb-3">
          <h2 className="font-heading text-lg font-semibold">Monitoring network</h2>
          <span className="text-xs text-muted-foreground">Station history</span>
        </div>
        {filtered.length ? (
          <div className="divide-y divide-border">
            {filtered.map(station => (
              <Link key={station.station_id} to={`/stations/${encodeURIComponent(station.station_id)}`}
                className="jw-station-row group flex min-w-0 items-center gap-3 px-2 py-4 sm:gap-4 sm:px-3">
                <span className="jw-station-marker grid size-10 shrink-0 place-items-center rounded-full border border-border" aria-hidden="true"><MapPin size={18}/></span>
                <div className="min-w-0 flex-1">
                  <p className="font-medium break-words">{station.station_name}</p>
                  <p className="mt-1 text-xs text-muted-foreground sm:text-sm">{station.district}</p>
                </div>
                <span className="hidden text-sm font-medium sm:inline">View history</span>
                <ArrowRight size={17} className="jw-station-arrow shrink-0" aria-hidden="true"/>
              </Link>
            ))}
          </div>
        ) : <p className="py-8 text-sm text-muted-foreground">No stations match your search.</p>}
      </div>
    </section>
  )
}

// Data arrives calendar-aligned from the API. Never impute missing readings.
function HistoryCharts({ history }: { history: StationHistory }) {
  const data = history.observations.map(point => ({
    ...point,
    depth: point.quality_pass ? point.groundwater_depth_m : null,
  }))
  const validDays = data.filter(p => p.depth !== null).length
  const rainfallDays = data.filter(p => p.precipitation_mm !== null).length
  const last = [...data].reverse().find(p => p.depth !== null)
  const byDate = new Map(data.map(p => [p.date, p]))
  const coverage = (count: number) => data.length ? (count / data.length) * 100 : 0
  const tickStyle = { fill: "var(--muted-foreground)", fontSize: 11 }
  // Same date readout for both synced charts, including missing and genuine zero values.
  const renderTooltip = ({ active, label }: { active?: boolean; label?: string | number }) => {
    if (!active || label == null) return null
    const point = byDate.get(String(label))
    if (!point) return null
    return (
      <div className="jw-history-tooltip rounded-xl border border-border bg-card p-3 text-xs text-foreground">
        <p className="font-medium">{formatDate(point.date)}</p>
        <p className="mt-2 flex items-center justify-between gap-4"><span>Depth</span><strong className="tabular-nums">{point.depth == null ? "Unavailable" : `${point.depth.toFixed(2)} m`}</strong></p>
        <p className="mt-1 flex items-center justify-between gap-4"><span>Rainfall</span><strong className="tabular-nums">{point.precipitation_mm == null ? "Unavailable" : `${point.precipitation_mm.toFixed(1)} mm`}</strong></p>
      </div>
    )
  }

  return (
    <>
      <div className="jw-panel jw-station-summary mt-5 grid overflow-hidden rounded-2xl border border-border bg-card sm:grid-cols-3">
        <div className="p-4 sm:p-5">
          <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><Droplets size={15} aria-hidden="true" /> Latest valid depth in window</p>
          <p className="font-heading mt-3 text-2xl font-semibold tabular-nums">{last?.depth != null ? `${last.depth.toFixed(2)} m` : "Unavailable"}</p>
          <p className="mt-2 text-xs text-muted-foreground">{formatDate(last?.date ?? null)}</p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-xs font-medium text-muted-foreground">Quality-passed groundwater days</p>
          <p className="font-heading mt-3 text-2xl font-semibold tabular-nums">{validDays}<span className="text-base font-normal text-muted-foreground"> / {data.length}</span></p>
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden="true"><div className="h-full rounded-full bg-[var(--risk-normal)]" style={{width: `${coverage(validDays)}%`}}/></div>
          <p className="mt-2 text-xs text-muted-foreground">{coverage(validDays).toFixed(1)}% coverage</p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-xs font-medium text-muted-foreground">Days with rainfall records</p>
          <p className="font-heading mt-3 text-2xl font-semibold tabular-nums">{rainfallDays}<span className="text-base font-normal text-muted-foreground"> / {data.length}</span></p>
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden="true"><div className="h-full rounded-full bg-[var(--jw-rain-stroke)]" style={{width: `${coverage(rainfallDays)}%`}}/></div>
          <p className="mt-2 text-xs text-muted-foreground">{coverage(rainfallDays).toFixed(1)}% coverage</p>
        </div>
      </div>

      <div className="mt-6 space-y-5">
        <section className="jw-panel jw-history-panel rounded-2xl border border-border bg-card p-4 sm:p-6" aria-labelledby="groundwater-history-heading">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="groundwater-history-heading" className="font-heading flex items-center gap-2 text-xl font-semibold sm:text-2xl"><Droplets size={21} className="text-[var(--risk-normal)]" aria-hidden="true"/> Groundwater depth</h2>
            <span className="jw-chart-unit rounded-full border border-border px-3 py-1 text-xs text-muted-foreground">Metres below ground</span>
          </div>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">Increasing depth indicates a deeper water table. The vertical axis is reversed. Gaps indicate missing or rejected readings.</p>
          {validDays ? (
            <div className="jw-chart mt-5 h-64 w-full min-w-0 sm:h-72 md:h-80">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data} syncId="jw-history" margin={{ top: 8, right: 12, left: 0, bottom: 6 }}>
                  <CartesianGrid stroke="var(--border)" strokeDasharray="3 4" vertical={false} />
                  <XAxis dataKey="date" tickFormatter={formatTick} minTickGap={46} tick={tickStyle} axisLine={false} tickLine={false} tickMargin={8} />
                  <YAxis reversed width={48} unit=" m" tick={tickStyle} domain={["auto","auto"]} axisLine={false} tickLine={false} />
                  <Tooltip content={renderTooltip} filterNull={false} cursor={{ stroke: "var(--muted-foreground)", strokeDasharray: "4 4" }} isAnimationActive={false} />
                  <Line name="Depth (m)" dataKey="depth" stroke="var(--risk-normal)" strokeWidth={2.2} dot={{ r: 1.8, strokeWidth: 0, fill: "var(--risk-normal)" }} activeDot={{ r: 4, stroke: "var(--card)", strokeWidth: 2 }} connectNulls={false} isAnimationActive={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : <p className="jw-history-empty mt-5 rounded-lg border border-border p-4 text-sm text-muted-foreground">No quality-passed groundwater measurements in this period.</p>}
        </section>

        <section className="jw-panel jw-history-panel rounded-2xl border border-border bg-card p-4 sm:p-6" aria-labelledby="rainfall-history-heading">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="rainfall-history-heading" className="font-heading flex items-center gap-2 text-xl font-semibold sm:text-2xl"><CloudRain size={21} className="text-[var(--jw-rain-stroke)]" aria-hidden="true"/> Daily rainfall</h2>
            <span className="jw-chart-unit rounded-full border border-border px-3 py-1 text-xs text-muted-foreground">Millimetres per day</span>
          </div>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">Precipitation from the corresponding weather grid. Zero rainfall is a recorded value; unavailable days remain missing. Hover or tap the charts to see the exact values.</p>
          {rainfallDays ? (
            <div className="jw-chart mt-5 h-56 w-full min-w-0 sm:h-64 md:h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data} syncId="jw-history" margin={{ top: 8, right: 12, left: 0, bottom: 6 }}>
                  <CartesianGrid stroke="var(--border)" strokeDasharray="3 4" vertical={false} />
                  <XAxis dataKey="date" tickFormatter={formatTick} minTickGap={46} tick={tickStyle} axisLine={false} tickLine={false} tickMargin={8} />
                  <YAxis width={48} unit=" mm" tick={tickStyle} domain={[0, "auto"]} axisLine={false} tickLine={false} />
                  <Tooltip content={renderTooltip} filterNull={false} cursor={{ fill: "var(--muted)", opacity: 0.65 }} isAnimationActive={false} />
                  <Bar name="Rainfall (mm)" dataKey="precipitation_mm" fill="var(--jw-rain-stroke)" radius={[2, 2, 0, 0]} maxBarSize={24} isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : <p className="jw-history-empty mt-5 rounded-lg border border-border p-4 text-sm text-muted-foreground">No rainfall records in this period.</p>}
          <p className="mt-3 text-xs text-muted-foreground">Groundwater and rainfall charts share the same date range.</p>
        </section>
      </div>

      <section className="jw-panel mt-6 overflow-hidden rounded-2xl border border-border bg-card">
        <div className="p-4 sm:p-6">
          <h2 className="font-heading text-xl font-semibold">Recent observations</h2>
          <p className="mt-2 text-sm text-muted-foreground">Last ten calendar days in the selected period. An em dash indicates missing or invalid data.</p>
        </div>
        <div className="max-w-full overflow-x-auto">
          <table className="jw-history-table w-full min-w-[460px] text-left text-sm">
            <thead className="border-y border-border bg-muted/50 text-muted-foreground"><tr>
              <th scope="col" className="py-3 px-4">Date</th><th scope="col" className="py-3 px-4">Depth (m)</th><th scope="col" className="py-3 px-4">Rainfall (mm)</th><th scope="col" className="py-3 px-4">Quality</th>
            </tr></thead>
            <tbody className="divide-y divide-border">
              {data.slice(-10).reverse().map(p => <tr key={p.date}>
                <td className="py-3 px-4 whitespace-nowrap">{formatDate(p.date)}</td>
                <td className="py-3 px-4 tabular-nums">{p.depth?.toFixed(2) ?? "—"}</td>
                <td className="py-3 px-4 tabular-nums">{p.precipitation_mm?.toFixed(1) ?? "—"}</td>
                <td className="py-3 px-4"><span className="inline-flex items-center gap-1.5 text-xs font-medium"><span className="size-2 shrink-0 rounded-full" style={{ background: p.depth !== null ? "var(--risk-normal)" : "var(--muted-foreground)" }} aria-hidden="true"/>{p.depth !== null ? "Accepted" : "Not available / rejected"}</span></td>
              </tr>)}
              {data.length === 0 && <tr><td colSpan={4} className="px-4 py-5 text-muted-foreground">No calendar days were returned.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </>
  )
}

function Detail({ station }: { station: Station }) {
  const [days, setDays] = useState(90)
  const [history, setHistory] = useState<StationHistory | null>(null)
  const [historyLoading, setHistoryLoading] = useState(true)
  const [historyError, setHistoryError] = useState("")
  const [availability, setAvailability] = useState<StationAvailability | null>(null)
  const [availabilityError, setAvailabilityError] = useState("")
  const [retry, setRetry] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    getStationHistory(station.station_id, days, controller.signal)
      .then(value => { if (!controller.signal.aborted) setHistory(value) })
      .catch(error => { if (!controller.signal.aborted) setHistoryError(message(error)) })
      .finally(() => { if (!controller.signal.aborted) setHistoryLoading(false) })
    return () => controller.abort()
  }, [station.station_id, days, retry])

  useEffect(() => {
    const controller = new AbortController()
    getStationAvailability(station.station_id, controller.signal)
      .then(value => { if (!controller.signal.aborted) setAvailability(value) })
      .catch(error => { if (!controller.signal.aborted) setAvailabilityError(message(error)) })
    return () => controller.abort()
  }, [station.station_id, retry])

  function resetHistory() { setHistory(null); setHistoryError(""); setHistoryLoading(true) }
  function reload() { resetHistory(); setAvailability(null); setAvailabilityError(""); setRetry(n => n + 1) }

  return (
    <>
      <Link to="/stations" className="jw-station-back inline-flex items-center gap-2 text-sm font-medium"><ArrowLeft size={16} aria-hidden="true"/> All monitoring stations</Link>
      <h1 className="font-heading mt-6 text-3xl font-medium tracking-tight break-words sm:text-4xl md:text-5xl">{station.station_name}</h1>
      <p className="mt-3 flex flex-wrap items-center gap-2 text-sm text-muted-foreground"><MapPin size={16} aria-hidden="true"/> {station.district} <span aria-hidden="true">·</span> <span className="tabular-nums">{station.latitude.toFixed(4)}° N, {station.longitude.toFixed(4)}° E</span></p>
      <div className="jw-panel mt-6 rounded-2xl border border-border bg-card p-4 text-sm sm:p-5" aria-live="polite">
        {availabilityError ? <p>Availability check failed: {availabilityError} <button type="button" className="underline" onClick={reload}>Retry</button></p> : !availability ? <LoadingIndicator label="Checking current forecast availability..." /> :
          availability.available ? <div className="flex flex-wrap items-center justify-between gap-3"><p style={{color: "var(--risk-normal)"}}>Forecast available · origin: {formatDate(availability.forecast_origin)}</p><Link to="/forecast" className={btn}>Open forecast <ArrowRight size={16} aria-hidden="true"/></Link></div> :
          <p>Forecast unavailable: {availability.reason || "Insufficient recent observations."} Historical records may still be viewed.</p>}
      </div>
      <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
        <div><h2 className="font-heading text-2xl font-semibold">Observation history</h2>
          <p className="mt-1 text-sm text-muted-foreground">{history ? `${formatDate(history.start_date)} – ${formatDate(history.end_date)}` : "Period ending at the station’s latest recorded day."}</p></div>
        <div className="min-w-0">
          <p className="mb-2 flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><CalendarDays size={14} aria-hidden="true"/> Observation period</p>
          <div role="group" aria-label="Observation period" className="jw-period-group inline-flex max-w-full flex-wrap items-center gap-1 rounded-xl border border-border bg-card p-1">
            {periods.map(n => <button key={n} type="button" aria-pressed={days === n} onClick={() => { if (days !== n) { resetHistory(); setDays(n) } }} className="jw-period-button rounded-lg px-3 py-2 text-xs font-medium tabular-nums sm:text-sm">{n}d</button>)}
          </div>
        </div>
      </div>
      {historyLoading && <HistorySkeleton />}
      {historyError && <div role="alert" className="mt-6 space-y-3"><p>{historyError}</p><button className={btn} type="button" onClick={reload}>Retry</button></div>}
      {history && <HistoryCharts history={history} />}
      {history && <p className="mt-6 flex items-start gap-2 text-xs leading-relaxed text-muted-foreground"><Info size={15} className="mt-0.5 shrink-0" aria-hidden="true"/><span>Latest valid groundwater date in the snapshot: {formatDate(history.latest_valid_groundwater_date)}. Latest weather date: {formatDate(history.latest_weather_date)}. Historical observations are not forecasts.</span></p>}
    </>
  )
}

export default function StationInsightsPage() {
  const { stationId } = useParams()
  const [stations, setStations] = useState<Station[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [retry, setRetry] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    getStations(controller.signal)
      .then(result => { if (!controller.signal.aborted) setStations(result) })
      .catch(err => { if (!controller.signal.aborted) setError(message(err)) })
      .finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [retry])

  const station = stations.find(s => s.station_id === stationId)

  return (
    <main className="jw-station-page min-w-0 text-foreground">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 md:py-16">
        {loading ? <StationCatalogSkeleton detail={Boolean(stationId)} /> : error ? (
          <div role="alert" className="space-y-3"><p>{error}</p><button type="button" className={btn} onClick={() => { setError(""); setLoading(true); setRetry(n => n + 1) }}>Retry</button></div>
        ) : stationId ? (
          station ? <Detail key={station.station_id} station={station} /> : <><h1 className="font-heading text-4xl">Station not found</h1><Link to="/stations" className="mt-4 inline-block underline">Return to all stations</Link></>
        ) : (
          <>
            <p className="text-xs font-medium uppercase tracking-[.13em] text-muted-foreground">JalWatch / Monitoring network</p>
            <h1 className="font-heading mt-3 text-3xl font-medium tracking-tight break-words sm:text-4xl md:text-5xl">Station Insights</h1>
            <p className="mt-4 max-w-2xl text-muted-foreground">Explore observed groundwater conditions, rainfall and forecast availability across JalWatch’s supported monitoring stations.</p>
            <Catalog stations={stations} />
          </>
        )}
      </div>
    </main>
  )
}