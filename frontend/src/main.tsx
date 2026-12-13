import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import "@fontsource-variable/geist"
import "@fontsource-variable/manrope"
import "./index.css"
import "./styles/jalwatch.css"
import App from "./App"

let savedTheme: string | null = null
try { savedTheme = localStorage.getItem("jalwatch-theme") } catch { /* Optional persistence */ }
const dark = savedTheme === "dark" ||
  (savedTheme !== "light" && window.matchMedia("(prefers-color-scheme: dark)").matches)

document.documentElement.classList.toggle("dark", dark)
document.documentElement.style.colorScheme = dark ? "dark" : "light"
document.title = "JalWatch - Groundwater Intelligence For Keralam"

const root = document.getElementById("root")
if (!root) throw new Error("Missing application root")
createRoot(root).render(<StrictMode><App /></StrictMode>)
