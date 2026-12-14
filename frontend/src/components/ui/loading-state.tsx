import { LoaderCircle } from "lucide-react"

export function LoadingIndicator({ label, className = "" }: { label: string; className?: string }) {
  return (
    <div role="status" className={`flex min-w-0 items-center gap-2 text-sm text-muted-foreground ${className}`}>
      <LoaderCircle size={17} className="shrink-0 text-[var(--risk-normal)] motion-safe:animate-spin" aria-hidden="true" />
      <span>{label}</span>
    </div>
  )
}

function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`rounded-md bg-muted-foreground/15 motion-safe:animate-pulse ${className}`} />
}

export function StationCatalogSkeleton({ detail = false }: { detail?: boolean }) {
  if (detail) {
    return (
      <section>
        <LoadingIndicator label="Loading station details..." />
        <div aria-hidden="true" className="mt-6 space-y-3">
          <Skeleton className="h-9 w-2/3 max-w-96" />
          <Skeleton className="h-4 w-40" />
        </div>
        <HistorySkeleton label="Loading station observation data..." />
      </section>
    )
  }

  return (
    <section>
      <p className="text-xs font-medium uppercase tracking-[.13em] text-muted-foreground">JalWatch / Monitoring network</p>
      <h1 className="font-heading mt-3 text-3xl font-medium tracking-tight sm:text-4xl md:text-5xl">Station Insights</h1>
      <p className="mt-4 max-w-2xl text-muted-foreground">Explore observed groundwater conditions, rainfall and forecast availability across JalWatch's supported monitoring stations.</p>
      <LoadingIndicator label="Loading monitoring stations..." className="mt-6" />
      <div aria-hidden="true" className="mt-4">
        <div className="jw-panel grid gap-4 rounded-2xl border border-border bg-card p-4 sm:grid-cols-[minmax(0,.8fr)_minmax(0,1.2fr)] sm:p-6">
          {[0, 1].map(i => (
            <div key={i} className="space-y-2">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-12 w-full" />
            </div>
          ))}
        </div>
        <div className="mt-6 divide-y divide-border">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="flex min-w-0 items-center gap-3 px-2 py-4 sm:gap-4 sm:px-3">
              <Skeleton className="size-10 shrink-0 rounded-full" />
              <div className="min-w-0 flex-1 space-y-2">
                <Skeleton className="h-4 w-3/5 max-w-56" />
                <Skeleton className="h-3 w-24" />
              </div>
              <Skeleton className="size-5 shrink-0" />
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

export function HistorySkeleton({ label = "Loading observations..." }: { label?: string }) {
  return (
    <section className="mt-5">
      <LoadingIndicator label={label} />
      <div aria-hidden="true">
        <div className="jw-panel mt-4 grid overflow-hidden rounded-2xl border border-border bg-card sm:grid-cols-3">
          {[0, 1, 2].map(i => (
            <div key={i} className="space-y-3 p-4 sm:p-5">
              <Skeleton className="h-3 w-3/4 max-w-48" />
              <Skeleton className="h-7 w-24" />
              <Skeleton className="h-3 w-20" />
            </div>
          ))}
        </div>
        {["Groundwater depth", "Daily rainfall"].map((title, i) => (
          <div key={title} className="jw-panel mt-5 rounded-2xl border border-border bg-card p-4 sm:p-6">
            <p className="font-heading text-xl font-semibold">{title}</p>
            <Skeleton className="mt-3 h-3 w-3/4 max-w-72" />
            <div className={`mt-5 grid grid-rows-4 gap-0 rounded-lg border border-border p-4 ${i === 0 ? "h-64 sm:h-72 md:h-80" : "h-56 sm:h-64 md:h-72"}`}>
              {[0, 1, 2, 3].map(n => <div key={n} className="border-b border-dashed border-border/70" />)}
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}
