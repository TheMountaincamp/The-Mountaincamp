/** @jsxRuntime classic */
/** @jsx h */
/** @jsxFrag Frag */
import fs from "node:fs"
import path from "node:path"
import * as BundledReact from "react"
import { Document, Font, Image, Page, StyleSheet, Text, View, renderToBuffer } from "@react-pdf/renderer"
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

// Keine Silbentrennung mitten im Wort
Font.registerHyphenationCallback((word) => [word])

const ORANGE = "#FF6F3D"
const BLACK = "#141414"
const DUST = "#F3EEE7"
const GREY = "#6B6B6B"
const LINE = "#E2DCD3"
const PHASE_COLORS = ["#D9CFC2", "#FFB79C", ORANGE, "#8A8A8A", BLACK]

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
  tile: { flex: 1, backgroundColor: DUST, paddingVertical: 10, paddingHorizontal: 10 },
  tileAccent: { backgroundColor: ORANGE },
  tileLabel: { fontSize: 7.5, color: GREY, textTransform: "uppercase", letterSpacing: 0.5 },
  tileValue: { fontFamily: "Helvetica-Bold", fontSize: 14, marginTop: 4, lineHeight: 1.15 },
  tileSub: { fontSize: 7.5, color: GREY, marginTop: 3 },
  rpe: { flex: 1, padding: 8 },
  rule: { width: "48%", flexDirection: "row", marginBottom: 6 },
  noteBox: { borderLeftWidth: 3, borderLeftColor: ORANGE, paddingLeft: 10, paddingVertical: 4 },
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

  const tiles: [string, string, string][] = [
    [c.goal, goalName(plan.input.goal, lang), goalRoute(plan.input.goal, lang)],
    [t("Dauer", "Duration"), `${plan.weeks.length} ${c.weeks}`, `${t("ab", "from")} ${fmtDate(plan.startDate, lang, true)}`],
    [t("Pro Woche", "Per week"), `${plan.runDays} ${t("Läufe", "runs")}`, t("+ 2 × Kraft", "+ 2 × strength")],
    [t("Höchster Umfang", "Peak volume"), fmtMinutes(plan.peakMinutes, lang), `${t("längster Lauf", "longest run")} ${fmtMinutes(plan.longestLongRun, lang)}`],
  ]

  const phaseShort: Record<string, string> = {
    base: t("Umfang aufbauen, fast alles locker", "Build volume, almost all easy"),
    build: t("Bergintervalle, schwereres Krafttraining", "Hill intervals, heavier strength work"),
    specific: t("Lange Anstiege, bergab, 2 lange Tage", "Long climbs, downhill, 2 long days"),
    taper: t("Weniger Umfang, erholt ankommen", "Less volume, arrive rested"),
    camp: t("Ankommen und laufen", "Arrive and run"),
  }

  const rpeScale = [
    { k: "RPE 2-3", name: t("Regeneration", "Recovery"), talk: t("Sehr locker", "Very easy"), bg: DUST, fg: BLACK },
    { k: "RPE 3-4", name: t("Locker", "Easy"), talk: t("Ganze Sätze möglich", "Full sentences"), bg: "#FFD9C9", fg: BLACK },
    { k: "RPE 6-7", name: t("Tempo, Schwelle", "Tempo, threshold"), talk: t("Nur kurze Sätze", "Short sentences only"), bg: ORANGE, fg: "#FFFFFF" },
    { k: "RPE 8-9", name: t("Intervalle", "Intervals"), talk: t("Nur einzelne Wörter", "Single words only"), bg: BLACK, fg: "#FFFFFF" },
  ]

  const ruleItems = [
    t("Du kannst Tage tauschen. Zwischen zwei harten Tagen liegt ein lockerer oder freier Tag.", "You can swap days. Keep an easy or rest day between two hard days."),
    t("War eine Woche zu viel? Dann wiederhole sie.", "Was a week too much? Repeat it."),
    t("Bei Krankheit oder Schmerzen über 3 von 10, die beim Laufen stärker werden: Pause.", "Ill, or pain above 3 out of 10 that gets worse while running: take a break."),
    t("Der Wochenumfang ist reine Laufzeit. Krafttraining kommt dazu.", "Weekly volume is running time only. Strength comes on top."),
    t("Die Übungen für Kraft A und B stehen am Anfang jeder Phase. Am besten am Tag der harten Laufeinheit.", "Strength A and B are listed at the start of each phase. Ideally on the day of your hard run."),
    t("Erledigte Einheiten im Kästchen rechts abhaken.", "Tick off finished sessions in the box on the right."),
  ]

  const Footer = () => (
    <View style={s.footer} fixed>
      <Text>{footer}</Text>
      <Text render={({ pageNumber, totalPages }) => `${pageNumber} / ${totalPages}`} />
    </View>
  )

  return (
    <Document title={c.subject} author="Mountaincamp" language={lang}>
      {/* Deckblatt: alles Wichtige auf einen Blick */}
      <Page size="A4" style={s.page}>
        <View style={s.cover}>
          {logo ? <Image src={logo} style={s.logo} /> : <Text style={s.logoText}>MOUNTAINCAMP</Text>}
          <Text style={s.title}>{t("Trainingsplan", "Training plan")}</Text>
          <Text style={s.subtitle}>
            {t("Mountaincamp 2027 · Hochkrimml · 18. bis 22. August", "Mountaincamp 2027 · Hochkrimml · 18 to 22 August")}
            {name ? `   ·   ${t("für", "for")} ${name}` : ""}
          </Text>
        </View>

        <Text style={{ fontSize: 10.5, marginBottom: 12 }}>
          <Text style={s.bold}>{c.hi(name || (lang === "en" ? "there" : "du"))} </Text>
          {t(
            "Dein Plan bringt dich Woche für Woche gesund ans Ziel. Auf dieser Seite steht alles, was du für den Start wissen musst.",
            "Your plan gets you to your goal safely, week by week. This page has everything you need to get started.",
          )}
        </Text>

        {/* Kennzahlen */}
        <View style={[s.row, { marginBottom: 18 }]}>
          {tiles.map((tile, i) => (
            <View key={i} style={[s.tile, i === 0 ? s.tileAccent : {}, i < tiles.length - 1 ? { marginRight: 8 } : {}]}>
              <Text style={[s.tileLabel, i === 0 ? { color: "#FFFFFF" } : {}]}>{tile[0]}</Text>
              <Text style={[s.tileValue, i === 0 ? { color: "#FFFFFF" } : {}]}>{tile[1]}</Text>
              <Text style={[s.tileSub, i === 0 ? { color: "#FFE3D8" } : {}]}>{tile[2]}</Text>
            </View>
          ))}
        </View>

        {/* Phasen als Zeitleiste */}
        <Text style={[s.h2, { marginTop: 0 }]}>{c.phasesTitle}</Text>
        <View style={[s.row, { marginBottom: 4 }]}>
          {plan.phases.map((p, i) => (
            <View key={p.phase} style={{ flex: p.weeks, height: 10, backgroundColor: PHASE_COLORS[i % PHASE_COLORS.length], marginRight: i < plan.phases.length - 1 ? 2 : 0 }} />
          ))}
        </View>
        <View style={[s.row, { marginBottom: 18, marginTop: 6 }]}>
          {plan.phases.map((p, i) => (
            <View key={p.phase} style={{ flex: 1, paddingRight: 6 }}>
              <View style={s.row}>
                <View style={{ width: 7, height: 7, marginTop: 2, marginRight: 4, backgroundColor: PHASE_COLORS[i % PHASE_COLORS.length] }} />
                <Text style={[s.bold, { fontSize: 8.5 }]}>{p.name}</Text>
              </View>
              <Text style={[s.muted, { fontSize: 7.5 }]}>
                {fmtDate(p.from, lang)} - {fmtDate(p.to, lang)} · {p.weeks} {p.weeks === 1 ? t("Woche", "week") : c.weeks}
              </Text>
              <Text style={{ fontSize: 7.5, marginTop: 1 }}>{phaseShort[p.phase]}</Text>
            </View>
          ))}
        </View>

        {/* Belastung */}
        <Text style={s.h2}>{t("So fühlt sich die Belastung an", "How the effort should feel")}</Text>
        <View style={[s.row, { marginBottom: 6 }]}>
          {rpeScale.map((r, i) => (
            <View key={i} style={[s.rpe, { backgroundColor: r.bg }, i < rpeScale.length - 1 ? { marginRight: 6 } : {}]}>
              <Text style={[s.bold, { color: r.fg, fontSize: 11 }]}>{r.k}</Text>
              <Text style={[s.bold, { color: r.fg, fontSize: 8.5, marginTop: 2 }]}>{r.name}</Text>
              <Text style={{ color: r.fg, fontSize: 8, marginTop: 2 }}>{r.talk}</Text>
            </View>
          ))}
        </View>
        <Text style={[s.muted, { fontSize: 8, marginBottom: 18 }]}>
          {t(
            "RPE = gefühlte Anstrengung auf einer Skala von 1 bis 10. Auf Trails besser als ein Tempo pro Kilometer, weil Steigung und Untergrund dein Tempo ständig verändern. Etwa 80 % deines Trainings sind locker.",
            "RPE = perceived effort on a scale of 1 to 10. Better than pace on trails, because gradient and terrain keep changing your speed. About 80 % of your training is easy.",
          )}
        </Text>

        {/* Spielregeln */}
        <Text style={s.h2}>{t("Spielregeln", "Ground rules")}</Text>
        <View style={[s.row, { flexWrap: "wrap", marginBottom: plan.notes.length ? 12 : 0 }]}>
          {ruleItems.map((r, i) => (
            <View key={i} style={[s.rule, i % 2 === 0 ? { marginRight: "4%" } : {}]}>
              <Text style={[s.bold, { color: ORANGE, width: 14 }]}>{i + 1}</Text>
              <Text style={{ flex: 1, fontSize: 8.5 }}>{r}</Text>
            </View>
          ))}
        </View>

        {plan.notes.length > 0 && (
          <View style={s.noteBox}>
            <Text style={[s.bold, { marginBottom: 3 }]}>{c.notesTitle}</Text>
            <Bullets items={plan.notes} />
          </View>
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
