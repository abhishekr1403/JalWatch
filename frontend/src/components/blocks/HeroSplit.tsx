// Text-first split composition adapted from the free Shadcnblocks Hero 1.
// https://www.shadcnblocks.com/block/hero1
// Adapted to Vite, React Router, JalWatch's theme and its custom watershed asset.
import { motion, useReducedMotion, type Variants } from "framer-motion"
import { ArrowRight } from "lucide-react"
import { Link } from "react-router-dom"
import { Atmosphere, TextureLayer } from "@/components/effects/Atmosphere"

const group: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.09, delayChildren: 0.08 } },
}
const entrance: Variants = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] } },
}
const artwork: Variants = {
  hidden: { opacity: 0, y: 12, scale: 0.985 },
  show: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.7, ease: [0.22, 1, 0.36, 1] } },
}
const stats = [
  { value: "14 days", label: "Forecast horizon" },
  { value: "100", label: "Stations evaluated" },
  { value: "3", label: "Risk classes" },
]

export default function HeroSplit() {
  const reduced = useReducedMotion()
  const initial = reduced ? false : "hidden"

  return (
    <section className="jw-split-hero relative isolate overflow-hidden" aria-labelledby="hero-heading">
      <Atmosphere variant="hero" />
      <TextureLayer />
      <div className="jw-split-container relative mx-auto max-w-7xl px-4 sm:px-6 md:px-12">
        <div className="jw-split-grid">
          <motion.div variants={group} initial={initial} animate="show" className="jw-split-copy min-w-0">
            <motion.p variants={entrance} className="jw-split-eyebrow font-medium uppercase">
              Groundwater intelligence for Keralam
            </motion.p>
            <motion.h1 id="hero-heading" variants={entrance} className="jw-split-heading font-heading tracking-tight">
              Understand the <span className="jw-split-emphasis">water beneath us.</span>
            </motion.h1>
            <motion.p variants={entrance} className="jw-split-description text-muted-foreground">
              Explore groundwater conditions and anticipate seasonal risk through machine learning, historical observations and rainfall data.
            </motion.p>
            <motion.div variants={entrance} className="jw-split-actions">
              <Link to="/forecast" className="jw-split-primary inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-medium text-primary-foreground">
                Explore forecasts <ArrowRight size={17} aria-hidden="true" />
              </Link>
              <Link to="/stations" className="jw-split-secondary inline-flex min-h-12 items-center justify-center rounded-full border border-border px-6 py-3 text-sm font-medium">
                Station insights
              </Link>
            </motion.div>
          </motion.div>

          <motion.figure variants={artwork} initial={initial} animate="show" className="jw-split-artwork relative min-w-0">
            <img
              src={`${import.meta.env.BASE_URL}images/jalwatch-landscape-art.webp`}
              alt="Editorial landscape illustration of Keralam, with forested hills, coconut palms and a winding river."
              fetchPriority="high"
              width={1448}
              height={1086}
              className="jw-split-landscape h-auto w-full object-contain"
            />
          </motion.figure>
        </div>
        <motion.dl variants={group} initial={initial} animate="show" className="jw-split-stats">
          {stats.map(({ value, label }) => (
            <motion.div key={label} variants={entrance} className="min-w-0">
              <dt className="text-xs leading-snug text-muted-foreground sm:text-sm">{label}</dt>
              <dd className="font-heading mt-1.5 font-semibold tracking-tight tabular-nums">{value}</dd>
            </motion.div>
          ))}
        </motion.dl>
      </div>
    </section>
  )
}
