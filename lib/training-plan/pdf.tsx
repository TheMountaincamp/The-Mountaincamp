/** @jsxRuntime classic */
/** @jsx h */
/** @jsxFrag Frag */
import fs from "node:fs"
import path from "node:path"
import * as BundledReact from "react"
import { Document, Image, Page, StyleSheet, Text, View, renderToBuffer } from "@react-pdf/renderer"
import { fmtMinutes, goalName, goalRoute, type PlanWeek, type TrainingPlan } from "./generator"
import { copyFor, DAYS, fmtDate, SOURCES } from "./email"

// Next.js 14 bündelt im Server-Code eine eigene React-Version. @react-pdf/renderer
// läuft als externes Paket mit der React-Version aus node_modules. Die Elemente
// müssen von derselben React-Instanz stammen, sonst erkennt react-pdf sie nicht.
const NodeReact: typeof BundledReact = (() => {
  try {
    // eslint-disable-next-line no-eval
    return eval("require")("react")
  } catch {
    return BundledReact
  }
})()
const h = NodeReact.createElement
const Frag = NodeReact.Fragment
void h
void Frag

const ORANGE = "#FF6F3D"
const BLACK = "#141414"
const DUST = "#F3EEE7"
const GREY = "#6B6B6B"
const LINE = "#E2DCD3"

const s = StyleSheet.create({
  page: { paddingTop: 36, paddingBottom: 48, paddingHorizontal: 40, fontFamily: "Helvetica", fontSize: 9.5, color: BLACK, lineHeight: 1.4 },
  footer: { position: "absolute", bottom: 20, left: 40, right: 40, flexDirection: "row", justifyContent: "space-between", fontSize: 7.5, color: GREY },
  cover: { backgroundColor: BLACK, color: "#FFFFFF", marginHorizontal: -40, marginTop: -36, paddingHorizontal: 40, paddingTop: 30, paddingBottom: 22, marginBottom: 14 },
  logo: { width: 140, marginBottom: 20 },
  logoText: { fontFamily: "Helvetica-Bold", fontSize: 18, letterSpacing: 2, marginBottom: 28 },
  title: { fontFamily: "Helvetica-Bold", fontSize: 30, lineHeight: 1.15, textTransform: "uppercase", letterSpacing: 1, marginBottom: 6 },
  subtitle: { fontSize: 11, color: "#CFCFCF", marginTop: 4 },
  h2: { fontFamily: "Helvetica-Bold", fontSize: 12, textTransform: "uppercase", letterSpacing: 0.5, marginTop: 12, marginBottom: 5 },
  phaseTitle: { fontFamily: "Helvetica-Bold", fontSize: 20, lineHeight: 1.2, color: ORANGE, textTransform: "uppercase", marginBottom: 4 },
  muted: { color: GREY },
  bold: { fontFamily: "Helvetica-Bold" },
  box: { backgroundColor: DUST, padding: 12, marginBottom: 8 },
  row: { flexDirection: "row" },
  bullet: { flexDirection: "row", marginBottom: 3 },
  dot: { width: 10, color: ORANGE, fontFamily: "Helvetica-Bold" },
  week: { marginBottom: 10, borderWidth: 1, borderColor: LINE },
  weekHead: { flexDirection: "row", justifyContent: "space-between", backgroundColor: DUST, paddingVertical: 5, paddingHorizontal: 8 },
  weekHeadDeload: { backgroundColor: "#EAEAEA" },
  session: { flexDirection: "row", paddingVertical: 4, paddingHorizontal: 8, borderTopWidth: 0.5, borderTopColor: LINE },
  day: { width: 28, color: GREY, fontFamily: "Helvetica-Bold" },
  check: { width: 9, height: 9, borderWidth: 0.8, borderColor: GREY, marginTop: 1.5, marginLeft: 8 },
  strengthBox: { borderWidth: 1, borderColor: LINE, padding: 10, marginTop: 8, marginBottom: 14 },
})

function logoSrc() {
  // Liegt im Deployment über outputFileTracingIncludes bei der Funktion
  const file = path.join(process.cwd(), "public/images/mountaincamp-logo-white.png")
  try {
    return fs.readFileSync(file)
  } catch {
    return null
  }
}

function Bullets({ items }: { items: string[] }) {
  return (
    <View>
      {items.map((t, i) => (
        <View key={i} style={s.bullet}>
          <Text style={s.dot}>·</Text>
          <Text style={{ flex: 1 }}>{t}</Text>
        </View>
      ))}
    </View>
  )
}

function WeekBlock({ w, plan, c }: { w: PlanWeek; plan: TrainingPlan; c: ReturnType<typeof copyFor> }) {
  const lang = plan.input.lang
  const days = DAYS[lang]
  const byDay = new Map<number, PlanWeek["sessions"]>()
  for (const x of w.sessions) byDay.set(x.day, [...(byDay.get(x.day) ?? []), x])
  const rows = [...byDay.entries()].sort((a, b) => a[0] - b[0])
  return (
    <View style={s.week} wrap={false}>
      <View style={w.deload ? [s.weekHead, s.weekHeadDeload] : s.weekHead}>
        <Text style={s.bold}>
          {c.week} {w.number} · {fmtDate(w.start, lang)} - {fmtDate(addDays(w.start, 6), lang)}
        </Text>
        {w.phase !== "camp" && (
          <Text style={s.muted}>
            {c.runTime} {fmtMinutes(w.runMinutes, lang)}
            {w.deload ? ` · ${c.deload}` : ""}
          </Text>
        )}
      </View>
      {rows.map(([day, list]) => {
        const main = list.filter((x) => x.kind !== "strength")
        const extra = list.filter((x) => x.kind === "strength").map((x) => x.title)
        return (
          <View key={day} style={s.session}>
            <Text style={s.day}>{days[day]}</Text>
            <View style={{ flex: 1 }}>
              {main.map((x, i) => (
                <Text key={i}>
                  <Text style={s.bold}>{x.title} </Text>
                  {x.detail}
                </Text>
              ))}
              {extra.length > 0 && <Text style={s.muted}>+ {extra.join(", ")}</Text>}
            </View>
            <View style={s.check} />
          </View>
        )
      })}
    </View>
  )
}

function addDays(iso: string, n: number) {
  return new Date(new Date(iso + "T00:00:00Z").getTime() + n * 86_400_000).toISOString().slice(0, 10)
}

export function PlanDocument({ plan }: { plan: TrainingPlan }) {
  const lang = plan.input.lang
  const c = copyFor(lang)
  const t = c.t
  const name = plan.input.firstName.trim()
  const logo = logoSrc()
  const footer = `Mountaincamp · ${t("Trainingsplan", "Training plan")}${name ? ` · ${name}` : ""}`

  const overview: [string, string][] = [
    [c.goal, goalName(plan.input.goal, lang)],
    [c.route, goalRoute(plan.input.goal, lang)],
    [c.start, fmtDate(plan.startDate, lang, true)],
    [c.weeks, String(plan.weeks.length)],
    [c.days, String(plan.runDays)],
    [c.peak, fmtMinutes(plan.peakMinutes, lang)],
    [c.longest, fmtMinutes(plan.longestLongRun, lang)],
  ]

  const Footer = () => (
    <View style={s.footer} fixed>
      <Text>{footer}</Text>
      <Text render={({ pageNumber, totalPages }) => `${pageNumber} / ${totalPages}`} />
    </View>
  )

  return (
    <Document title={c.subject} author="Mountaincamp" language={lang}>
      {/* Deckblatt und Anleitung */}
      <Page size="A4" style={s.page}>
        <View style={s.cover}>
          {logo ? <Image src={logo} style={s.logo} /> : <Text style={s.logoText}>MOUNTAINCAMP</Text>}
          <Text style={s.title}>{t("Trainingsplan", "Training plan")}</Text>
          <Text style={s.subtitle}>
            {t("Mountaincamp 2027 · Hochkrimml · 18. bis 22. August", "Mountaincamp 2027 · Hochkrimml · 18 to 22 August")}
            {name ? `   ·   ${t("für", "for")} ${name}` : ""}
          </Text>
        </View>

        <View style={s.row}>
          <View style={{ flex: 1, marginRight: 16 }}>
            <Text style={[s.bold, { marginBottom: 4 }]}>{c.hi(name || (lang === "en" ? "there" : "du"))}</Text>
            <Text>{c.intro.charAt(0).toUpperCase() + c.intro.slice(1)}</Text>
          </View>
          <View style={[s.box, { width: 200 }]}>
            {overview.map(([k, v]) => (
              <View key={k} style={[s.row, { justifyContent: "space-between", marginBottom: 2 }]}>
                <Text style={s.muted}>{k}</Text>
                <Text style={[s.bold, { flex: 1, textAlign: "right", marginLeft: 8 }]}>{v}</Text>
              </View>
            ))}
          </View>
        </View>

        <Text style={s.h2}>{t("Die Phasen", "The phases")}</Text>
        {plan.phases.map((p) => (
          <View key={p.phase} style={[s.row, { marginBottom: 4 }]}>
            <Text style={[s.bold, { width: 90, color: ORANGE }]}>{p.name}</Text>
            <Text style={[s.muted, { width: 130 }]}>
              {fmtDate(p.from, lang)} - {fmtDate(p.to, lang, true)}
            </Text>
            <Text style={{ flex: 1 }}>{p.goal}</Text>
          </View>
        ))}

        <Text style={s.h2}>{c.howTo}</Text>
        <Text style={{ marginBottom: 6 }}>{c.rpeIntro}</Text>
        {c.rpe.map(([k, v]) => (
          <View key={k} style={[s.row, { marginBottom: 2 }]}>
            <Text style={[s.bold, { width: 60 }]}>{k}</Text>
            <Text style={{ flex: 1 }}>{v}</Text>
          </View>
        ))}
        <View style={{ marginTop: 6 }}>
          <Bullets items={[...c.rules, t("Das Kästchen rechts kannst du abhaken, wenn die Einheit erledigt ist.", "Tick the box on the right once a session is done.")]} />
        </View>

        {plan.notes.length > 0 && (
          <>
            <Text style={s.h2}>{c.notesTitle}</Text>
            <Bullets items={plan.notes} />
          </>
        )}
        <Footer />
      </Page>

      {/* Eine Seite (oder mehr) pro Phase */}
      {plan.phases.map((p) => (
        <Page key={p.phase} size="A4" style={s.page}>
          <Text style={s.phaseTitle}>{p.name}</Text>
          <Text style={[s.muted, { marginBottom: 4 }]}>
            {fmtDate(p.from, lang)} - {fmtDate(p.to, lang, true)} · {p.weeks} {c.weeks}
          </Text>
          <Text style={{ marginBottom: 6 }}>{p.goal}</Text>
          {p.strength && (
            <View style={s.strengthBox} wrap={false}>
              <Text style={s.bold}>{c.strengthTitle}</Text>
              <Text style={[s.muted, { marginBottom: 6 }]}>{c.strengthHint}</Text>
              <View style={s.row}>
                <View style={{ flex: 1, marginRight: 12 }}>
                  <Text style={[s.bold, { color: ORANGE }]}>A</Text>
                  {p.strength.A.map((x, i) => (
                    <Text key={i}>{x}</Text>
                  ))}
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[s.bold, { color: ORANGE }]}>B</Text>
                  {p.strength.B.map((x, i) => (
                    <Text key={i}>{x}</Text>
                  ))}
                </View>
              </View>
            </View>
          )}
          {plan.weeks
            .filter((w) => w.phase === p.phase)
            .map((w) => (
              <WeekBlock key={w.number} w={w} plan={plan} c={c} />
            ))}
          <Footer />
        </Page>
      ))}

      {/* Hintergrund */}
      <Page size="A4" style={s.page}>
        <Text style={[s.h2, { marginTop: 0 }]}>{c.whyTitle}</Text>
        <Bullets items={c.why} />
        <Text style={[s.h2, { fontSize: 10 }]}>{c.sources}</Text>
        {SOURCES.map((x) => (
          <Text key={x.url} style={s.muted}>
            {x.label} · {x.url}
          </Text>
        ))}
        <Text style={[s.muted, { marginTop: 14 }]}>{c.health}</Text>
        <View style={[s.box, { marginTop: 24, backgroundColor: BLACK }]}>
          <Text style={{ color: "#FFFFFF" }}>{c.ctaText}</Text>
          <Text style={{ color: ORANGE, fontFamily: "Helvetica-Bold", marginTop: 4 }}>themountaincamp.de/tickets</Text>
        </View>
        <Text style={{ marginTop: 20 }}>{c.sign}</Text>
        <Text style={s.bold}>Mountaincamp</Text>
        <Footer />
      </Page>
    </Document>
  )
}

export async function renderPlanPdf(plan: TrainingPlan) {
  return renderToBuffer(<PlanDocument plan={plan} />)
}

export function pdfFileName(plan: TrainingPlan) {
  return plan.input.lang === "en" ? "Mountaincamp-training-plan-2027.pdf" : "Mountaincamp-Trainingsplan-2027.pdf"
}
