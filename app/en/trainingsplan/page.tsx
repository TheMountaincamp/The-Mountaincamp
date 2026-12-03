import type { Metadata } from "next"
import Page from "@/app/trainingsplan/page"
import { pageMetadata, jsonLd, SITE_URL } from "@/app/lib/seo"

export const metadata: Metadata = pageMetadata({
  path: "/trainingsplan",
  bilingual: "en",
  title: "Trail running training plan for beginners: free PDF",
  description:
    "Free trail running training plan for beginners and intermediate runners: week by week with base runs, hill intervals and strength training. As a PDF by email.",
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
