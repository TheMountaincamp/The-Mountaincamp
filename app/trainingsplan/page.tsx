"use client"

import { useState, type FormEvent, type ReactNode } from "react"
import Image from "next/image"
import Link from "@/app/components/locale-link"
import { motion } from "framer-motion"
import { CheckCircle2, Dumbbell, Footprints, Loader2, Mountain } from "lucide-react"
import { useLanguage } from "@/contexts/language-context"
import SiteHeader from "@/app/components/site-header"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { copy } from "@/app/lib/texts"
import { trackMeta } from "@/lib/meta-pixel"
import { cn } from "@/lib/utils"

const COPY = {
  de: {
    heroTitle: "Trainingsplan",
    heroSubtitle: "Trailrunning-Trainingsplan für Anfänger und Fortgeschrittene. Passend zu deinem Niveau, kostenlos als PDF per Mail.",
    introTitle: "Trailrunning-Training für Einsteiger",
    introText:
      "Fünf Tage Trailrunning in Hochkrimml sind etwas anderes als die Runde im Park. Der Plan bringt dich Woche für Woche dorthin, auch wenn du gerade erst mit Trailrunning anfängst: lockere Läufe für die Ausdauer, Intervalle und Bergläufe für mehr Tempo, Krafttraining für Anstiege und Abstiege.",
    pillars: [
      {
        title: "Grundlage",
        text: "Rund 80 % deines Trainings sind locker. Der lange Lauf wächst in kleinen Schritten, nie mehr als 10 % über deinen längsten Lauf der letzten 30 Tage.",
      },
      {
        title: "Intervalle",
        text: "Tempowechsel im Winter, Bergintervalle im Frühjahr, lange Anstiege und Bergab-Training im Sommer.",
      },
      {
        title: "Kraft",
        text: "Zwei kurze Einheiten pro Woche. Schwere Grundübungen und Sprünge, angepasst an deine Erfahrung.",
      },
    ],
    formTitle: "Kostenlosen Trainingsplan anfordern",
    formSubtitle: "Sieben Fragen, eine Minute. Dein persönlicher Trailrunning-Trainingsplan kommt als PDF in dein Postfach.",
    firstName: "Vorname",
    email: "E-Mail",
    goal: "Welche Runde möchtest du im Camp gut schaffen?",
    goalOptions: ["Kurze Runde", "Mittlere Runde", "Lange Runde"],
    weeklyKm: "Wie viele Kilometer läufst du aktuell pro Woche?",
    longestRun: "Dein längster Lauf in den letzten 30 Tagen (km)",
    longestRunHint: "Noch keinen? Trag 0 ein.",
    runDays: "An wie vielen Tagen pro Woche kannst du laufen?",
    experience: "Wie lange läufst du schon regelmäßig?",
    experienceOptions: ["Unter 1 Jahr", "1 bis 3 Jahre", "Über 3 Jahre"],
    strength: "Wie viel Erfahrung hast du mit Krafttraining?",
    strengthOptions: ["Keine", "Ab und zu", "Regelmäßig"],
    terrain: "Wo trainierst du meistens?",
    terrainOptions: ["In den Bergen", "Im Hügelland", "Im Flachen"],
    health: "Ich bin gesund und kann ohne Bedenken Sport treiben. Mir ist klar, dass der Plan keine ärztliche Beratung ersetzt.",
    newsletter: "Ich möchte per Mail Trainingstipps sowie Infos zu weiteren Mountaincamp-Veranstaltungen und Gewinnspielen bekommen. Abmelden geht jederzeit.",
    privacy: "Wir nutzen deine Angaben, um dir den Plan zu schicken. Mehr dazu in der",
    privacyLink: "Datenschutzerklärung",
    submit: "Plan per Mail erhalten",
    submitting: "Plan wird erstellt",
    success: "Dein Plan ist unterwegs. Schau in dein Postfach und zur Sicherheit auch in den Spam-Ordner.",
    errorRequired: "Bitte beantworte alle Fragen und bestätige den Gesundheitshinweis.",
    errorRate: "Du hast heute schon mehrere Pläne angefordert. Versuch es morgen wieder.",
    errorTooLate: "Das Camp 2027 steht kurz bevor. Für einen Plan ist es zu spät, aber wir sehen uns auf dem Trail.",
    errorGeneric: "Das hat nicht geklappt. Versuch es noch einmal oder schreib uns an hello@themountaincamp.de.",
    basisTitle: "Worauf der Plan basiert",
    basis: [
      "Lockeres Training macht den Großteil aus. Im Winter kommt etwas zügiges Tempo dazu, ab dem Frühjahr wenige, dafür harte Einheiten.",
      "Große Sprünge in einer einzelnen Einheit erhöhen das Verletzungsrisiko. Deshalb wächst der lange Lauf in kleinen Schritten.",
      "Schweres Krafttraining und Sprünge zusammen verbessern die Laufleistung stärker als eine Methode allein.",
      "Wer regelmäßig bergab trainiert, hat nach Abstiegen weniger Muskelkater. Genau das brauchst du für fünf Tage Abstiege.",
      "Drei Wochen Training, eine leichtere Woche. Zwei lange Tage am Stück im Sommer. Eine ruhige Woche vor dem Camp.",
    ],
    basisSources: "Die Studien dazu stehen am Ende deiner Mail.",
    faqTitle: "Häufige Fragen: Trailrunning für Anfänger",
    faq: [
      {
        q: "Wie fange ich mit Trailrunning an?",
        a: "Mit lockeren Läufen auf einfachen Wegen und viel Geduld. Steile Anstiege gehst du zügig, statt sie zu laufen. Der Plan startet bei deinem aktuellen Umfang, auch wenn du nur 0 bis 10 km pro Woche läufst, und steigert dich langsam.",
      },
      {
        q: "Wie viele Kilometer pro Woche brauche ich als Trailrunning-Anfänger?",
        a: "Es gibt keinen Mindestumfang. Im Gelände zählt die Zeit auf den Beinen mehr als die Kilometer, deshalb rechnet der Plan in Minuten und Höhenmetern statt in Kilometern pro Stunde oder Pace.",
      },
      {
        q: "Brauche ich Krafttraining für Trailrunning?",
        a: "Ja. Zwei kurze Einheiten pro Woche helfen dir bergauf und beim kontrollierten Bergablaufen. Der Plan enthält die Übungen für jede Phase, angepasst an deine Erfahrung im Kraftraum.",
      },
      {
        q: "Kann ich ohne Berge für Trailrunning trainieren?",
        a: "Ja. Treppen, Brückenrampen und ein Laufband mit Steigung ersetzen die Anstiege. Wenn du im Flachen trainierst, baut der Plan diese Alternativen automatisch ein.",
      },
      {
        q: "Wie lange läuft der Trainingsplan?",
        a: "Vom nächsten Montag bis zum Mountaincamp im August 2027. Er ist in Phasen aufgebaut: Grundlage, Aufbau, spezifische Vorbereitung auf die Berge und eine ruhige Woche vor dem Camp.",
      },
      {
        q: "Ist der Trainingsplan kostenlos?",
        a: "Ja. Du bekommst ihn als PDF per Mail, zum Ausdrucken oder fürs Handy.",
      },
    ],
    ctaTitle: "Noch kein Ticket?",
    ctaText: "Das Mountaincamp findet vom 18. bis 22. August 2027 in Hochkrimml statt. Für alle Leistungsniveaus.",
    ctaButton: "Zu den Tickets",
    home: "Home",
    imprint: "Impressum",
    privacyPolicy: "Datenschutz",
  },
  en: {
    heroTitle: "Training plan",
    heroSubtitle: "Trail running training plan for beginners and intermediate runners. Matched to your level, free as a PDF by email.",
    introTitle: "Trail running training for beginners",
    introText:
      "Five days of trail running in Hochkrimml are different from a loop in the park. This plan gets you there week by week, even if you are just getting into trail running: easy runs for endurance, intervals and hill runs for speed, strength training for climbs and descents.",
    pillars: [
      {
        title: "Base",
        text: "Around 80 % of your training is easy. Your long run grows in small steps, never more than 10 % beyond your longest run of the past 30 days.",
      },
      {
        title: "Intervals",
        text: "Speed play in winter, hill intervals in spring, long climbs and downhill training in summer.",
      },
      {
        title: "Strength",
        text: "Two short sessions per week. Heavy compound lifts and jumps, adapted to your experience.",
      },
    ],
    formTitle: "Get your free training plan",
    formSubtitle: "Seven questions, one minute. Your personal trail running training plan arrives in your inbox as a PDF.",
    firstName: "First name",
    email: "Email",
    goal: "Which route do you want to finish comfortably at the camp?",
    goalOptions: ["Short route", "Medium route", "Long route"],
    weeklyKm: "How many kilometres do you currently run per week?",
    longestRun: "Your longest run in the past 30 days (km)",
    longestRunHint: "None yet? Enter 0.",
    runDays: "How many days per week can you run?",
    experience: "How long have you been running regularly?",
    experienceOptions: ["Less than 1 year", "1 to 3 years", "More than 3 years"],
    strength: "How much strength training experience do you have?",
    strengthOptions: ["None", "Some", "Regular"],
    terrain: "Where do you usually train?",
    terrainOptions: ["In the mountains", "In hilly terrain", "On flat ground"],
    health: "I am healthy and able to exercise safely. I understand that this plan does not replace medical advice.",
    newsletter: "I would like to receive training tips and news about other Mountaincamp events and giveaways by email. Unsubscribe at any time.",
    privacy: "We use your details to send you the plan. More in our",
    privacyLink: "privacy policy",
    submit: "Email me my plan",
    submitting: "Building your plan",
    success: "Your plan is on its way. Check your inbox, and your spam folder just in case.",
    errorRequired: "Please answer all questions and confirm the health note.",
    errorRate: "You have already requested several plans today. Please try again tomorrow.",
    errorTooLate: "Camp 2027 is just around the corner, so it is too late for a plan. See you on the trail.",
    errorGeneric: "Something went wrong. Please try again or email us at hello@themountaincamp.de.",
    basisTitle: "What the plan is based on",
    basis: [
      "Easy training makes up most of the work. In winter some faster running is added, from spring a few hard sessions.",
      "Big jumps in a single session raise injury risk. That is why your long run grows in small steps.",
      "Heavy strength work and jumps combined improve running performance more than one method alone.",
      "Regular downhill training means less muscle soreness after descents. That is what five days of descents require.",
      "Three weeks of training, one easier week. Two long days in a row in summer. An easy week before the camp.",
    ],
    basisSources: "The studies behind it are listed at the end of your email.",
    faqTitle: "Trail running for beginners: common questions",
    faq: [
      {
        q: "How do I get started with trail running?",
        a: "With easy runs on simple trails and plenty of patience. Power hike the steep climbs instead of running them. The plan starts from your current volume, even at 0 to 10 km per week, and builds you up slowly.",
      },
      {
        q: "How many kilometres per week do I need as a trail running beginner?",
        a: "There is no minimum. On trails, time on your feet matters more than distance, so the plan works in minutes and metres of climbing instead of pace.",
      },
      {
        q: "Do I need strength training for trail running?",
        a: "Yes. Two short sessions per week help you on the climbs and on controlled descents. The plan includes the exercises for every phase, adapted to your gym experience.",
      },
      {
        q: "Can I train for trail running without mountains?",
        a: "Yes. Stairs, bridge ramps and an incline treadmill replace the climbs. If you train on flat ground, the plan adds these alternatives automatically.",
      },
      {
        q: "How long does the training plan run?",
        a: "From next Monday until Mountaincamp in August 2027. It is built in phases: base, build, mountain-specific preparation and an easy week before the camp.",
      },
      {
        q: "Is the training plan free?",
        a: "Yes. You get it as a PDF by email, to print or keep on your phone.",
      },
    ],
    ctaTitle: "No ticket yet?",
    ctaText: "Mountaincamp takes place from 18 to 22 August 2027 in Hochkrimml. For every level.",
    ctaButton: "Get your ticket",
    home: "Home",
    imprint: "Imprint",
    privacyPolicy: "Privacy",
  },
}

const KM_OPTIONS = ["0-10", "10-25", "25-40", "40-60", "60+"] as const
const DAY_OPTIONS = [3, 4, 5, 6] as const
const EXPERIENCE_VALUES = ["lt1", "1to3", "gt3"] as const
const STRENGTH_VALUES = ["none", "some", "regular"] as const
const TERRAIN_VALUES = ["mountains", "hills", "flat"] as const
const GOAL_VALUES = ["short", "medium", "long"] as const
const GOAL_DETAIL = ["8-12 km · 600-1000 Hm", "10-16 km · 800-1300 Hm", "14-22 km · 1000-1900 Hm"]

type Status = "idle" | "submitting" | "success" | "error"

function Choice<V extends string | number>({
  label,
  name,
  options,
  value,
  onChange,
}: {
  label: string
  name: string
  options: { value: V; label: string }[]
  value: V | null
  onChange: (v: V) => void
}) {
  return (
    <fieldset className="space-y-2">
      <legend className="mb-2 text-sm font-bold">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => {
          const active = value === o.value
          return (
            <label
              key={String(o.value)}
              className={cn(
                "cursor-pointer border px-4 py-2 text-sm transition-colors focus-within:ring-2 focus-within:ring-primary",
                active ? "border-primary bg-primary text-white" : "border-gray-300 bg-white hover:border-primary",
              )}
            >
              <input
                type="radio"
                name={name}
                value={String(o.value)}
                checked={active}
                onChange={() => onChange(o.value)}
                className="sr-only"
              />
              {o.label}
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}

function Section({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.6 }}
      className={className}
    >
      {children}
    </motion.div>
  )
}

export default function TrainingPlanPage() {
  const { language } = useLanguage()
  const lang = language === "en" ? "en" : "de"
  const c = copy(lang, "trainingsplan.seite", COPY)

  const [firstName, setFirstName] = useState("")
  const [email, setEmail] = useState("")
  const [goal, setGoal] = useState<(typeof GOAL_VALUES)[number] | null>(null)
  const [weeklyKm, setWeeklyKm] = useState<(typeof KM_OPTIONS)[number] | null>(null)
  const [longestRunKm, setLongestRunKm] = useState("")
  const [runDays, setRunDays] = useState<(typeof DAY_OPTIONS)[number] | null>(null)
  const [experience, setExperience] = useState<(typeof EXPERIENCE_VALUES)[number] | null>(null)
  const [strength, setStrength] = useState<(typeof STRENGTH_VALUES)[number] | null>(null)
  const [terrain, setTerrain] = useState<(typeof TERRAIN_VALUES)[number] | null>(null)
  const [health, setHealth] = useState(false)
  const [newsletter, setNewsletter] = useState(false)
  const [website, setWebsite] = useState("")
  const [status, setStatus] = useState<Status>("idle")
  const [error, setError] = useState("")

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (status === "submitting") return
    if (!goal || !weeklyKm || !runDays || !experience || !strength || !terrain || longestRunKm === "" || !health) {
      setError(c.errorRequired)
      setStatus("error")
      return
    }
    setStatus("submitting")
    setError("")
    try {
      const res = await fetch("/api/training-plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firstName,
          email,
          lang,
          weeklyKm,
          longestRunKm: Number(longestRunKm.replace(",", ".")),
          runDays,
          experience,
          strength,
          terrain,
          goal,
          health,
          newsletter,
          website,
        }),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => null)
        setError(
          data?.error === "rate_limited"
            ? c.errorRate
            : data?.error === "too_late"
              ? c.errorTooLate
              : data?.error === "invalid_input"
                ? c.errorRequired
                : c.errorGeneric,
        )
        setStatus("error")
        return
      }
      setStatus("success")
      trackMeta("Lead", { content_name: "Trainingsplan" })
    } catch {
      setError(c.errorGeneric)
      setStatus("error")
    }
  }

  const icons = [Footprints, Mountain, Dumbbell]

  return (
    <div className="min-h-screen bg-white text-gray-900">
      {/* @block 01 Kopfbereich */}
      <SiteHeader />

      <div className="relative h-[50vh] min-h-[400px]">
        <Image
          src="/images/summit-view.jpeg"
          alt={lang === "de" ? "Zwei Trailrunner vor Alpenpanorama" : "Two trail runners in front of an alpine panorama"}
          fill
          className="object-cover"
          priority
          fetchPriority="high"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/70 via-black/50 to-black" />
        <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center">
          <motion.h1
            className="mb-4 text-4xl font-bold uppercase text-white md:text-6xl"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
          >
            {c.heroTitle}
            <span className="sr-only">
              {lang === "de" ? ": Trailrunning Trainingsplan für Anfänger, kostenlos" : ": free trail running training plan for beginners"}
            </span>
          </motion.h1>
          <motion.p
            className="max-w-2xl text-xl text-white/80 md:text-2xl"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.4 }}
          >
            {c.heroSubtitle}
          </motion.p>
        </div>
      </div>

      <div className="container mx-auto px-4 py-12">
        <div className="mx-auto max-w-5xl">
          {/* @block 02 Formular */}
          <Section className="mb-12">
            <div id="formular" className="scroll-mt-24 border border-gray-200 p-6 md:p-10">
              <h2 className="mb-2 text-2xl font-bold uppercase">{c.formTitle}</h2>
              <p className="mb-8 text-gray-600">{c.formSubtitle}</p>

              {status === "success" ? (
                <div className="flex items-start gap-3 border border-primary/20 bg-primary/5 px-4 py-4 font-medium">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                  <span>{c.success}</span>
                </div>
              ) : (
                <form onSubmit={submit} className="space-y-8" noValidate>
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <label className="block">
                      <span className="mb-2 block text-sm font-bold">{c.firstName}</span>
                      <Input required maxLength={60} value={firstName} onChange={(e) => setFirstName(e.target.value)} autoComplete="given-name" className="h-12" />
                    </label>
                    <label className="block">
                      <span className="mb-2 block text-sm font-bold">{c.email}</span>
                      <Input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" className="h-12" />
                    </label>
                  </div>

                  <div>
                    <Choice
                      label={c.goal}
                      name="goal"
                      value={goal}
                      onChange={setGoal}
                      options={GOAL_VALUES.map((v, i) => ({ value: v, label: `${c.goalOptions[i]} · ${lang === "en" ? GOAL_DETAIL[i].replace("Hm", "m") : GOAL_DETAIL[i]}` }))}
                    />
                  </div>

                  <Choice
                    label={c.weeklyKm}
                    name="weeklyKm"
                    value={weeklyKm}
                    onChange={setWeeklyKm}
                    options={KM_OPTIONS.map((v) => ({ value: v, label: `${v.replace("-", " - ")} km` }))}
                  />

                  <label className="block max-w-xs">
                    <span className="mb-2 block text-sm font-bold">{c.longestRun}</span>
                    <Input
                      required
                      inputMode="decimal"
                      value={longestRunKm}
                      onChange={(e) => setLongestRunKm(e.target.value.replace(/[^0-9.,]/g, "").slice(0, 5))}
                      className="h-12"
                    />
                    <span className="mt-1 block text-xs text-gray-500">{c.longestRunHint}</span>
                  </label>

                  <Choice label={c.runDays} name="runDays" value={runDays} onChange={setRunDays} options={DAY_OPTIONS.map((v) => ({ value: v, label: String(v) }))} />
                  <Choice
                    label={c.experience}
                    name="experience"
                    value={experience}
                    onChange={setExperience}
                    options={EXPERIENCE_VALUES.map((v, i) => ({ value: v, label: c.experienceOptions[i] }))}
                  />
                  <Choice
                    label={c.strength}
                    name="strength"
                    value={strength}
                    onChange={setStrength}
                    options={STRENGTH_VALUES.map((v, i) => ({ value: v, label: c.strengthOptions[i] }))}
                  />
                  <Choice
                    label={c.terrain}
                    name="terrain"
                    value={terrain}
                    onChange={setTerrain}
                    options={TERRAIN_VALUES.map((v, i) => ({ value: v, label: c.terrainOptions[i] }))}
                  />

                  {/* Honeypot */}
                  <input
                    type="text"
                    name="website"
                    tabIndex={-1}
                    autoComplete="off"
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                    className="absolute left-[-9999px] h-0 w-0 opacity-0"
                    aria-hidden="true"
                  />

                  <div className="space-y-3 text-sm">
                    <label className="flex items-start gap-3">
                      <input type="checkbox" checked={health} onChange={(e) => setHealth(e.target.checked)} className="mt-1 h-4 w-4 accent-[hsl(14_100%_62%)]" />
                      <span>{c.health}</span>
                    </label>
                    <label className="flex items-start gap-3">
                      <input type="checkbox" checked={newsletter} onChange={(e) => setNewsletter(e.target.checked)} className="mt-1 h-4 w-4 accent-[hsl(14_100%_62%)]" />
                      <span>{c.newsletter}</span>
                    </label>
                    <p className="text-xs text-gray-500">
                      {c.privacy}{" "}
                      <Link href="/datenschutz" className="underline hover:text-primary">
                        {c.privacyLink}
                      </Link>
                      .
                    </p>
                  </div>

                  {status === "error" && error && <p className="text-sm text-destructive">{error}</p>}

                  <Button type="submit" size="lg" disabled={status === "submitting"} className="h-12 w-full uppercase md:w-auto">
                    {status === "submitting" ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        {c.submitting}
                      </>
                    ) : (
                      c.submit
                    )}
                  </Button>
                </form>
              )}
            </div>
          </Section>

          {/* @block 03 Einleitung */}
          <Section className="mb-12">
            <h2 className="mb-6 text-3xl font-bold">{c.introTitle}</h2>
            <p className="mb-8 max-w-3xl text-gray-600">{c.introText}</p>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              {c.pillars.map((p, i) => {
                const Icon = icons[i] ?? Mountain
                return (
                  <div key={i} className="border border-gray-200 bg-gray-50 p-6">
                    <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-full bg-primary/20">
                      <Icon className="h-5 w-5 text-primary" />
                    </div>
                    <h3 className="mb-2 text-xl font-bold uppercase">{p.title}</h3>
                    <p className="text-sm text-gray-600">{p.text}</p>
                  </div>
                )
              })}
            </div>
          </Section>

          {/* @block 04 Grundlagen */}
          <Section className="mb-12">
            <h2 className="mb-6 text-2xl font-bold uppercase">{c.basisTitle}</h2>
            <ul className="space-y-3 text-gray-600">
              {c.basis.map((b, i) => (
                <li key={i} className="flex items-start gap-3">
                  <div className="mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/20">
                    <Mountain className="h-3 w-3 text-primary" />
                  </div>
                  <span>{b}</span>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-sm text-gray-500">{c.basisSources}</p>
          </Section>

          {/* @block 05 FAQ */}
          <Section className="mb-12">
            <h2 className="mb-6 text-2xl font-bold uppercase">{c.faqTitle}</h2>
            <div className="divide-y divide-gray-200 border-y border-gray-200">
              {c.faq.map((f, i) => (
                <details key={i} className="group py-4">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-bold">
                    <h3>{f.q}</h3>
                    <span className="text-primary transition-transform group-open:rotate-45">+</span>
                  </summary>
                  <p className="mt-3 text-gray-600">{f.a}</p>
                </details>
              ))}
            </div>
            <script
              type="application/ld+json"
              dangerouslySetInnerHTML={{
                __html: JSON.stringify({
                  "@context": "https://schema.org",
                  "@type": "FAQPage",
                  mainEntity: c.faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
                }).replace(/</g, "\\u003c"),
              }}
            />
          </Section>

          {/* @block 06 Tickets */}
          <Section className="mb-4">
            <div className="bg-black p-8 text-white md:p-10">
              <h2 className="mb-3 text-2xl font-bold uppercase">{c.ctaTitle}</h2>
              <p className="mb-6 max-w-2xl text-white/80">{c.ctaText}</p>
              <Button asChild size="lg" className="uppercase">
                <Link href="/tickets">{c.ctaButton}</Link>
              </Button>
            </div>
          </Section>
        </div>
      </div>

      {/* @block 07 Footer */}
      <footer className="border-t border-gray-200 bg-gray-100 py-8">
        <div className="container mx-auto px-4">
          <div className="flex flex-col items-center justify-between md:flex-row">
            <div className="mb-4 md:mb-0">
              <Image src="/images/mountaincamp-logo-black.png" alt="Mountaincamp Logo" width={150} height={29} className="h-10 w-auto" />
            </div>
            <div className="flex gap-8">
              <Link href="/" className="text-gray-600 transition-colors hover:text-primary">
                {c.home}
              </Link>
              <Link href="/impressum" className="text-gray-600 transition-colors hover:text-primary">
                {c.imprint}
              </Link>
              <Link href="/datenschutz" className="text-gray-600 transition-colors hover:text-primary">
                {c.privacyPolicy}
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}
