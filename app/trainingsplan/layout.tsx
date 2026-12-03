import type { Metadata } from "next"
import { pageMetadata, breadcrumb, jsonLd } from "@/app/lib/seo"

export const metadata: Metadata = pageMetadata({
  path: "/trainingsplan",
  bilingual: "de",
  title: "Trainingsplan Trailrunning für Anfänger: kostenlos als PDF",
  description:
    "Kostenloser Trailrunning Trainingsplan für Anfänger und Fortgeschrittene: Woche für Woche mit Grundlage, Bergintervallen und Krafttraining. Als PDF per Mail.",
})

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(breadcrumb("Trainingsplan", "/trainingsplan"))} />
      {children}
    </>
  )
}
