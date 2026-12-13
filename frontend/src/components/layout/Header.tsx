import { useEffect, useState } from "react"
import { Link, NavLink, useLocation } from "react-router-dom"
import { ArrowRight, Droplets, Menu, Moon, Sun, X } from "lucide-react"
import { MotionConfig } from "motion/react"
import { NavBody, MobileNav, MobileNavHeader, MobileNavMenu } from "@/components/ui/resizable-navbar"

const navigation = [
  { label: "HOME", path: "/" },
  { label: "FORECAST", path: "/forecast" },
  { label: "STATION INSIGHTS", path: "/stations" },
  { label: "ABOUT", path: "/about" },
]

function ThemeToggle({ dark, toggle }: { dark: boolean; toggle: () => void }) {
  return (
    <button type="button" onClick={toggle} aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
      title={dark ? "Switch to light mode" : "Switch to dark mode"}
      className="jw-header-control grid size-9 shrink-0 place-items-center rounded-full border border-white/20 text-white hover:bg-white/10">
      {dark ? <Sun size={17} /> : <Moon size={17} />}
    </button>
  )
}

export default function Header() {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains("dark"))
  function toggleTheme() {
    const next = !dark
    document.documentElement.classList.toggle("dark", next)
    document.documentElement.style.colorScheme = next ? "dark" : "light"
    try { localStorage.setItem("jalwatch-theme", next ? "dark" : "light") } catch { /* optional */ }
    setDark(next)
  }
  const { pathname } = useLocation()
  const [menuPath, setMenuPath] = useState<string | null>(null)
  const [scrolled, setScrolled] = useState(() => window.scrollY > 48)
  const open = menuPath === pathname
  const compact = pathname !== "/" || scrolled
  const surface = compact || open ? "jw-nav-glass" : "jw-nav-clear"
  useEffect(() => {
    function onScroll() { setScrolled(window.scrollY > 48) }
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])

  const close = () => setMenuPath(null)
  const brand = (
    <Link to="/" onClick={close} className="relative z-10 flex items-center gap-2 text-white">
      <Droplets className="size-7 shrink-0" />
      <span className="text-[17px] font-medium tracking-wide">JalWatch</span>
    </Link>
  )

  return (
    <MotionConfig reducedMotion="user">
      <header className="jw-site-header fixed inset-x-0 top-1 z-50 px-3 sm:top-2 sm:px-6 md:px-10" aria-label="Site header">
        <NavBody visible={compact} className={`jw-nav-desktop ${surface} max-w-[1800px] gap-3 rounded-full px-4 py-1.5`}>
          {brand}
          <nav aria-label="Main navigation" className="flex items-center gap-5 xl:gap-8">
            {navigation.map(({ label, path }) => (
              <NavLink key={path} to={path} end={path === "/"} onClick={close}
                className={({ isActive }) => `jw-nav-link relative whitespace-nowrap py-2 text-[11px] font-medium tracking-[0.07em] xl:text-xs ${isActive ? "text-white" : "text-white/70 hover:text-white"}`}>
                {label}
              </NavLink>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <ThemeToggle dark={dark} toggle={toggleTheme} />
            <Link to="/forecast" onClick={close} className="jw-nav-cta group flex shrink-0 items-center gap-2 rounded-full bg-[#f4f5ef] px-4 py-2 text-xs font-medium text-[#101c19] transition-colors hover:bg-[#a7c8b4]">
              Check risk <ArrowRight size={15} className="transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>
        </NavBody>
        <MobileNav visible={compact} className={`jw-nav-mobile ${surface} py-1.5`}>
          <MobileNavHeader>
            {brand}
            <div className="flex items-center gap-2">
              <ThemeToggle dark={dark} toggle={toggleTheme} />
              <button type="button" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open}
                aria-controls="jw-mobile-menu" onClick={() => setMenuPath(open ? null : pathname)}
                className="jw-header-control grid size-9 place-items-center rounded-full border border-white/20 text-white">
                {open ? <X size={19} /> : <Menu size={19} />}
              </button>
            </div>
          </MobileNavHeader>
          <MobileNavMenu isOpen={open} onClose={close} className="jw-mobile-menu top-14 rounded-2xl bg-[#101C19] p-4 text-white">
            <nav id="jw-mobile-menu" aria-label="Mobile navigation" className="flex w-full flex-col gap-1" onKeyDown={e => { if (e.key === "Escape") close() }}>
              {navigation.map(({ label, path }) => (
                <NavLink key={path} to={path} end={path === "/"} onClick={close} className="rounded-md px-4 py-3 text-sm text-white hover:bg-white/10">{label}</NavLink>
              ))}
              <Link to="/forecast" onClick={close} className="jw-nav-cta mt-2 flex items-center justify-center gap-2 rounded-full bg-[#f4f5ef] px-4 py-3 text-sm font-medium text-[#101c19]">Check risk <ArrowRight size={16} /></Link>
            </nav>
          </MobileNavMenu>
        </MobileNav>
      </header>
    </MotionConfig>
  )
}
