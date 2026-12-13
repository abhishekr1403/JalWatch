// Adapted from Watermelon UI Hero 35 (MIT).
// Original cinematic layout: https://registry.watermelon.sh/block/hero-35
import { motion, useReducedMotion, type Variants } from "framer-motion"
import { ArrowRight } from "lucide-react"
import { useNavigate } from "react-router-dom"

const titleWords = ["Understand", "the", "water", "beneath", "us."]

// A short, cinematic focus-in: keep the final headline crisp, never looping.
const titleContainerVariants: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.055, delayChildren: 0.08 } },
}
const titleWordVariants: Variants = {
  hidden: { opacity: 0.18, y: 15, filter: "blur(5px)" },
  show: {
    opacity: 1, y: 0, filter: "blur(0px)",
    transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] },
  },
}
const statsVariants: Variants = {
  hidden: { opacity: 0, y: 10 },
  show: {
    opacity: 1, y: 0,
    transition: { duration: 0.45, delay: 0.38, ease: [0.22, 1, 0.36, 1] },
  },
}
const rightContainerVariants: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.1, delayChildren: 0.2 } },
}
const rightItemVariants: Variants = {
  hidden: { opacity: 0, y: 10 },
  show: {
    opacity: 1, y: 0,
    transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] },
  },
}

export default function Hero35() {
  const navigate = useNavigate()
  const reduced = useReducedMotion()
  const initial = reduced ? false : "hidden"

  return (
    <section aria-labelledby="hero-heading"
      className="jw-cinematic-hero relative min-h-svh w-full overflow-hidden font-sans antialiased selection:bg-white/30 selection:text-white">
      <div className="jw-hero-visual absolute inset-0 z-0">
        <img src={`${import.meta.env.BASE_URL}images/kerala-backwaters.webp`} alt=""
          fetchPriority="high" className="h-full w-full object-cover" />
        <div aria-hidden="true" className="jw-hero-contrast absolute inset-0" />
        <div aria-hidden="true" className="jw-hero-blur" />
      </div>

      <div className="jw-hero-content relative z-10 mx-auto flex min-h-svh w-full max-w-[1800px] flex-col justify-end px-4 pt-28 pb-8 sm:px-6 md:px-12 md:pb-12">
        {/* The original Hero 35 bottom-aligned layout. */}
        <div className="jw-hero-columns flex flex-col items-end justify-between gap-8 pb-8 lg:flex-row lg:gap-12">
          <div className="jw-hero-primary flex w-full min-w-0 flex-col gap-8 lg:w-1/2 lg:gap-12" style={{ perspective: "800px" }}>
            <motion.h1 id="hero-heading" aria-label="Understand the water beneath us." variants={titleContainerVariants} initial={initial} animate="show"
              className="jw-hero-headline font-heading text-[clamp(2.3rem,7vw,5rem)] leading-[1.05] font-medium tracking-tight text-white">
              {titleWords.map((word, i) => (
                <motion.span key={word} aria-hidden="true" variants={titleWordVariants} className="mr-[0.22em] inline-block last:mr-0">
                  {word}{i < titleWords.length - 1 ? " " : ""}
                </motion.span>
              ))}
            </motion.h1>

            <motion.div variants={statsVariants} initial={initial} animate="show" className="jw-hero-stats flex flex-wrap gap-5 sm:gap-16">
              {[
                { value: "14 Days", label: "Forecast horizon" },
                { value: "100", label: "Evaluated stations" },
              ].map(({ value, label }) => (
                <div key={label} className="flex flex-col gap-2">
                  <div className="flex items-center gap-2 text-white">
                    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="currentColor" className="opacity-80">
                      <circle cx="4" cy="4" r="1.5" /><circle cx="12" cy="4" r="1.5" />
                      <circle cx="4" cy="12" r="1.5" /><circle cx="12" cy="12" r="1.5" />
                    </svg>
                    <span className="text-[1.25rem] font-medium tracking-wide tabular-nums">{value}</span>
                  </div>
                  <span className="ml-6 text-[14px] font-medium text-white/95">{label}</span>
                </div>
              ))}
            </motion.div>
          </div>

          <motion.div variants={rightContainerVariants} initial={initial} animate="show"
            className="jw-hero-secondary flex w-full min-w-0 flex-col items-start gap-5 lg:w-[450px] lg:gap-8">
            <motion.p variants={rightItemVariants} className="jw-hero-description text-[1.125rem] leading-[1.6] font-normal text-pretty text-white">
              Explore Keralam's groundwater conditions and anticipate seasonal groundwater risk through machine learning, historical observations and rainfall data.
            </motion.p>
            <motion.button variants={rightItemVariants} type="button" onClick={() => navigate("/forecast")}
              className="jw-hero-cta group flex min-h-[40px] items-center gap-2 rounded-full bg-zinc-200 px-7 py-3.5 text-[15px] font-medium text-black shadow-[inset_0_-2px_0px_rgba(0,0,0,0.2),inset_0_2px_0px_rgba(255,255,255,0.2)] transition-all hover:bg-white/90 active:scale-[0.96]">
              Explore forecasts
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
            </motion.button>
          </motion.div>
        </div>
      </div>
      {/* The photo has a separate continuation below the original hero viewport. */}
      <div aria-hidden="true" className="jw-hero-tail" />
    </section>
  )
}
