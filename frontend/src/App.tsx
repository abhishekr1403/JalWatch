import { lazy, Suspense, useEffect } from "react"
import {
  BrowserRouter,
  Link,
  Route,
  Routes,
  useLocation,
} from "react-router-dom"

import PageLayout from "@/components/layout/PageLayout"
import Header from "@/components/layout/Header"
import Footer from "@/components/layout/Footer"

import HomePage from "@/pages/HomePage"
import ForecastPage from "@/pages/ForecastPage"
import AboutPage from "@/pages/AboutPage"

const StationInsightsPage = lazy(
  () => import("@/pages/StationInsightsPage")
)

function ScrollToTop() {
  const { pathname } = useLocation()

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return null
}

function NotFound() {
  return (
    <main className="mx-auto max-w-7xl px-6 py-16">
      <h1 className="font-heading text-4xl font-semibold">
        Page not found
      </h1>

      <Link
        className="mt-6 inline-block underline"
        to="/"
      >
        Return home
      </Link>
    </main>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />

      <Header />

      <Suspense
        fallback={
          <p role="status" className="px-6 pt-28 pb-12">
            Loading page…
          </p>
        }
      >
        <Routes>
          <Route path="/" element={<HomePage />} />

          <Route element={<PageLayout />}>
            <Route path="/forecast" element={<ForecastPage />} />

            <Route
              path="/stations"
              element={<StationInsightsPage />}
            />

            <Route
              path="/stations/:stationId"
              element={<StationInsightsPage />}
            />

            <Route path="/about" element={<AboutPage />} />

            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </Suspense>

      <Footer />
    </BrowserRouter>
  )
}