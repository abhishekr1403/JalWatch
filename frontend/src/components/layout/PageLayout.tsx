import { Outlet } from "react-router-dom"
import { TextureLayer } from "@/components/effects/Atmosphere"

export default function PageLayout() {
  return (
    <div className="jw-page-shell relative isolate min-h-screen pt-[88px] text-foreground">
      <TextureLayer />
      <Outlet />
    </div>
  )
}