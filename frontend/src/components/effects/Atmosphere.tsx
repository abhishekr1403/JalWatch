import { Component, lazy, Suspense, useEffect, useRef, useState, type ComponentType, type ReactNode } from "react"
import { BackgroundImageTexture } from "@/components/ui/bg-image-texture"

// The selected official React Bits TypeScript/Tailwind component is installed
// in this folder with shadcn. Only load it when the relevant section is visible.
type GrainProps = {
  colors: string[]
  type?: "linear" | "radial"
  angle?: number
  grainAmount?: number
  speed?: number
  lightMode?: boolean
  softness?: number
  flow?: number
  silk?: number
  grainAnimated?: boolean
  interactive?: boolean
  clickSwirl?: boolean
  intro?: boolean
  dpr?: number
}
const source = import.meta.glob(["./**/Grainient.tsx", "./**/grainient.tsx"], { import: "default" })
const loader = Object.values(source)[0]
const Grainient = loader ? lazy(async () => ({ default: (await loader()) as ComponentType<GrainProps> })) : null
const lightColors = ["#283a33", "#344e40", "#466653", "#56715d", "#304539"]
const darkColors = ["#1b2b25", "#263e32", "#365542", "#496955", "#24382d"]
const heroLightColors = ["#e2ebdf", "#d5e5d6", "#adc8b5", "#c0d4c4", "#e2ebdf"]
const heroDarkColors = ["#101c19", "#20372e", "#34594a", "#477d6b", "#182a24"]

class EffectBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() { return this.state.failed ? null : this.props.children }
}

export function TextureLayer() {
  return (
    <div className="jw-texture-layer" aria-hidden="true">
      <BackgroundImageTexture variant="groovepaper" opacity={0.12} className="h-full w-full" />
    </div>
  )
}

export function Atmosphere({ variant = "intro" }: { variant?: "intro" | "hero" }) {
  const ref = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(false)
  const [eligible, setEligible] = useState(false)
  const [dark, setDark] = useState(() => document.documentElement.classList.contains("dark"))

  useEffect(() => {
    const device = window.matchMedia("(min-width: 768px) and (prefers-reduced-motion: no-preference)")
    const check = () => setEligible(device.matches && !document.hidden && Boolean(window.WebGL2RenderingContext))
    check()
    device.addEventListener("change", check)
    document.addEventListener("visibilitychange", check)
    const theme = new MutationObserver(() => setDark(document.documentElement.classList.contains("dark")))
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] })
    let observer: IntersectionObserver | undefined
    if ("IntersectionObserver" in window && ref.current) {
      observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { rootMargin: "80px" })
      observer.observe(ref.current)
    }
    return () => {
      device.removeEventListener("change", check)
      document.removeEventListener("visibilitychange", check)
      theme.disconnect()
      observer?.disconnect()
    }
  }, [])

  return (
    <div ref={ref} className={`jw-atmosphere ${variant === "hero" ? "jw-atmosphere--hero" : ""}`} aria-hidden="true">
      {Grainient && eligible && visible && (
        <EffectBoundary>
          <Suspense fallback={null}>
            <Grainient
              colors={variant === "hero" ? (dark ? heroDarkColors : heroLightColors) : (dark ? darkColors : lightColors)}
              type="linear"
              angle={55}
              softness={1}
              flow={0.4}
              silk={0.12}
              grainAmount={0.075}
              speed={0.16}
              grainAnimated={false}
              interactive={false}
              clickSwirl={false}
              intro={false}
              dpr={1.25}
              lightMode={false}
            />
          </Suspense>
        </EffectBoundary>
      )}
    </div>
  )
}
