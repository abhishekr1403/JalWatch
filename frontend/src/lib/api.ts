// The frontend talks to the same-origin Vite proxy during development.
// Production can use the same-origin API or an explicitly configured base URL.
const API_BASE = (import.meta.env.VITE_API_BASE_URL || "/api/v1").replace(/\/$/, "")

export type RiskClass = "Normal" | "Moderate" | "High"

export interface Station {
  station_id: string
  station_name: string
  district: string
  district_code: string
  latitude: number
  longitude: number
}

export interface StationAvailability {
  station_id: string
  available: boolean
  forecast_origin: string | null
  reason: string | null
  historical_forecast_origin?: string | null
}

export interface Prediction {
  station_id: string
  risk_class: RiskClass
  class_scores: Record<RiskClass, number>
  forecast_origin: string
  target_start_date: string
  target_end_date: string
  model_version: string
  data_status: string
  limitations: string[]
}

export class ApiError extends Error {
  readonly status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = "ApiError"
    this.status = status
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response
  try {
    response = await fetch(`${API_BASE}${path}`, init)
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") throw error
    throw new ApiError("Unable to reach JalWatch. Check that the backend is running.", 0)
  }

  if (!response.ok) {
    let message = `Request failed (HTTP ${response.status}).`
    try {
      const body: unknown = await response.json()
      if (typeof body === "object" && body !== null && "detail" in body && typeof body.detail === "string") {
        message = body.detail
      }
    } catch { /* Non-JSON error, e.g. a proxy response. */ }
    throw new ApiError(message, response.status)
  }
  try {
    return (await response.json()) as T
  } catch {
    throw new ApiError("The API did not return JSON. Check the backend and proxy configuration.", response.status)
  }
}

export const getStations = (signal?: AbortSignal) =>
  request<Station[]>("/stations", { signal })

export const getStationAvailability = (stationId: string, signal?: AbortSignal) =>
  request<StationAvailability>(`/stations/${encodeURIComponent(stationId)}/availability`, { signal })

export const predictGroundwaterRisk = (stationId: string, signal?: AbortSignal, allowStale = false) =>
  request<Prediction>("/predictions", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ station_id: stationId, ...(allowStale ? { allow_stale: true } : {}) }),
    signal,
  })

export interface HistoryPoint {
  date: string
  groundwater_depth_m: number | null
  precipitation_mm: number | null
  quality_pass: boolean
}

export interface StationHistory {
  station_id: string
  start_date: string
  end_date: string
  latest_valid_groundwater_date: string | null
  latest_weather_date: string | null
  observations: HistoryPoint[]
}

export const getStationHistory = (stationId: string, days: number, signal?: AbortSignal) =>
  request<StationHistory>(`/stations/${encodeURIComponent(stationId)}/history?days=${days}`, { signal })
