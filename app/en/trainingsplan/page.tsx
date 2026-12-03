import type { Metadata } from "next"
import Page from "@/app/trainingsplan/page"
import { pageMetadata, jsonLd, SITE_URL } from "@/app/lib/seo"

export const metadata: Metadata = pageMetadata({
  path: "/trainingsplan",
  bilingual: "en",
  title: "Trail running training plan for Mountaincamp",
  description:
    "Free trail running training plan up to Mountaincamp in August 2027: matched to your level, with base runs, intervals and strength training. Sent by email.",
})

const breadcrumbs = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    { "@type": "ListItem", position: 1, name: "Mountaincamp", item: `${SITE_URL}/en` },
    { "@type": "ListItem", position: 2, name: "Training plan", item: `${SITE_URL}/en/trainingsplan` },
  ],
}

export default function EnPage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(breadcrumbs)} />
      <Page />
    </>
  )
}
