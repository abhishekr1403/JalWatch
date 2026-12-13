import { Link } from "react-router-dom"
import { ArrowUpRight } from "lucide-react"
import { motion, useReducedMotion, type Variants } from "framer-motion"
import Hero35 from "@/components/blocks/Hero35"
import { Atmosphere, TextureLayer } from "@/components/effects/Atmosphere"

const steps = [
  {
    number: "01",
    title: "Choose a monitoring station.",
    text: "Find a supported station in your district. There is no need to enter groundwater readings or rainfall data yourself.",
  },
  {
    number: "02",
    title: "Explore its observations.",
    text: "Review historical groundwater depth, rainfall and the quality of the available measurements.",
  },
  {
    number: "03",
    title: "Understand the upcoming risk.",
    text: "When the data is sufficiently recent, JalWatch estimates the relative seasonal groundwater risk for days 8–14 after the forecast origin.",
  },
]

// Each reveal plays only once when the section becomes visible.
const reveal: Variants = {
  hidden: { opacity: 0.28, y: 14 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] } },
}
const viewport = { once: true, amount: 0.2 } as const

export default function HomePage() {
  const reduced = useReducedMotion()
  const revealProps = {
    variants: reveal,
    initial: reduced ? false as const : "hidden",
    whileInView: "visible",
    viewport,
  }
  return (
    <main className="jw-home jw-page-shell relative isolate text-foreground">
      <Hero35 />

      <div className="jw-home-content relative isolate">
      <TextureLayer />

      <section aria-labelledby="about-jalwatch" className="jw-introduction relative isolate overflow-hidden">
        <Atmosphere />
        <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 md:px-12 md:py-24">
        <div className="grid gap-8 lg:grid-cols-2 lg:gap-16">
          <motion.div {...revealProps}>
            <p className="jw-home-eyebrow text-xs font-medium uppercase tracking-widest text-muted-foreground">The purpose</p>
            <h2 id="about-jalwatch" className="jw-home-heading font-heading mt-4 max-w-xl text-3xl leading-tight font-medium sm:text-4xl tracking-tight md:text-5xl">
              A clearer picture of groundwater in Keralam.
            </h2>
          </motion.div>
          <motion.div {...revealProps} className="self-end text-base leading-relaxed text-muted-foreground md:text-lg">
            <p>Groundwater is largely hidden from view. JalWatch brings historical observations, rainfall and seasonal patterns together to make changes at monitored locations easier to understand.</p>
            <p className="mt-4">It is an experimental machine learning project designed for groundwater awareness, not a substitute for field assessment.</p>
            <Link to="/about" className="jw-home-link mt-6 inline-flex items-center gap-2 text-sm font-medium text-foreground underline-offset-4 hover:underline">About the project <ArrowUpRight size={16} aria-hidden="true" /></Link>
          </motion.div>
        </div>
        </div>
      </section>

      <section aria-labelledby="how-it-works" className="border-y border-border">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 md:px-12 md:py-24">
          <motion.div {...revealProps}>
            <p className="jw-home-eyebrow text-xs font-medium uppercase tracking-widest text-muted-foreground">The process</p>
            <h2 id="how-it-works" className="jw-home-heading font-heading mt-4 text-3xl font-medium sm:text-4xl tracking-tight md:text-5xl">How JalWatch works.</h2>
          </motion.div>
          <ol className="mt-9 divide-y divide-border border-y border-border">
            {steps.map(step => (
              <motion.li key={step.number} {...revealProps} className="jw-process-row py-6 md:py-8">
                <span className="jw-process-number text-muted-foreground">{step.number}</span>
                <h3 className="font-heading min-w-0 text-xl leading-snug font-medium md:text-2xl">{step.title}</h3>
                <p className="min-w-0 leading-relaxed text-muted-foreground">{step.text}</p>
              </motion.li>
            ))}
          </ol>
        </div>
      </section>

      <section aria-labelledby="explore-jalwatch" className="mx-auto max-w-7xl px-4 py-12 sm:px-6 md:px-12 md:py-24">
        <motion.h2 {...revealProps} id="explore-jalwatch" className="jw-home-heading font-heading text-3xl font-medium sm:text-4xl tracking-tight md:text-5xl">Explore JalWatch.</motion.h2>
        <div className="mt-8 grid gap-8 md:grid-cols-2">
          <motion.article {...revealProps} className="border-t border-border pt-6">
            <h3 className="font-heading text-2xl font-medium">Groundwater forecasts</h3>
            <p className="mt-3 max-w-lg leading-relaxed text-muted-foreground">Check data availability and get a Normal, Moderate or High relative seasonal risk forecast for a selected station.</p>
            <Link to="/forecast" className="jw-home-link mt-5 inline-flex items-center gap-2 rounded-full bg-primary px-5 py-3 text-sm font-medium text-primary-foreground">Explore forecasts <ArrowUpRight size={17} aria-hidden="true" /></Link>
          </motion.article>
          <motion.article {...revealProps} className="border-t border-border pt-6">
            <h3 className="font-heading text-2xl font-medium">Station insights</h3>
            <p className="mt-3 max-w-lg leading-relaxed text-muted-foreground">Browse monitoring locations and investigate their actual recorded groundwater depth and rainfall over time.</p>
            <Link to="/stations" className="jw-home-link mt-5 inline-flex items-center gap-2 rounded-full border border-border px-5 py-3 text-sm font-medium hover:bg-muted">Explore stations <ArrowUpRight size={17} aria-hidden="true" /></Link>
          </motion.article>
        </div>
        <p className="mt-10 border-t border-border pt-5 text-sm text-muted-foreground">Forecast availability varies by station and depends on the latest validated observations. A historical record is not a guarantee that a forecast is available.</p>
      </section>
      </div>
    </main>
  )
}
