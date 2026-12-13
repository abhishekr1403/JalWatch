// Layout reference: Preline UI's free grouped dark footer.
// Adapted for JalWatch's React Router routes and existing theme tokens.
// https://preline.co/blocks/marketing/website-footers/#dark-footer-with-newsletter-form
import { ArrowUpRight, ChevronDown, Droplets } from "lucide-react"
import { Link } from "react-router-dom"

const explore = [
  { label: "Home", to: "/" },
  { label: "Groundwater forecast", to: "/forecast" },
  { label: "Station insights", to: "/stations" },
  { label: "About & methodology", to: "/about" },
]
const sources = [
  { label: "National Water Data Portal", href: "https://nwdp.nwic.gov.in/" },
  { label: "Open-Meteo", href: "https://open-meteo.com/" },
]
const project = [
  { label: "GitHub repository", href: "https://github.com/abhishekr1403/JalWatch" },
  { label: "Developer profile", href: "https://github.com/abhishekr1403" },
]

export default function Footer() {
  return (
    <footer className="jw-footer border-t border-border text-foreground">
      <div className="jw-footer-inner mx-auto max-w-7xl px-4 pb-6 pt-12 sm:px-6 md:px-12 md:pt-16">
        <div className="jw-footer-grid grid grid-cols-2 gap-x-5 gap-y-9 sm:gap-9">
          <div className="jw-footer-brand min-w-0">
            <Link to="/" aria-label="JalWatch home" className="inline-flex items-center gap-2.5 font-heading text-2xl font-semibold tracking-tight">
              <Droplets size={29} aria-hidden="true" /> JalWatch
            </Link>
            <p className="jw-footer-description mt-4 max-w-[280px] text-sm leading-relaxed text-muted-foreground">Groundwater intelligence for Keralam.<span className="hidden sm:inline"> Turning historical observations into meaningful seasonal risk forecasts.</span></p>
            <span className="jw-footer-label mt-5 hidden sm:inline-flex items-center gap-2 rounded-full border border-border px-3 py-1.5 text-xs font-medium">
              <span className="size-2 shrink-0 rounded-full bg-current" aria-hidden="true"/> Experimental ML project
            </span>
          </div>
          <nav aria-label="Explore JalWatch" className="jw-footer-explore min-w-0">
            <h2 className="jw-footer-heading text-sm font-semibold">Explore</h2>
            <ul className="mt-3 space-y-2">
              {explore.map(item => <li key={item.to}><Link className="jw-footer-link" to={item.to}>{item.label}</Link></li>)}
            </ul>
          </nav>
          <nav aria-label="Data sources" className="hidden min-w-0 sm:block">
            <h2 className="jw-footer-heading text-sm font-semibold">Data sources</h2>
            <ul className="mt-3 space-y-2">
              {sources.map(item => <li key={item.href}><a className="jw-footer-link" href={item.href} target="_blank" rel="noopener noreferrer">{item.label}<ArrowUpRight size={13} aria-hidden="true" className="shrink-0"/></a></li>)}
            </ul>
          </nav>
          <nav aria-label="Project resources" className="hidden min-w-0 sm:block">
            <h2 className="jw-footer-heading text-sm font-semibold">Project</h2>
            <ul className="mt-3 space-y-2">
              {project.map(item => <li key={item.href}><a className="jw-footer-link" href={item.href} target="_blank" rel="noopener noreferrer">{item.label}<ArrowUpRight size={13} aria-hidden="true" className="shrink-0"/></a></li>)}
            </ul>
          </nav>
        </div>
        <details className="jw-footer-mobile-resources mt-3 border-y border-border sm:hidden">
          <summary className="flex min-h-11 cursor-pointer items-center justify-between gap-2 text-sm font-medium">
            Data sources & project resources <ChevronDown size={16} aria-hidden="true" className="shrink-0"/>
          </summary>
          <ul className="grid grid-cols-2 gap-x-3 pb-3">
            {[...sources, ...project].map(item => <li key={item.href} className="min-w-0"><a className="jw-footer-link" href={item.href} target="_blank" rel="noopener noreferrer">{item.label}<ArrowUpRight size={13} aria-hidden="true" className="shrink-0"/></a></li>)}
          </ul>
        </details>
        <div className="jw-footer-bottom mt-10 flex flex-wrap items-start justify-between gap-x-8 gap-y-3 border-t border-border pt-5 md:mt-12">
          <p className="text-xs leading-relaxed text-muted-foreground">
            Built by <a href="https://github.com/abhishekr1403" target="_blank" rel="noopener noreferrer" className="font-medium text-foreground underline-offset-4 hover:underline">Abhishek</a> <span aria-hidden="true">·</span> Keralam, India
          </p>
          <a href="https://github.com/abhishekr1403/JalWatch" target="_blank" rel="noopener noreferrer" className="jw-footer-mobile-repo inline-flex items-center gap-1 text-xs font-medium sm:hidden">GitHub <ArrowUpRight size={13} aria-hidden="true"/></a>
          <p className="jw-footer-disclaimer max-w-md text-xs leading-relaxed text-muted-foreground">Not an official groundwater availability, safety or drought assessment.</p>
        </div>
      </div>
    </footer>
  )
}
