"use client"

import { tx } from "@/app/lib/texts"
import { useSiteConfig } from "@/contexts/site-config-context"

import { useState, useEffect, useRef } from "react"
import Image from "next/image"
import Link from "@/app/components/locale-link"
import { motion, useScroll, useTransform, AnimatePresence } from "framer-motion"
import {
  Mountain,
  Flame,
  Sparkles,
  Music,
  ArrowRight,
  ChevronDown,
  Calendar,
  MapPin,
  Menu,
  X,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { useMobile } from "@/hooks/use-mobile"
import { useLanguage } from "@/contexts/language-context"

import FeatureCard from "@/app/components/feature-card"
import SectionTitle from "@/app/components/section-title"
import ActivityCardMobile from "@/app/components/activity-card-mobile"
import LanguageSwitcher from "@/app/components/language-switcher"
import NotifySignupForm from "@/app/components/notify-signup-form"
import EarlyBirdBanner from "@/app/components/early-bird-banner"
import TicketProgressSection from "@/app/components/ticket-progress-section"
import ImageWithFallback from "@/app/components/image-with-fallback"
import ImagePreloader from "@/app/components/image-preloader"
import Marquee from "@/app/components/marquee"
import SplitImageSlider from "@/app/components/split-image-slider"
import PreloadLink from "@/app/components/preload-link"
import TestimonialSlider from "@/app/components/testimonial-slider"
import InstagramReelsSection from "@/app/components/instagram-reels-section"
import FAQSection from "@/app/components/faq-section"
import RouteOverviewSection from "@/app/components/route-overview-section"
import MasonryGallery from "@/app/components/masonry-gallery"
import { getOverallPhase, PHASE_2_LABEL, NEXT_LAUNCH_LABEL, TICKET_URL, getPhaseState, type OverallPhase, type SalePhaseConfig } from "@/app/lib/early-bird"

const SECTION_IMAGES = ["/images/mountaincamp-logo-white.png"]
const HOUSE_PAGE_IMAGES = ["/images/mountain-lodge.jpeg"]
const TRAILS_PAGE_IMAGES = ["/images/mountain-trail-runner.jpeg", "/images/trail-runners-group.jpeg"]

const PARTNERS = [
  { src: "/images/partner-1.png", alt: "KRAFT. - Partner des Mountaincamp Trailrunning Camps" },
  { src: "/images/partner-2.png", alt: "Powerbar - Sponsor des Mountaincamp Trailrunning Camps" },
  { src: "/images/partner-3.png", alt: "Altra Running - Partner des Mountaincamp Trailrunning Camps" },
  { src: "/images/partner-4.png", alt: "Midnight Runners - Partner des Mountaincamp Trailrunning Camps" },
  { src: "/images/partner-5.png", alt: "Lebe Pur - Partner des Mountaincamp Trailrunning Camps" },
  { src: "/images/partner-therabody.png", alt: "Therabody - Sponsor des Mountaincamp Trailrunning Camps" },
  { src: "/images/partner-leki.png", alt: "Leki - Sponsor des Mountaincamp Trailrunning Camps" },
  { src: "/images/partner-koro.png", alt: "KoRo - Sponsor des Mountaincamp Trailrunning Camps" },
  { src: "/images/partner-sebamed.png", alt: "Sebamed - Sponsor des Mountaincamp Trailrunning Camps" },
  { src: "/images/partner-suunto.png", alt: "Suunto - Sponsor des Mountaincamp Trailrunning Camps" },
  { src: "/images/partner-7.png", alt: "Early Birds - Partner des Mountaincamp Trailrunning Camps" },
  { src: "/images/partner-8.png", alt: "Incylence - Partner des Mountaincamp Trailrunning Camps" },
]

function PartnerCarousel() {
  const trackRef = useRef<HTMLDivElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const posRef = useRef(0)
  const rafRef = useRef<number>(0)
  const [scales, setScales] = useState<number[]>(PARTNERS.map(() => 1))
  const itemRefs = useRef<(HTMLDivElement | null)[]>([])

  useEffect(() => {
    const track = trackRef.current
    const container = containerRef.current
    if (!track || !container) return

    const speed = 0.6 // px per frame — slower on all devices

    function animate() {
      posRef.current += speed
      const half = track!.scrollWidth / 2
      if (posRef.current >= half) posRef.current = 0
      track!.style.transform = `translateX(-${posRef.current}px)`

      // Compute scale for each item based on distance from center
      const containerRect = container!.getBoundingClientRect()
      const centerX = containerRect.left + containerRect.width / 2
      const newScales = itemRefs.current.slice(0, PARTNERS.length).map((el) => {
        if (!el) return 1
        const rect = el.getBoundingClientRect()
        const itemCenterX = rect.left + rect.width / 2
        const dist = Math.abs(centerX - itemCenterX)
        const maxDist = containerRect.width / 2
        const ratio = Math.max(0, 1 - dist / maxDist)
        return 1 + ratio * 0.45 // max scale 1.45
      })
      setScales(newScales)

      rafRef.current = requestAnimationFrame(animate)
    }

    rafRef.current = requestAnimationFrame(animate)
    return () => cancelAnimationFrame(rafRef.current)
  }, [])

  // Duplicate list for seamless loop
  const allPartners = [...PARTNERS, ...PARTNERS]

  return (
    <div ref={containerRef} className="overflow-hidden">
      <div
        ref={trackRef}
        className="flex items-center gap-10 md:gap-20"
        style={{ width: "max-content", willChange: "transform" }}
      >
        {allPartners.map((partner, idx) => {
          const originalIdx = idx % PARTNERS.length
          const scale = scales[originalIdx] ?? 1
          return (
            <div
              key={idx}
              ref={(el) => { if (idx < PARTNERS.length) itemRefs.current[idx] = el }}
              className="flex h-24 md:h-32 shrink-0 items-center justify-center"
              style={{
                transform: `scale(${scale})`,
                transition: "transform 0.15s ease-out",
              }}
            >
              <Image
                src={partner.src}
                alt={partner.alt}
                width={220}
                height={90}
                className="w-auto object-contain opacity-70 hover:opacity-100 h-16 md:h-24"
                loading="lazy"
                sizes="(max-width: 768px) 160px, 220px"
              />
            </div>
          )
        })}
      </div>
    </div>
  )
}

/**
 * Text der Buchungsbox: nennt Enddatum und Ersparnis der laufenden Preisphase.
 * Läuft keine Phase mit Enddatum, kommt ein neutraler Satz.
 */
// @block 15 Anmeldung
function bookingBoxText(lang: "de" | "en", SALE_PHASES: SalePhaseConfig[]) {
  const now = Date.now()
  const live = SALE_PHASES.find((p) => p.price !== null && getPhaseState(p, now) === "live")
  const later = Math.max(...SALE_PHASES.map((p) => p.price ?? 0))
  const save = live?.price != null ? later - live.price : 0
  if (!live?.end || save <= 0) {
    return tx(lang, "start.sichere-dir-deinen-spot-im-trailrunning", "Sichere dir deinen Spot im Trailrunning Camp 2027.", "Secure your spot at the trail running camp 2027.")
  }
  const end = new Date(new Date(live.end).getTime() - 1)
  const date = new Intl.DateTimeFormat(lang === "de" ? "de-AT" : "en-GB", {
    timeZone: "Europe/Vienna",
    day: "numeric",
    month: lang === "de" ? "numeric" : "long",
  }).format(end)
  return lang === "de"
    ? `Bis zum ${date} gilt noch der Frühbucher-Preis. Sichere dir deinen Spot und spare ${save}\u00a0€.`
    : `The early booking price runs until ${date}. Secure your spot and save €${save}.`
}

export default function HomePageClient() {
  const siteConfig = useSiteConfig()
  const { t, language } = useLanguage()
  const isMobile = useMobile()

  const [currentActivityIndex, setCurrentActivityIndex] = useState(0)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [hasScrolled, setHasScrolled] = useState(false)
  // Aktuelle Höhe des Early-Bird-Banners (0, solange es ausgeblendet ist).
  // Der Header wird um diesen Wert nach unten versetzt, damit er nie vom
  // Banner verdeckt wird und das Menü immer nutzbar bleibt.
  const [bannerHeight, setBannerHeight] = useState(0)
  const [scrollY, setScrollY] = useState(0)
  useEffect(() => {
    const onScroll = () => setScrollY(window.scrollY)
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])

  // Solange kein Verkaufsfenster (Early Bird oder Phase 2) aktiv ist, führen
  // die "Jetzt anmelden"-Buttons zum Newsletter-Formular (#register). Läuft
  // der Ticketverkauf gerade, verlinken dieselben Buttons direkt zum
  // Ticketportal. Start mit false, damit Server- und Client-Markup beim
  // ersten Render identisch sind; der echte Wert wird nach dem Mount gesetzt.
  const [isBookable, setIsBookable] = useState(false)
  // Treibt die Beschriftung der mobilen Sticky-Bar ("Phase 2" / "Nächster
  // Launch" + Datum) an, damit sie nicht wie zuvor ein statisch
  // eingebranntes Datum zeigt, das nach Ablauf der Phase veraltet.
  const [salePhase, setSalePhase] = useState<OverallPhase>("phase2-upcoming")

  useEffect(() => {
    const updateBookable = () => {
      const phase = getOverallPhase()
      setSalePhase(phase)
      setIsBookable(phase === "earlybird-live" || phase === "phase2-live" || phase === "next-launch-live")
    }
    updateBookable()
    const interval = setInterval(updateBookable, 30_000)
    return () => clearInterval(interval)
  }, [])

  const videoRef = useRef<HTMLVideoElement>(null)
  const heroRef = useRef(null)

  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  })

  const heroTextY = useTransform(scrollYProgress, [0, 1], [0, 120])
  const heroOpacity = useTransform(scrollYProgress, [0, 0.6], [1, 0])
  const heroScale = useTransform(scrollYProgress, [0, 1], [1.1, 1.3])

  useEffect(() => {
    const playVideo = () => {
      if (videoRef.current) {
        videoRef.current.play().catch(() => { })
      }
    }

    playVideo()

    const handleInteraction = () => {
      playVideo()
      document.removeEventListener("touchstart", handleInteraction)
      document.removeEventListener("click", handleInteraction)
    }

    document.addEventListener("touchstart", handleInteraction, { once: true })
    document.addEventListener("click", handleInteraction, { once: true })

    return () => {
      document.removeEventListener("touchstart", handleInteraction)
      document.removeEventListener("click", handleInteraction)
    }
  }, [])

  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 100 && !hasScrolled) {
        setHasScrolled(true)
      }
      if (window.scrollY <= 100 && hasScrolled) {
        setHasScrolled(false)
      }
    }

    window.addEventListener("scroll", handleScroll)
    return () => window.removeEventListener("scroll", handleScroll)
  }, [hasScrolled])

  // @block 11 Erfahrungen
  const testimonials = [
    {
      quote:
        "THANK YOU!!! I am now officially obsessed with trail running. I really think that for such a huge group, the camp and the organisation was incredible.",
      name: "Gia",
      program: "Mountaincamp 2026",
      image: "/images/testimonials/gia.webp",
    },
    {
      quote:
        "The amazing runs in combination with great people and unique atmosphere. I loved that it was not all about being a good runner but having fun no matter your level.",
      name: "María",
      program: "Mountaincamp 2026",
      image: "/images/testimonials/maria.webp",
    },
    {
      question: "What would keep you from coming back?",
      quote: "Wenn ich nicht wüsste, dass die Buchung offen ist.",
      name: "Katharina",
      program: "Mountaincamp 2026",
      image: "/images/testimonials/katharina.webp",
    },
    {
      quote:
        "The great community: diverse, friendly, open to everyone and new people. I'll apply as a captain again, and no matter if I'll be chosen or not, I'm in!",
      name: "Alex",
      program: "Mountaincamp 2026",
      image: "/images/testimonials/alex.webp",
    },
  ]


  // @block 09 Eindrücke (Galerie)
  const galleryImages = [
    {
      src: "/images/camp-social-gathering.jpg",
      alt:
        tx(language, "start.trailrunning-camp-oesterreich-teilnehmer-auf-der", "Trailrunning Camp Österreich Teilnehmer auf der Terrasse der Lodge", "Trail running camp Austria participants socializing on lodge terrace"),
      caption: "Community Vibes",
    },
    {
      src: "/images/lodge-group-start.jpg",
      alt:
        tx(language, "start.trailrunning-camp-gruppe-an-der-berghuette", "Trailrunning Camp Gruppe an der Berghütte in Hochkrimml", "Trail running camp group gathered at mountain lodge in Hochkrimml"),
      caption: tx(language, "start.bereit-zum-laufen", "Bereit zum Laufen", "Ready to Run"),
    },
    {
      src: "/images/terrace-community-time.jpg",
      alt:
        tx(language, "start.trailrunning-camp-community-auf-der-terrasse", "Trailrunning Camp Community auf der Terrasse bei Sonnenuntergang", "Trail running camp community gathering on terrace at sunset"),
      caption: "Community Vibes",
    },
    {
      src: "/images/gallery/summit-celebration-dancing.jpg",
      alt:
        tx(language, "start.trailrunner-tanzen-und-feiern-gemeinsam-auf", "Trailrunner tanzen und feiern gemeinsam auf dem Gipfel", "Trail runners dancing and celebrating together on the summit"),
      caption: tx(language, "start.gipfel-party", "Gipfel-Party", "Summit Party"),
    },
    {
      src: "/images/gallery/summit-cross-cheering.jpg",
      alt:
        tx(language, "start.laeufer-jubeln-gemeinsam-am-gipfelkreuz", "Läufer jubeln gemeinsam am Gipfelkreuz", "Runners cheering together at the summit cross"),
      caption: tx(language, "start.gipfelglueck", "Gipfelglück", "Summit Joy"),
    },
    {
      src: "/images/gallery/mountain-lake-jump.jpg",
      alt:
        tx(language, "start.teilnehmer-springen-ausgelassen-in-einen-bergsee", "Teilnehmer springen ausgelassen in einen Bergsee", "Participants jumping joyfully into a mountain lake"),
      caption: tx(language, "start.erfrischung-im-bergsee", "Erfrischung im Bergsee", "Mountain Lake Refresh"),
    },
    {
      src: "/images/gallery/group-friends-summit.jpg",
      alt:
        tx(language, "start.gruppe-von-freunden-lacht-gemeinsam-auf", "Gruppe von Freunden lacht gemeinsam auf einem Berggipfel", "Group of friends laughing together on a mountain summit"),
      caption: tx(language, "start.neue-freundschaften", "Neue Freundschaften", "New Friendships"),
    },
    {
      src: "/images/gallery/campfire-marshmallow-evening.jpg",
      alt:
        tx(language, "start.teilnehmerin-lacht-am-lagerfeuer-beim-marshmallo", "Teilnehmerin lacht am Lagerfeuer beim Marshmallow-Rösten", "Participant laughing by the campfire while roasting marshmallows"),
      caption: tx(language, "start.lagerfeuerabend", "Lagerfeuerabend", "Campfire Evening"),
    },
    {
      src: "/images/gallery/runners-resting-altra-poufs.jpg",
      alt:
        tx(language, "start.trailrunner-ruhen-sich-auf-sitzsaecken-an", "Trailrunner ruhen sich auf Sitzsäcken an der Verpflegungsstation aus", "Trail runners resting on beanbag seats at an aid station"),
      caption: tx(language, "start.kurze-pause", "Kurze Pause", "Quick Break"),
    },
    {
      src: "/images/gallery/runner-group-closeup.jpg",
      alt:
        tx(language, "start.laeuferin-im-gespraech-mit-der-gruppe", "Läuferin im Gespräch mit der Gruppe vor dem Start", "Runner talking with the group before the start"),
      caption: tx(language, "start.vor-dem-start", "Vor dem Start", "Before the Start"),
    },
    {
      src: "/images/gallery/runners-gravel-trail-fence.jpg",
      alt:
        tx(language, "start.trailrunner-laufen-an-einem-holzzaun-auf", "Trailrunner laufen an einem Holzzaun auf dem Waldweg vorbei", "Trail runners passing a wooden fence on the forest trail"),
      caption: tx(language, "start.auf-dem-trail", "Auf dem Trail", "On the Trail"),
    },
    {
      src: "/images/gallery/runner-mountain-view-tattoo.jpg",
      alt:
        tx(language, "start.laeuferin-bindet-ihre-haare-zusammen-mit", "Läuferin bindet ihre Haare zusammen mit Bergpanorama im Hintergrund", "Runner tying up her hair with a mountain panorama in the background"),
      caption: tx(language, "start.bergpanorama", "Bergpanorama", "Mountain Views"),
    },
    {
      src: "/images/gallery/group-photo-forest.jpg",
      alt:
        tx(language, "start.grosse-gruppe-von-trailrunnern-posiert-vor", "Große Gruppe von Trailrunnern posiert vor dem Waldrand", "Large group of trail runners posing in front of the forest"),
      caption: tx(language, "start.die-ganze-crew", "Die ganze Crew", "The Whole Crew"),
    },
    {
      src: "/images/gallery/breakfast-buffet-indoor.jpg",
      alt:
        tx(language, "start.teilnehmer-holen-sich-fruehstueck-am-buffet", "Teilnehmer holen sich Frühstück am Buffet in der Lodge", "Participants getting breakfast at the lodge buffet"),
      caption: tx(language, "start.fruehstueck-in-der-lodge", "Frühstück in der Lodge", "Lodge Breakfast"),
    },
  ]

  // @block 07 Aktivitäten
  const activities = [
    {
      title: tx(language, "start.outdoor-movie-night", "Outdoor Movie Night", "Outdoor Movie Night"),
      image: "/images/movie-night-2026.webp",
      description:
        tx(language, "start.leinwand-auf-der-wiese-berge-im", "Leinwand auf der Wiese, Berge im Hintergrund. Outdoor- und Lauffilme mit der ganzen Gruppe.", "A screen on the meadow, mountains behind it. Outdoor and running films with the whole group."),
    },
    {
      title: tx(language, "start.linoldruck-workshop", "Linoldruck Workshop", "Linocut Print Workshop"),
      image: "/images/linoprint-workshop.webp",
      description:
        tx(language, "start.motiv-schneiden-farbe-auftragen-drucken-du", "Motiv schneiden, Farbe auftragen, drucken. Du nimmst deinen eigenen Print mit nach Hause.", "Carve a motif, roll the ink, print. You take your own print home."),
    },
    {
      title: tx(language, "start.nutrition-workshop", "Nutrition Workshop", "Nutrition Workshop"),
      image: "/images/nutrition-workshop.webp",
      description:
        tx(language, "start.was-du-vor-waehrend-und-nach", "Was du vor, während und nach langen Läufen isst und trinkst. Praxisnah erklärt.", "What to eat and drink before, during and after long runs. Explained in practical terms."),
    },
    {
      title: tx(language, "start.recovery-lounge", "Recovery Lounge", "Recovery Lounge"),
      image: "/images/recovery-lounge.webp",
      description:
        tx(language, "start.beine-hoch-nach-dem-lauf-kompression", "Beine hoch nach dem Lauf: Kompression, Massage-Tools und Ruhe mit Blick auf die Berge.", "Feet up after the run: compression, massage tools and quiet time with a mountain view."),
    },
    {
      title: tx(language, "start.karaoke-night", "Karaoke Night", "Karaoke Night"),
      image: "/images/karaoke-night.webp",
      description:
        tx(language, "start.mikro-an-hemmungen-aus-der-abend", "Mikro an, Hemmungen aus. Der Abend, an dem aus der Laufgruppe eine Crew wird.", "Mic on, nerves off. The night your running group turns into a crew."),
    },
    {
      title: tx(language, "start.upcycling-workshop", "Upcycling Workshop", "Upcycling Workshop"),
      image: "/images/upcycling-2026.webp",
      description:
        tx(language, "start.aus-seil-und-flasche-wird-ein", "Aus Seil und Flasche wird ein Halter für unterwegs. Selbst geknotet, direkt im Einsatz.", "Rope and a bottle become a carrier for the trail. Knotted by you, ready to use."),
    },
    {
      title: tx(language, "start.toepferkurs", "Töpferkurs", "Clay Class"),
      image: "/images/clay-class-2026.webp",
      description:
        tx(language, "start.die-beine-ruhen-die-haende-arbeiten", "Die Beine ruhen, die Hände arbeiten. Aus Ton entstehen kleine Schalen und Schmuck zum Mitnehmen.", "Legs rest, hands work. Shape small bowls and jewellery from clay to take home."),
    },
    {
      title: tx(language, "start.sunrise-hike", "Sunrise Hike", "Sunrise Hike"),
      image: "/images/sunrise-hike.webp",
      description:
        tx(language, "start.frueh-los-oben-sein-wenn-die", "Früh los, oben sein, wenn die Sonne über die Gipfel kommt.", "Leave early, be at the top when the sun comes over the peaks."),
    },
    {
      title: tx(language, "start.trailrunning-technik", "Trailrunning Technik", "Trailrunning Technique"),
      image: "/images/trailrunning-technique-class.jpg",
      description:
        tx(language, "start.lerne-die-richtige-trailrunning-technik-von", "Lerne die richtige Trailrunning-Technik von erfahrenen Coaches auf wunderschönen Alpenpfaden.", "Learn proper trailrunning techniques from experienced coaches on beautiful alpine trails."),
    },
    {
      title: tx(language, "start.bogenschiessen", "Bogenschießen", "Archery"),
      image: "/images/archery.jpeg",
      description:
        tx(language, "start.teste-deine-praezision-und-konzentration-beim", "Teste deine Präzision und Konzentration beim Bogenschießen vor atemberaubender Bergkulisse.", "Test your precision and focus with archery sessions in a stunning mountain backdrop."),
    },
    {
      title: tx(language, "start.mtb-tour", "MTB Tour", "MTB Trip"),
      image: "/images/mtb-trip.jpg",
      description:
        tx(language, "start.erkunde-malerische-bergpfade-auf-zwei-raedern", "Erkunde malerische Bergpfade auf zwei Rädern bei unseren geführten Mountainbike-Touren.", "Explore scenic mountain trails on two wheels with our guided mountain biking excursions."),
    },
    {
      title: tx(language, "start.kanufahren", "Kanufahren", "Canoeing"),
      image: "/images/canoeing-lake.jpeg",
      description:
        tx(language, "start.paddle-ueber-kristallklare-alpenseen-und-geniess", "Paddle über kristallklare Alpenseen und genieße dabei atemberaubende Bergblicke.", "Paddle across crystal-clear alpine lakes while taking in breathtaking mountain views."),
    },
    {
      title: tx(language, "start.aquarellmalerei", "Aquarellmalerei", "Aquarell Painting"),
      image: "/images/aquarell-painting.jpg",
      description:
        tx(language, "start.druecke-deine-kreativitaet-aus-indem-du", "Drücke deine Kreativität aus, indem du die atemberaubenden Alpenlandschaften mit Wasserfarben malst.", "Express your creativity by painting the stunning alpine landscapes with watercolors."),
    },
    {
      title: "Yoga",
      image: "/images/yoga.jpg",
      description:
        tx(language, "start.finde-balance-und-erhole-dich-mit", "Finde Balance und erhole dich mit Yoga-Sessions, die speziell für Läufer konzipiert sind.", "Restore balance and recover with yoga sessions designed specifically for runners."),
    },
    {
      title: tx(language, "start.stricken", "Stricken", "Knitting"),
      image: "/images/knitting.jpg",
      description:
        tx(language, "start.lerne-stricken-in-entspannter-atmosphaere-eine", "Lerne Stricken in entspannter Atmosphäre – eine perfekte achtsame Aktivität nach einem Lauftag.", "Learn to knit in a relaxed setting - a perfect mindful activity after a day of running."),
    },
    {
      title: tx(language, "start.kletterkurs", "Kletterkurs", "Climbing Class"),
      image: "/images/climbing-class-real.jpeg",
      description:
        tx(language, "start.baue-kraft-und-selbstvertrauen-auf-mit", "Baue Kraft und Selbstvertrauen auf mit Indoor-Klettersessions unter Anleitung erfahrener Instruktoren.", "Build strength and confidence with indoor climbing sessions led by experienced instructors."),
    },
    {
      title: tx(language, "start.lagerfeuer-abend", "Lagerfeuer Abend", "Campfire Evening"),
      image: "/images/campfire-evening.jpeg",
      description:
        tx(language, "start.teile-geschichten-und-verbinde-dich-mit", "Teile Geschichten und verbinde dich mit anderen Läufern am gemütlichen Lagerfeuer unter dem Sternenhimmel.", "Share stories and connect with fellow runners around a cozy campfire under the stars."),
    },
    {
      title: "Summit Rave",
      image: "/images/mountain-top-sunset-rave.jpg",
      description:
        tx(language, "start.musik-bergblick-und-300-leute-die", "Musik, Bergblick und 300 Leute, die tagsüber zusammen gelaufen sind. Getanzt wird oben am Berg.", "Music, mountain views and 300 people who ran together during the day. We dance up on the mountain."),
    },
  ]

  const handleMenuToggle = () => {
    setMobileMenuOpen(!mobileMenuOpen)
  }

  const nextActivity = () => {
    setCurrentActivityIndex((prev) => (prev + 1) % activities.length)
  }

  const prevActivity = () => {
    setCurrentActivityIndex((prev) => (prev - 1 + activities.length) % activities.length)
  }

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-white">
      <ImagePreloader imageSources={SECTION_IMAGES} onComplete={() => { }} />

      {siteConfig.banner.enabled && <EarlyBirdBanner onHeightChange={setBannerHeight} />}




      {/* @block 01 Navigation */}
      <header
        className={`absolute z-50 w-full transition-[background-color,top] duration-300 md:fixed ${
          scrollY > 80 ? "md:bg-black/80 md:backdrop-blur-sm" : "bg-transparent"
        }`}
        style={{ top: Math.max(0, bannerHeight - scrollY) }}
      >
        {/* Mobil: Logo links, Menü rechts */}
        <div className="container flex h-20 items-center justify-between md:hidden">
          <div className="relative h-7 w-24">
            <ImageWithFallback
              src="/images/mountaincamp-logo-white.png"
              alt="Mountaincamp Logo"
              width={96}
              height={19}
              className="h-full w-auto object-contain"
              priority
              sizes="96px"
            />
          </div>
          <button
            className="flex h-12 w-12 items-center justify-center"
            onClick={handleMenuToggle}
            aria-label="Open menu"
            type="button"
          >
            <Menu className="h-7 w-7 text-white" />
          </button>
        </div>

        {/* Desktop: Logo mittig, Navigation links und rechts, bleibt beim Scrollen sichtbar */}
        <div
          className={`container hidden grid-cols-[1fr_auto_1fr] items-center gap-6 transition-[height] duration-300 md:grid ${
            scrollY > 80 ? "h-16" : "h-24"
          }`}
        >
          <nav className="flex items-center gap-4 lg:gap-6">
            <Link href="#about" className="whitespace-nowrap text-sm font-bold uppercase text-white transition-colors hover:text-primary">{t("about")}</Link>
            <Link href="#experience" className="whitespace-nowrap text-sm font-bold uppercase text-white transition-colors hover:text-primary">{t("experience")}</Link>
            <PreloadLink href="/house" imagesToPreload={HOUSE_PAGE_IMAGES} className="whitespace-nowrap text-sm font-bold uppercase text-white transition-colors hover:text-primary">{t("house")}</PreloadLink>
            <PreloadLink href="/trails" imagesToPreload={TRAILS_PAGE_IMAGES} className="whitespace-nowrap text-sm font-bold uppercase text-white transition-colors hover:text-primary">{t("trails")}</PreloadLink>
            <Link href="/bus-departures" className="whitespace-nowrap text-sm font-bold uppercase text-white transition-colors hover:text-primary">Transport</Link>
          </nav>

          <Link href="/" aria-label="Mountaincamp" className="flex justify-center">
            <ImageWithFallback
              src="/images/mountaincamp-logo-white.png"
              alt="Mountaincamp Logo"
              width={200}
              height={39}
              className={`w-auto object-contain transition-[height] duration-300 ${scrollY > 80 ? "h-8" : "h-12"}`}
              priority
              sizes="200px"
            />
          </Link>

          <nav className="flex items-center justify-end gap-4 lg:gap-6">
            <Link href="/trainingsplan" className="hidden whitespace-nowrap text-sm font-bold uppercase text-white transition-colors hover:text-primary lg:inline">{tx(language, "nav.trainingsplan", "Trainingsplan", "Training plan")}</Link>
            <Link href="#testimonials" className="whitespace-nowrap text-sm font-bold uppercase text-white transition-colors hover:text-primary">{t("testimonials")}</Link>
            <LanguageSwitcher />
            <Link
              href="/tickets"
              className="whitespace-nowrap bg-primary px-4 py-2 text-sm font-bold uppercase text-white transition-colors hover:bg-primary-dark"
            >
              Tickets
            </Link>
          </nav>
        </div>
      </header>

      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            className="fixed inset-0 z-50 flex flex-col bg-black"
            initial={{ opacity: 0, x: "100%" }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: "100%" }}
            transition={{
              type: "spring",
              damping: 30,
              stiffness: 300,
              mass: 0.8,
            }}
          >
            <div className="container flex h-20 items-center justify-between">
              <Image
                src="/images/mountaincamp-logo-white.png"
                alt="Mountaincamp Logo"
                width={96}
                height={19}
                className="h-7 w-auto"
                sizes="96px"
              />
              <motion.button
                onClick={handleMenuToggle}
                aria-label="Close menu"
                className="flex h-12 w-12 items-center justify-center"
                type="button"
                whileTap={{ scale: 0.9 }}
                whileHover={{ scale: 1.1 }}
              >
                <X className="h-7 w-7 text-white" />
              </motion.button>
            </div>

            <div className="flex flex-1 flex-col items-center justify-center gap-8 overflow-y-auto py-8">
              {[
                { key: "about", href: "#about", label: t("about") },
                { key: "experience", href: "#experience", label: t("experience") },
                { key: "house", href: "/house", label: t("house") },
                { key: "trails", href: "/trails", label: t("trails") },
                { key: "trainingsplan", href: "/trainingsplan", label: tx(language, "nav.trainingsplan", "Trainingsplan", "Training plan") },
                { key: "testimonials", href: "#testimonials", label: t("testimonials") },
                { key: "transport", href: "/bus-departures", label: "Transport" },
              ].map((item, index) => (
                <motion.div
                  key={item.key}
                  initial={{ opacity: 0, x: 50 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.1, duration: 0.5 }}
                >
                  <Link
                    href={item.href}
                    className="px-8 py-4 text-2xl font-bold text-white transition-colors hover:text-primary"
                    onClick={handleMenuToggle}
                  >
                    {item.label}
                  </Link>
                </motion.div>
              ))}

              <motion.div
                initial={{ opacity: 0, x: 50 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.6, duration: 0.5 }}
              >
                <LanguageSwitcher />
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <main className="w-full overflow-x-hidden">
        {/* @block 02 Startbild */}
        <section ref={heroRef} className="relative min-h-[140vh] overflow-hidden">
          <div className="absolute inset-0">
            <motion.div style={{ scale: heroScale }} className="h-full w-full">
              <video
                ref={videoRef}
                autoPlay
                loop
                muted
                playsInline
                preload="auto"
                className="h-full w-full object-cover object-center"
                poster="/_next/image?url=%2Fimages%2Fforest-group-photo.jpg&w=1920&q=85"
                src="https://hebbkx1anhila5yf.public.blob.vercel-storage.com/1127%20%281%29-FEgWVPpCJfcsT3ni35EZXLPrKTpGVQ.mp4"
              />
            </motion.div>
          </div>

          <div className="absolute inset-0 bg-gradient-to-b from-black/20 via-transparent to-transparent" />

          <motion.div
            style={{ y: heroTextY, opacity: heroOpacity }}
            className="container relative z-20 flex h-screen flex-col items-center justify-center text-center text-white"
          >
            <div className="absolute inset-0 bg-black/40 opacity-0 backdrop-blur-sm" />

            <div className="relative z-10 mx-auto w-full max-w-md px-5 md:max-w-4xl">
              <motion.div
                initial={{ opacity: 1, scale: 1 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{
                  delay: 0,
                  duration: 0,
                  type: "spring",
                  stiffness: 100,
                  damping: 15,
                }}
                className="mb-4 md:mb-6"
              >
                {isMobile ? (
                  <Image
                    src="/images/mountaincamp-logo-white.png"
                    alt="Mountaincamp Logo"
                    width={160}
                    height={31}
                    className="mx-auto h-auto w-32 object-contain"
                    priority
                    sizes="128px"
                  />
                ) : null}

                <h1 className="text-center font-bold uppercase leading-[0.9] tracking-tight">
                  <span className={`block text-lg md:text-3xl lg:text-4xl xl:text-5xl ${isMobile ? "mt-2" : ""}`}>
                    {tx(language, "start.trailrunning-camp-in-oesterreich", "Trailrunning Camp in Österreich", "Trail Running Camp in Austria")}
                  </span>{" "}
                  <span className="mt-0 block text-2xl md:mt-2 md:text-5xl lg:text-6xl xl:text-7xl">
                    {tx(language, "start.mountaincamp-2027", "Mountaincamp 2027", "Mountaincamp 2027")}
                  </span>
                </h1>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.6, duration: 0.8 }}
                className="mx-auto max-w-3xl px-4 md:px-0"
              >
                <p className="text-base leading-relaxed text-white/90 md:text-2xl">
                  {tx(language, "start.5-taegiges-trailrunning-camp-in-den", "5 tägiges Trailrunning Camp in den österreichischen Alpen", "5-day trail running camp in the Austrian Alps")}
                </p>

                <p className="mt-2 text-xs font-semibold uppercase tracking-wide text-white/80 md:text-base">
                  {tx(language, "start.trailrunning-community-party", "Trailrunning | Community | Party", "Trail Running | Community | Party")}
                </p>

                <p className="mt-3 text-sm font-semibold text-white/90 md:text-xl">
                  {tx(language, "start.hochkrimml-18-22-august-2027", "Hochkrimml | 18.–22. August 2027", "Hochkrimml | August 18–22, 2027")}
                </p>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.8, duration: 0.8 }}
                className="mt-5 flex w-full flex-col items-center gap-2"
              >
                <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} className="flex w-full justify-center">
                  <Button size="lg" className="btn-primary w-full max-w-[280px] px-6 py-3 text-base" asChild>
                    <Link href="#experience">{tx(language, "start.entdecke-das-camp", "Entdecke das Camp", "Discover the Camp")}</Link>
                  </Button>
                </motion.div>

                <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} className="flex w-full justify-center">
                  <Button size="lg" className="btn-outline w-full max-w-[280px] px-6 py-3 text-base" asChild>
                    {isBookable ? (
                      <a href={TICKET_URL}>
                        {tx(language, "start.jetzt-tickets-sichern", "Jetzt Tickets sichern", "Get your ticket")}
                      </a>
                    ) : (
                      <a href="#register">{tx(language, "start.benachrichtigt-werden", "Benachrichtigt werden", "Notify Me")}</a>
                    )}
                  </Button>
                </motion.div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 1, duration: 0.8 }}
                className="mt-6 flex justify-center"
              >
                <span className="inline-flex items-center gap-2 border border-primary/60 bg-primary/25 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-white backdrop-blur-sm md:text-sm">
                  <span className="relative flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping bg-primary opacity-75" />
                    <span className="relative inline-flex h-2 w-2 bg-primary" />
                  </span>
                  {isBookable
                    ? tx(language, "start.buchung-geoeffnet", "Buchung geöffnet", "Booking open")
                    : t("earlyBirdBadge")}
                </span>
              </motion.div>
            </div>
          </motion.div>

          <motion.div
            className="absolute bottom-14 left-1/2 z-20 -translate-x-1/2"
            animate={{
              y: [0, 10, 0],
              opacity: [0.5, 1, 0.5],
            }}
            transition={{
              repeat: Number.POSITIVE_INFINITY,
              duration: 2,
              ease: "easeInOut",
            }}
          >
            <ChevronDown className="h-10 w-10 text-white" />
          </motion.div>
        </section>

        {/* @block 03 Intro */}
        {/* SEO Content Section 1 - Intro */}
        <section className="bg-white py-10 md:py-14">
          <div className="container max-w-4xl">
            <h2 className="text-2xl font-bold uppercase tracking-tight text-gray-900 md:text-4xl">
              {tx(language, "start.trailrunning-fuer-einsteiger-innen-und-erfahrene", "Trailrunning für Einsteiger:innen und Erfahrene", "Trail running for beginners and experienced runners")}
            </h2>

            <p className="mt-4 text-lg leading-relaxed text-gray-700">
              {tx(language, "start.das-mountaincamp-ist-ein-5-taegiges", "Das Mountaincamp ist ein 5-tägiges Trailrunning Camp in Österreich, in Hochkrimml auf 1.700 m. Dich erwarten tägliche Trailruns, Techniktraining, Community, Workshops und Erholung in den Alpen, für Anfänger:innen, Fortgeschrittene und ambitionierte Läufer:innen.", "The Mountaincamp is a 5-day trail running camp in Hochkrimml, Austria, at 1,700 m. Expect daily trail runs, technique coaching, community, workshops and recovery in the Alps for beginners, intermediate runners and ambitious athletes.")}
            </p>

            <p className="mt-4 text-lg leading-relaxed text-gray-700">
              {tx(language, "start.unser-camp-befindet-sich-auf-1", "Unser Camp befindet sich auf 1.700 Metern Höhe inmitten der atemberaubenden Berglandschaft der Salzburger Alpen. Egal ob du zum ersten Mal einen Trail läufst oder bereits Erfahrung hast – bei uns findest du die richtige Gruppe und das passende Programm.", "Our camp is located at 1,700 meters altitude in the stunning mountain landscape of the Salzburg Alps. Whether you're running a trail for the first time or already have experience – you'll find the right group and program with us.")}
            </p>

            <div className="mt-6 flex flex-wrap gap-4">
              <Link href="/trails" className="text-primary font-semibold hover:underline inline-flex items-center gap-1">
                {tx(language, "start.unsere-trails-entdecken", "Unsere Trails entdecken", "Discover our trails")} <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/house" className="text-primary font-semibold hover:underline inline-flex items-center gap-1">
                {tx(language, "start.die-unterkunft-ansehen", "Die Unterkunft ansehen", "View the accommodation")} <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          <div className="container mt-10 grid max-w-6xl items-center gap-8 md:mt-14 md:grid-cols-2 md:gap-14">
            <Image
              src="/images/gruppenbild-2026-ganz.webp"
              alt={tx(language, "start.sechs-teilnehmende-vom-mountaincamp-2026-auf", "Sechs Teilnehmende vom Mountaincamp 2026 auf einem Gipfel", "Six participants of the Mountaincamp 2026 on a summit")}
              width={1200}
              height={1800}
              sizes="(max-width: 768px) 100vw, 560px"
              className="h-auto w-full"
            />
            <div>
              <p className="text-3xl font-bold uppercase leading-tight tracking-tight text-gray-900 md:text-5xl">
                {tx(language, "start.sechs-freunde-vor-dem-camp-kannten", "Sechs Freunde. Vor dem Camp kannten sich nur zwei.", "Six friends. Only two knew each other before the camp.")}
              </p>
              <p className="mt-5 text-lg leading-relaxed text-gray-600">
                {tx(language, "start.ob-du-allein-anreist-oder-mit", "Ob du allein anreist oder mit Freunden: Nach Hause fährst du mit einer neuen Crew.", "Whether you come alone or with friends, you go home with a new crew.")}
              </p>
            </div>
          </div>
        </section>

        {/* @block 04 Laufband */}
        <Marquee
          items={
            language === "de"
              ? ["Krafttraining Workshop", "Nutrition Workshop", "Stretching Workshop", "Morning Yoga", "Upcycling Classes", "Landscape Painting", "Kletterkurs", "Techniktraining", "Strickkurs", "Mountainbike-Ausfahrt", "Eisbaden", "Summit Rave", "Outdoor Movie Night", "Lagerfeuerabend", "Speakers Night"]
              : ["Strength workshop", "Nutrition workshop", "Stretching workshop", "Morning yoga", "Upcycling classes", "Landscape painting", "Climbing course", "Technique coaching", "Knitting class", "Mountain bike ride", "Ice bathing", "Summit rave", "Outdoor movie night", "Campfire night", "Speakers night"]
          }
        />

        {/* @block 05 Über uns */}
        <section id="about" className="relative z-30 grid lg:grid-cols-2">
          <div className="flex items-center bg-[#EFE7DC] px-6 py-14 md:px-12 md:py-20 lg:min-h-[720px] lg:px-16 xl:px-24">
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.8 }}
              className="max-w-xl"
            >
              <h2 className="mb-6 text-3xl font-bold uppercase leading-tight tracking-tight text-gray-900 md:mb-8 md:text-5xl">
                {tx(language, "start.dein-trailrunning-camp-in-oesterreich", "Dein Trailrunning Camp in Österreich", "Your Trail Running Camp in Austria")}
              </h2>
              <div className="space-y-3 text-gray-700">
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <div className="flex items-start gap-3" key={n}>
                    <div className="mt-2 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-primary" />
                    <p className="text-lg leading-relaxed">
                      {t(`aboutFeature${n}` as Parameters<typeof t>[0])}
                    </p>
                  </div>
                ))}

                <div className="flex flex-col gap-4 pt-4 sm:flex-row">
                  <div className="flex items-center gap-3">
                    <div className="rounded-full bg-primary/20 p-2">
                      <Calendar className="h-5 w-5 text-primary" />
                    </div>
                    <span className="text-lg text-gray-900">
                      {tx(language, "start.18-22-august-2027", "18.–22. August 2027", "August 18–22, 2027")}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="rounded-full bg-primary/20 p-2">
                      <MapPin className="h-5 w-5 text-primary" />
                    </div>
                    <span className="text-lg text-gray-900">
                      {tx(language, "start.hochkrimml-oesterreich", "Hochkrimml, Österreich", "Hochkrimml, Austria")}
                    </span>
                  </div>
                </div>

                <div className="pt-6">
                  <Link
                    href="/tickets"
                    className="inline-flex items-center bg-primary px-6 py-3 text-sm font-bold uppercase tracking-wide text-white transition-colors hover:bg-primary-dark"
                  >
                    {tx(language, "start.ticket-sichern", "Ticket sichern", "Get your ticket")}
                  </Link>
                </div>
              </div>
            </motion.div>
          </div>

          <SplitImageSlider
            images={["/images/alpine-village-group.jpg", "/images/trails-header-group.jpeg", "/images/mountain-top-sunset-rave.jpg"]}
            alt={tx(language, "start.trailrunning-camp-oesterreich-teilnehmer-in-hoch", "Trailrunning Camp Österreich Teilnehmer in Hochkrimml", "Trail running camp Austria participants in Hochkrimml")}
          />
        </section>

        {/* @block 06 Erlebnis */}
        <section id="experience" className="bg-gray-50 py-16 md:py-24">
          <div className="container">
            <SectionTitle
              title={tx(language, "start.fuenf-tage-ein-berg-deine-crew", "Fünf Tage. Ein Berg. Deine Crew.", "Five days. One mountain. Your crew.")}
              subtitle={
                tx(language, "start.tagsueber-trails-nachmittags-recovery-abends-die", "Tagsüber Trails, nachmittags Recovery, abends die Party am Berg. 18. bis 22. August 2027 in Hochkrimml.", "Trail runs by day, recovery in the afternoon, the party on the mountain at night. 18 to 22 August 2027 in Hochkrimml.")
              }
              align="center"
              light={true}
            />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 md:gap-8">
              <motion.div
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5 }}
                className="transform hover:scale-105"
              >
                <FeatureCard
                  title={t("trailrunningTitle")}
                  description={t("trailrunningDesc")}
                  icon={<Mountain className="h-8 w-8" />}
                  light={true}
                />
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: 0.1 }}
                className="transform hover:scale-105"
              >
                <FeatureCard
                  title={t("recoveryTitle")}
                  description={t("recoveryDesc")}
                  icon={<Flame className="h-8 w-8" />}
                  light={true}
                />
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: 0.2 }}
                className="transform hover:scale-105"
              >
                <FeatureCard
                  title={t("creativityTitle")}
                  description={t("creativityDesc")}
                  icon={<Sparkles className="h-8 w-8" />}
                  light={true}
                />
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: 0.3 }}
                className="transform hover:scale-105"
              >
                <FeatureCard
                  title={t("raveTitle")}
                  description={t("raveDesc")}
                  icon={<Music className="h-8 w-8" />}
                  light={true}
                />
              </motion.div>
            </div>
          </div>
        </section>

        {/* @block 07 Aktivitäten */}
        <section className="bg-white py-24">
          <div className="container">
            <SectionTitle
              title={tx(language, "start.aktivitaeten", "Aktivitäten", "Activities")}
              subtitle={
                tx(language, "start.neben-den-taeglichen-runs-erwarten-dich", "Neben den täglichen Runs erwarten dich im Trailrunning Camp Workshops, kreative Sessions und gemeinsame Erlebnisse.", "Beyond the daily runs, the trail running camp offers workshops, creative sessions and shared experiences.")
              }
              align="center"
              light={true}
            />

            <div className="relative mx-auto max-w-2xl">
              <motion.div
                key={currentActivityIndex}
                initial={{ opacity: 0, x: 100 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -100 }}
                transition={{ duration: 0.5 }}
                className="relative"
              >
                {isMobile ? (
                  <ActivityCardMobile
                    title={activities[currentActivityIndex].title}
                    description={activities[currentActivityIndex].description}
                    image={activities[currentActivityIndex].image}
                  />
                ) : (
                  <div className="activity-card group mx-auto aspect-square max-w-md">
                    <Image
                      src={activities[currentActivityIndex].image || "/placeholder.svg"}
                      alt={activities[currentActivityIndex].title}
                      fill
                      className="object-cover transition-transform duration-700 group-hover:scale-110"
                      loading="lazy"
                      sizes="(max-width: 768px) 100vw, 448px"
                    />
                    <div className="activity-card-overlay opacity-80 group-hover:opacity-90" />
                    <div className="activity-card-content">
                      <h3 className="text-2xl font-bold text-white">{activities[currentActivityIndex].title}</h3>
                      <p className="mt-4 max-h-32 overflow-y-auto text-lg text-white/90">
                        {activities[currentActivityIndex].description}
                      </p>
                    </div>
                  </div>
                )}
              </motion.div>

              <button
                onClick={prevActivity}
                className="absolute left-4 top-1/2 z-10 -translate-y-1/2 rounded-full border border-white/20 bg-black/60 p-4 text-white backdrop-blur-sm transition-all duration-300 hover:bg-black/80"
                aria-label="Previous activity"
              >
                <ChevronDown className="h-8 w-8 rotate-90" />
              </button>

              <button
                onClick={nextActivity}
                className="absolute right-4 top-1/2 z-10 -translate-y-1/2 rounded-full border border-white/20 bg-black/60 p-4 text-white backdrop-blur-sm transition-all duration-300 hover:bg-black/80"
                aria-label="Next activity"
              >
                <ChevronDown className="h-8 w-8 -rotate-90" />
              </button>

              <div className="mt-8 flex justify-center gap-2">
                {activities.map((_, index) => (
                  <button
                    key={index}
                    onClick={() => setCurrentActivityIndex(index)}
                    className={`h-3 w-3 rounded-full transition-all duration-300 ${index === currentActivityIndex ? "scale-125 bg-primary" : "bg-gray-300 hover:bg-gray-400"
                      }`}
                    aria-label={`Go to activity ${index + 1}`}
                  />
                ))}
              </div>
            </div>
          </div>
        </section>

        <RouteOverviewSection />

        {/* @block 09 Eindrücke (Galerie) */}
        <section className="bg-gray-50 py-24">
          <div className="container">
            <SectionTitle
              title={tx(language, "start.eindruecke", "Eindrücke", "Impressions")}
              subtitle={
                tx(language, "start.momente-aus-dem-trailrunning-camp-2026", "Momente aus dem Trailrunning Camp 2026 in Hochkrimml.", "Moments from the 2026 trail running camp in Hochkrimml.")
              }
              align="center"
              light={true}
            />

            <MasonryGallery images={galleryImages} />
          </div>
        </section>

        <InstagramReelsSection />

        {/* @block 11 Erfahrungen */}
        <section id="testimonials" className="relative overflow-hidden bg-white py-24">
          <div className="absolute left-0 top-0 h-full w-full bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-primary/10 via-transparent to-transparent" />

          <div className="container relative z-10">
            <SectionTitle
              title={tx(language, "start.erfahrungen-aus-dem-mountaincamp", "Erfahrungen aus dem Mountaincamp", "Experiences from the Mountaincamp")}
              align="center"
              light={true}
            />

            <div className="mx-auto max-w-4xl">
              <TestimonialSlider testimonials={testimonials} autoPlay={true} interval={6000} />
            </div>
          </div>
        </section>

        <FAQSection />

        {/* @block 13 Partner */}
        <section className="overflow-hidden bg-gray-900 py-12 md:py-24">
          <div className="container mb-12">
            <SectionTitle
              title={tx(language, "start.partner-des-trailrunning-camps", "Partner des Trailrunning Camps", "Partners of the trail running camp")}
              subtitle={
                tx(language, "start.marken-und-partner-die-das-mountaincamp", "Marken und Partner, die das Mountaincamp begleiten.", "Brands and partners supporting the Mountaincamp.")
              }
              align="center"
              light={false}
            />
          </div>

          <div className="relative overflow-hidden">
            <div className="absolute bottom-0 left-0 top-0 z-10 w-16 md:w-32 bg-gradient-to-r from-gray-900 to-transparent pointer-events-none" />
            <div className="absolute bottom-0 right-0 top-0 z-10 w-16 md:w-32 bg-gradient-to-l from-gray-900 to-transparent pointer-events-none" />

            <PartnerCarousel />
          </div>
        </section>

        <TicketProgressSection />

        {/* @block 15 Anmeldung */}
        <section id="register" className="frost-grey py-16 text-white md:py-24">
          <div className="container">
            <div className="grid items-center gap-8 lg:grid-cols-2 md:gap-16">
              <motion.div
                initial={{ opacity: 0, x: -50 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.8 }}
              >
                <h2 className="mb-4 text-2xl font-bold uppercase tracking-tight text-white md:mb-6 md:text-4xl">
                  {tx(language, "start.jetzt-deinen-platz-im-trailrunning-camp", "Jetzt deinen Platz im Trailrunning Camp sichern", "Secure your spot at the trail running camp")}
                </h2>
                <p className="mb-8 text-xl text-white">
                  {tx(language, "start.18-22-august-2027", "18.–22. August 2027", "August 18–22, 2027")}
                  <br />
                  {tx(language, "start.oesterreichische-alpen", "Österreichische Alpen", "Austrian Alps")}
                </p>
                <ul className="space-y-4">
                  <li className="flex items-center gap-3">
                    <ArrowRight className="h-4 w-4 text-primary" />
                    <span className="text-white">{t("accommodation")}</span>
                  </li>
                  <li className="flex items-center gap-3">
                    <ArrowRight className="h-4 w-4 text-primary" />
                    <span className="text-white">{t("meals")}</span>
                  </li>
                  <li className="flex items-center gap-3">
                    <ArrowRight className="h-4 w-4 text-primary" />
                    <span className="text-white">{t("allLevels")}</span>
                  </li>
                  <li className="flex items-center gap-3">
                    <ArrowRight className="h-4 w-4 text-primary" />
                    <span className="text-white">{t("limitedSpots")}</span>
                  </li>
                </ul>

                <div className="mt-12 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/5 px-5 py-2.5">
                  <span className="relative flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-75" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-primary" />
                  </span>
                  <span className="text-sm font-semibold uppercase tracking-wide text-white">
                    {isBookable
                      ? tx(language, "start.buchung-ist-jetzt-geoeffnet", "Buchung ist jetzt geöffnet", "Booking is now open")
                      : t("comingSoonBadge")}
                  </span>
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 50 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.8 }}
              >
                <div className="border border-white/70 bg-white/55 p-8 text-gray-900 shadow-sm backdrop-blur-md">
                  <h3 className="mb-3 text-center text-2xl font-bold uppercase text-white">
                    {isBookable ? (tx(language, "start.hol-dir-jetzt-dein-ticket", "Hol dir jetzt dein Ticket", "Get your ticket now")) : t("notifyTitle")}
                  </h3>
                  <p className="mb-6 text-center text-sm text-white/70">
                    {isBookable ? bookingBoxText(language as "de" | "en", siteConfig.phases) : t("notifyDesc")}
                  </p>
                  {isBookable ? (
                    <Button size="lg" className="w-full bg-primary text-white hover:bg-primary/90" asChild>
                      <a href={TICKET_URL}>
                        {tx(language, "start.jetzt-tickets-sichern", "Jetzt Tickets sichern", "Get your ticket")}
                      </a>
                    </Button>
                  ) : (
                    <NotifySignupForm className="[&_input]:bg-white [&_input]:text-gray-900 [&_input]:border-gray-300" />
                  )}
                </div>
              </motion.div>
            </div>
          </div>
        </section>

        {/* @block 16 Abschluss */}
        <section className="relative overflow-hidden bg-neutral-600 py-16 text-white md:py-24">
          <div className="absolute inset-0">
            <Image
              src="/images/mountain-summit.jpeg"
              alt={tx(language, "start.trailrunning-in-den-oesterreichischen-alpen", "Trailrunning in den österreichischen Alpen", "Trail running in the Austrian Alps")}
              fill
              className="object-cover opacity-40 blur-sm"
              loading="lazy"
              sizes="100vw"
            />
          </div>
          <div className="container relative z-10">
            <div className="mx-auto max-w-4xl text-center">
              <motion.h2
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8 }}
                className="mb-6 text-2xl font-bold md:mb-8 md:text-4xl lg:text-5xl"
              >
                {tx(language, "start.trailrunning-camp-oesterreich-2027", "Trailrunning Camp Österreich 2027", "Trail Running Camp Austria 2027")}
              </motion.h2>
              <motion.p
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, delay: 0.2 }}
                className="mb-12 text-xl text-gray-300"
              >
                {tx(language, "start.fuenf-tage-trailrunning-community-und-unvergessl", "Fünf Tage Trailrunning, Community und unvergessliche Momente in den österreichischen Alpen.", "Five days of trail running, community and unforgettable moments in the Austrian Alps.")}
              </motion.p>
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, delay: 0.4 }}
                className="flex flex-col items-center justify-center gap-6"
              >
                <NotifySignupForm className="w-full max-w-md [&_input]:border-white/60 [&_input]:bg-white/10 [&_input]:text-white [&_input::placeholder]:text-white/70 [&_svg]:text-white/70 [&>div]:text-white" />
                <div className="flex items-center gap-4 text-gray-300">
                  <Calendar className="h-5 w-5" />
                  <span>{tx(language, "start.18-22-august-2027", "18.–22. August 2027", "August 18–22, 2027")}</span>
                </div>
              </motion.div>
            </div>
          </div>
        </section>
      </main>

      {/* @block 17 Footer */}
      <footer className="footer pb-24 md:pb-16">
        <div className="container">
          <div className="mb-12 flex flex-col items-center justify-between gap-8 md:flex-row">
            <div className="text-center md:text-left">
              <Image
                src="/images/mountaincamp-logo-white.png"
                alt="Mountaincamp Logo"
                width={180}
                height={35}
                className="mb-4 h-12 w-auto"
                loading="lazy"
                sizes="180px"
              />
              <p className="text-white/60">
                {tx(language, "start.trailrunning-camp-in-den-oesterreichischen-alpen", "Trailrunning-Camp in den österreichischen Alpen", "Trailrunning camp in the Austrian Alps")}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-8 md:grid-cols-4 md:gap-16">
              <div className="flex flex-col gap-3">
                <h4 className="footer-heading text-white">{t("navigation")}</h4>
                <Link href="#about" className="footer-link">
                  {t("about")}
                </Link>
                <Link href="#experience" className="footer-link">
                  {t("experience")}
                </Link>
                <Link href="#testimonials" className="footer-link">
                  {t("testimonials")}
                </Link>
                {isBookable ? (
                  <a href={TICKET_URL} className="footer-link">
                    {t("register")}
                  </a>
                ) : (
                  <Link href="#register" className="footer-link">
                    {t("register")}
                  </Link>
                )}
                <Link href="/bus-departures" className="footer-link">
                  Transport
                </Link>
                <Link href="/trainingsplan" className="footer-link">
                  {tx(language, "nav.trainingsplan", "Trainingsplan", "Training plan")}
                </Link>
              </div>

              <div className="flex flex-col gap-3">
                <h4 className="footer-heading text-white">{t("contact")}</h4>
                <a href="mailto:hello@themountaincamp.de" className="footer-link">
                  hello@themountaincamp.de
                </a>
              </div>

              <div className="flex flex-col gap-3">
                <h4 className="footer-heading text-white">{t("followUs")}</h4>
                <div className="flex flex-wrap gap-4">
                  <a
                    href="https://www.instagram.com/the_mountaincamp/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-white/60 transition-colors hover:text-primary"
                    aria-label="Instagram"
                  >
                    <svg className="h-6 w-6" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
                    </svg>
                  </a>
                  <a
                    href="https://www.facebook.com/profile.php?id=61566807910764"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-white/60 transition-colors hover:text-primary"
                    aria-label="Facebook"
                  >
                    <svg className="h-6 w-6" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                    </svg>
                  </a>
                  <a
                    href="https://www.youtube.com/@the_mountaincamp"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-white/60 transition-colors hover:text-primary"
                    aria-label="YouTube"
                  >
                    <svg className="h-6 w-6" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
                    </svg>
                  </a>
                  <a
                    href="https://open.spotify.com/playlist/33kezN4oDEMyKsFBCicpu6"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-white/60 transition-colors hover:text-primary"
                    aria-label="Spotify"
                  >
                    <svg className="h-6 w-6" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-.181 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.42 1.56-.299.421-1.02.599-1.559.3z"/>
                    </svg>
                  </a>
                  <a
                    href="https://www.tiktok.com/@themountaincamp"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-white/60 transition-colors hover:text-primary"
                    aria-label="TikTok"
                  >
                    <svg className="h-6 w-6" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z"/>
                    </svg>
                  </a>
                  <a
                    href="https://www.komoot.com/de-de/user/themountaincamp"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-white/60 transition-colors hover:text-primary"
                    aria-label="Komoot"
                  >
                    <svg className="h-6 w-6" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12S18.627 0 12 0zm0 3.6c4.636 0 8.4 3.764 8.4 8.4s-3.764 8.4-8.4 8.4-8.4-3.764-8.4-8.4S7.364 3.6 12 3.6zm0 2.4a6 6 0 100 12 6 6 0 000-12zm0 2.4a3.6 3.6 0 110 7.2 3.6 3.6 0 010-7.2z"/>
                    </svg>
                  </a>
                  <a
                    href="https://www.outdooractive.com/de/source/the-mountaincamp/811085093/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-white/60 transition-colors hover:text-primary"
                    aria-label="Outdooractive"
                  >
                    <svg className="h-6 w-6" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/>
                      <path d="M12 22V12M2 7v10M22 7v10" strokeWidth="0" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  </a>
                </div>
              </div>

              <div className="flex flex-col gap-3">
                <h4 className="footer-heading text-white">{t("legal")}</h4>
                <Link href="/datenschutz" className="footer-link">
                  {tx(language, "start.datenschutz", "Datenschutz", "Privacy Policy")}
                </Link>
                <Link href="/impressum" className="footer-link">
                  {tx(language, "start.impressum", "Impressum", "Imprint")}
                </Link>
                <Link href="/agb" className="footer-link">
                  {tx(language, "start.agb", "AGB", "Terms & Conditions")}
                </Link>
              </div>
            </div>
          </div>
          <div className="border-t border-white/10 py-6 text-center text-white/60">
            © 2025 the Mountaincamp. {tx(language, "start.alle-rechte-vorbehalten", "Alle Rechte vorbehalten.", "All rights reserved.")}
          </div>
        </div>
      </footer>
    </div>
  )
}
