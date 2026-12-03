import type { Metadata } from "next"
import { pageMetadata, breadcrumb, jsonLd } from "@/app/lib/seo"

export const metadata: Metadata = pageMetadata({
  path: "/trainingsplan",
  bilingual: "de",
  title: "Trailrunning Trainingsplan für das Mountaincamp",
  description:
    "Kostenloser Trailrunning Trainingsplan bis zum Mountaincamp im August 2027: passend zu deinem Niveau, mit Grundlage, Intervallen und Krafttraining. Per Mail.",
})

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(breadcrumb("Trainingsplan", "/trainingsplan"))} />
      {children}
    </>
  )
}
