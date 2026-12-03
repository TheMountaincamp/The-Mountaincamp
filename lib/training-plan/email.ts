import { CAMP_START, fmtMinutes, type Lang, type PlanWeek, type TrainingPlan } from "./generator"

const SITE = "https://themountaincamp.de"
const ORANGE = "#FF6F3D"
const BLACK = "#141414"
const DUST = "#F3EEE7"
const GREY = "#6B6B6B"

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")

const DAYS: Record<Lang, string[]> = {
  de: ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"],
  en: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
}

function fmtDate(iso: string, lang: Lang, withYear = false) {
  const d = new Date(iso + "T00:00:00Z")
  if (lang === "de") {
    const s = `${d.getUTCDate()}.${d.getUTCMonth() + 1}.`
    return withYear ? `${s}${d.getUTCFullYear()}` : s
  }
  const s = d.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" })
  return withYear ? `${s} ${d.getUTCFullYear()}` : s
}

function addDays(iso: string, n: number) {
  return new Date(new Date(iso + "T00:00:00Z").getTime() + n * 86_400_000).toISOString().slice(0, 10)
}

function copyFor(lang: Lang) {
  const t = (de: string, en: string) => (lang === "en" ? en : de)
  return {
    t,
    subject: t("Dein Trainingsplan für das Mountaincamp 2027", "Your training plan for Mountaincamp 2027"),
    hi: (name: string) => t(`Hi ${name},`, `Hi ${name},`),
    intro: t(
      "hier ist dein Plan bis zum Mountaincamp vom 18. bis 22. August 2027 in Hochkrimml. Er passt zu deinem aktuellen Niveau und baut Woche für Woche auf. Ziel: Du kommst gesund an und kannst fünf Tage am Stück in den Bergen laufen.",
      "here is your plan up to Mountaincamp, 18 to 22 August 2027 in Hochkrimml. It fits your current level and builds week by week. The goal: you arrive healthy and ready to run five days in a row in the mountains.",
    ),
    overview: t("Dein Plan auf einen Blick", "Your plan at a glance"),
    start: t("Start", "Start"),
    weeks: t("Wochen", "Weeks"),
    days: t("Lauftage pro Woche", "Running days per week"),
    peak: t("Höchster Wochenumfang", "Peak weekly volume"),
    longest: t("Längster Lauf", "Longest run"),
    howTo: t("So liest du den Plan", "How to read the plan"),
    rpeIntro: t(
      "Wir steuern über die gefühlte Anstrengung (RPE, Skala 1 bis 10). Das funktioniert auf Trail besser als Pace, weil Steigung und Untergrund das Tempo ständig ändern.",
      "We steer by perceived effort (RPE, scale 1 to 10). On trail this works better than pace, because gradient and terrain change your speed all the time.",
    ),
    rpe: [
      [t("RPE 2-3", "RPE 2-3"), t("Regeneration. Sehr locker.", "Recovery. Very easy.")],
      [t("RPE 3-4", "RPE 3-4"), t("Grundlage. Du kannst in ganzen Sätzen sprechen. Etwa 80 % deines Trainings.", "Easy. You can talk in full sentences. About 80 % of your training.")],
      [t("RPE 6-7", "RPE 6-7"), t("Tempo und Schwelle. Nur noch kurze Sätze.", "Tempo and threshold. Short sentences only.")],
      [t("RPE 8-9", "RPE 8-9"), t("Intervalle. Nur noch einzelne Wörter.", "Intervals. Single words only.")],
    ] as [string, string][],
    rules: [
      t("Tage tauschen ist okay. Zwischen zwei harten Tagen sollte ein lockerer oder freier Tag liegen.", "Swapping days is fine. Keep an easy or rest day between two hard days."),
      t("Eine Woche war zu viel? Wiederhole sie, statt weiterzumachen.", "A week was too much? Repeat it instead of moving on."),
      t("Krank oder Schmerzen über 3 von 10, die beim Laufen stärker werden: Pause. Danach mit der letzten leichten Woche weitermachen.", "Ill, or pain above 3 out of 10 that gets worse while running: stop. Then pick up again with the last easy week."),
      t("Wochenumfang ist reine Laufzeit. Kraft kommt dazu.", "Weekly volume is running time only. Strength comes on top."),
      t(
        "Kraft A und B: Die Übungen stehen am Anfang jeder Phase. Am besten am Tag der harten Einheit, mit etwa 6 h Abstand, damit lockere Tage locker bleiben.",
        "Strength A and B: the exercises are listed at the start of each phase. Ideally on the day of the hard session, about 6 h apart, so easy days stay easy.",
      ),
    ],
    phasesTitle: t("Die Phasen", "The phases"),
    strengthTitle: t("Kraft in dieser Phase", "Strength in this phase"),
    strengthHint: t(
      "2-3 Wiederholungen in Reserve lassen. 2-3 min Pause bei schweren Sätzen.",
      "Leave 2-3 reps in reserve. Rest 2-3 min between heavy sets.",
    ),
    weekPlan: t("Woche für Woche", "Week by week"),
    week: t("Woche", "Week"),
    deload: t("Entlastung", "Recovery week"),
    runTime: t("Laufzeit", "Running time"),
    notesTitle: t("Für dich wichtig", "Important for you"),
    whyTitle: t("Warum der Plan so aufgebaut ist", "Why the plan looks like this"),
    why: [
      t(
        "Fast alles locker. Zuerst mit etwas Tempo (pyramidal), ab dem Aufbau mit wenigen, dafür harten Einheiten (polarisiert). Diese Reihenfolge hat in einer 16-Wochen-Studie mit gut trainierten Läufer:innen am besten abgeschnitten (Filipas et al. 2022).",
        "Almost everything easy. First with some tempo work (pyramidal), then from the build phase with few but hard sessions (polarised). This order did best in a 16-week study with well-trained runners (Filipas et al. 2022).",
      ),
      t(
        "Der lange Lauf wächst nie mehr als 10 % über deinen längsten Lauf der letzten 30 Tage. Größere Sprünge in einer einzelnen Einheit erhöhten das Verletzungsrisiko in einer Studie mit über 5.000 Läufer:innen deutlich (Frandsen et al. 2025).",
        "Your long run never grows more than 10 % beyond your longest run of the past 30 days. Bigger jumps in a single session clearly raised injury risk in a study of over 5,000 runners (Frandsen et al. 2025).",
      ),
      t(
        "Zweimal pro Woche Kraft, schwere Lasten und Sprünge kombiniert. Das verbessert Laufökonomie und Leistung stärker als eine Methode allein (Llanos-Lagos et al. 2024).",
        "Strength twice a week, heavy loads and jumps combined. This improves running economy and performance more than one method alone (Llanos-Lagos et al. 2024).",
      ),
      t(
        "Bergab-Training früh und in kleinen Dosen. Die Muskulatur passt sich an und nimmt beim nächsten Mal weniger Schaden (Repeated Bout Effect). Genau das brauchst du für fünf Tage Abstiege.",
        "Downhill training early and in small doses. Your muscles adapt and take less damage next time (repeated bout effect). That is exactly what five days of descents require.",
      ),
      t(
        "Drei Wochen Belastung, eine Woche Entlastung. Zwei lange Tage am Stück in der spezifischen Phase. Eine Woche Taper vor dem Camp.",
        "Three weeks of load, one recovery week. Two long days in a row in the specific phase. One taper week before the camp.",
      ),
    ],
    sources: t("Quellen", "Sources"),
    health: t(
      "Der Plan ist allgemein und ersetzt keine ärztliche oder trainingswissenschaftliche Betreuung. Bei Vorerkrankungen, Schwangerschaft oder Beschwerden sprich vorher mit deiner Ärztin oder deinem Arzt.",
      "This plan is general and does not replace medical or coaching advice. If you have health conditions, are pregnant or have symptoms, talk to your doctor first.",
    ),
    ctaText: t("Noch kein Ticket für August?", "No ticket for August yet?"),
    cta: t("Zu den Tickets", "Get your ticket"),
    sign: t("Wir sehen uns auf dem Trail.", "See you on the trail."),
    footer: t(
      "Du bekommst diese Mail, weil du auf themountaincamp.de einen Trainingsplan angefordert hast.",
      "You are receiving this email because you requested a training plan on themountaincamp.de.",
    ),
  }
}

const SOURCES = [
  {
    label: "Filipas et al. 2022, Scand J Med Sci Sports",
    url: "https://pubmed.ncbi.nlm.nih.gov/34792817/",
  },
  {
    label: "Oliveira et al. 2024, Sports Medicine",
    url: "https://doi.org/10.1007/s40279-024-02034-z",
  },
  {
    label: "Frandsen et al. 2025, Br J Sports Med",
    url: "https://doi.org/10.1136/bjsports-2024-109380",
  },
  {
    label: "Llanos-Lagos et al. 2024, Sports Medicine",
    url: "https://doi.org/10.1007/s40279-024-02018-z",
  },
  {
    label: "Bontemps et al. 2024, Eur J Sport Sci",
    url: "https://researchonline.ljmu.ac.uk/24976/",
  },
]

function weekHtml(w: PlanWeek, lang: Lang, c: ReturnType<typeof copyFor>) {
  const days = DAYS[lang]
  const head = `${c.week} ${w.number} · ${fmtDate(w.start, lang)} - ${fmtDate(addDays(w.start, 6), lang)}`
  const meta = w.phase === "camp" ? "" : `${fmtMinutes(w.runMinutes, lang)}${w.deload ? ` · ${c.deload}` : ""}`
  const byDay = new Map<number, typeof w.sessions>()
  for (const s of w.sessions) byDay.set(s.day, [...(byDay.get(s.day) ?? []), s])
  const rows = [...byDay.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([day, list]) => {
      const main = list.filter((s) => s.kind !== "strength")
      const extra = list.filter((s) => s.kind === "strength").map((s) => esc(s.title))
      const body = main.map((s) => `<b>${esc(s.title)}</b> ${esc(s.detail)}`).join("<br>")
      const str = extra.length ? `${body ? "<br>" : ""}<span class="g">+ ${extra.join(", ")}</span>` : ""
      return `<tr><td class="d">${days[day]}</td><td class="s">${body}${str}</td></tr>`
    })
    .join("")
  return `<table role="presentation" width="100%" class="w"><tr><td colspan="2" class="${w.deload ? "hl" : "h"}"><b>${head}</b>${meta ? `<span class="m">${meta}</span>` : ""}</td></tr>${rows}</table>`
}

export function renderPlanEmail(plan: TrainingPlan) {
  const lang = plan.input.lang
  const c = copyFor(lang)
  const name = esc(plan.input.firstName.trim() || (lang === "en" ? "there" : "du"))

  const overview = [
    [c.start, fmtDate(plan.startDate, lang, true)],
    [c.weeks, String(plan.weeks.length)],
    [c.days, String(plan.runDays)],
    [c.peak, fmtMinutes(plan.peakMinutes, lang)],
    [c.longest, fmtMinutes(plan.longestLongRun, lang)],
  ]
    .map(([k, v]) => `<tr><td style="padding:3px 0;color:${GREY}">${k}</td><td style="padding:3px 0;text-align:right"><b>${v}</b></td></tr>`)
    .join("")

  const rpe = c.rpe
    .map(([k, v]) => `<tr><td style="padding:3px 10px 3px 0;white-space:nowrap;vertical-align:top"><b>${k}</b></td><td style="padding:3px 0">${v}</td></tr>`)
    .join("")

  const h2 = (s: string) => `<h2 style="font-size:18px;margin:32px 0 10px;text-transform:uppercase;letter-spacing:.5px">${s}</h2>`

  const phaseBlocks = plan.phases
    .map((p) => {
      const weeks = plan.weeks.filter((w) => w.phase === p.phase).map((w) => weekHtml(w, lang, c)).join("")
      const strength = p.strength
        ? `<table role="presentation" width="100%" style="border-collapse:collapse;margin:8px 0 16px;font-size:14px;line-height:1.45;border:1px solid #E2DCD3"><tr><td style="padding:10px 12px">
<b>${c.strengthTitle}</b><br><span style="color:${GREY}">${c.strengthHint}</span>
<table role="presentation" width="100%" style="margin-top:6px"><tr>
<td style="vertical-align:top;width:50%;padding-right:8px"><b>A</b><br>${p.strength.A.map(esc).join("<br>")}</td>
<td style="vertical-align:top;width:50%"><b>B</b><br>${p.strength.B.map(esc).join("<br>")}</td>
</tr></table></td></tr></table>`
        : ""
      const range = `${fmtDate(p.from, lang)} - ${fmtDate(p.to, lang, true)}`
      return `<h3 style="font-size:16px;margin:28px 0 4px;color:${ORANGE};text-transform:uppercase">${esc(p.name)} <span style="color:${GREY};font-weight:normal;text-transform:none">· ${range}</span></h3>
<p style="margin:0 0 8px">${esc(p.goal)}</p>${strength}${weeks}`
    })
    .join("")

  const notes = plan.notes.length
    ? `${h2(c.notesTitle)}<ul style="padding-left:18px;margin:0">${plan.notes.map((n) => `<li style="margin:0 0 6px">${esc(n)}</li>`).join("")}</ul>`
    : ""

  const html = `<!DOCTYPE html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${c.subject}</title>
<style>.w{border-collapse:collapse;margin:0 0 14px;font-size:14px;line-height:1.45}.h,.hl{padding:8px 10px;background:${DUST}}.hl{background:#EAEAEA}.m{float:right;color:${GREY}}.d{padding:4px 8px 4px 0;vertical-align:top;color:${GREY};white-space:nowrap}.s{padding:4px 0}.g{color:${GREY}}</style></head>
<body style="margin:0;padding:0;background:#FFFFFF;color:${BLACK};font-family:Helvetica,Arial,sans-serif">
<table role="presentation" width="100%" style="border-collapse:collapse"><tr><td align="center" style="padding:0">
<table role="presentation" width="100%" style="max-width:640px;border-collapse:collapse">
<tr><td style="background:${BLACK};padding:22px 24px"><img src="${SITE}/images/mountaincamp-logo-white.png" alt="Mountaincamp" width="160" style="display:block;width:160px;height:auto"></td></tr>
<tr><td style="padding:24px;font-size:15px;line-height:1.55">
<p style="margin:0 0 12px">${c.hi(name)}</p>
<p style="margin:0 0 20px">${c.intro}</p>
<table role="presentation" width="100%" style="border-collapse:collapse;background:${DUST};font-size:14px"><tr><td style="padding:14px 16px">
<b style="text-transform:uppercase">${c.overview}</b>
<table role="presentation" width="100%" style="margin-top:6px">${overview}</table></td></tr></table>
${h2(c.howTo)}
<p style="margin:0 0 8px">${c.rpeIntro}</p>
<table role="presentation" style="font-size:14px;line-height:1.45;margin:0 0 10px">${rpe}</table>
<ul style="padding-left:18px;margin:0;font-size:14px">${c.rules.map((r) => `<li style="margin:0 0 4px">${r}</li>`).join("")}</ul>
${notes}
${h2(c.weekPlan)}
${phaseBlocks}
${h2(c.whyTitle)}
<ul style="padding-left:18px;margin:0;font-size:14px">${c.why.map((r) => `<li style="margin:0 0 6px">${r}</li>`).join("")}</ul>
<p style="font-size:12px;color:${GREY};margin:10px 0 0">${c.sources}: ${SOURCES.map((s) => `<a href="${s.url}" style="color:${GREY}">${s.label}</a>`).join(" · ")}</p>
<p style="font-size:13px;color:${GREY};margin:20px 0 0">${c.health}</p>
<table role="presentation" width="100%" style="border-collapse:collapse;margin:28px 0 0;background:${BLACK}"><tr><td style="padding:20px 24px;color:#FFFFFF">
<p style="margin:0 0 12px">${c.ctaText}</p>
<a href="${SITE}/tickets" style="display:inline-block;background:${ORANGE};color:#FFFFFF;text-decoration:none;padding:10px 18px;font-weight:bold;text-transform:uppercase">${c.cta}</a>
</td></tr></table>
<p style="margin:24px 0 0">${c.sign}<br><b>Mountaincamp</b></p>
</td></tr>
<tr><td style="padding:16px 24px 32px;font-size:12px;color:${GREY};border-top:1px solid #EEE">${c.footer}<br>Mountaincamp · <a href="mailto:hello@themountaincamp.de" style="color:${GREY}">hello@themountaincamp.de</a> · <a href="${SITE}" style="color:${GREY}">themountaincamp.de</a></td></tr>
</table></td></tr></table></body></html>`

  return { subject: c.subject, html, text: renderPlanText(plan) }
}

export function renderPlanText(plan: TrainingPlan) {
  const lang = plan.input.lang
  const c = copyFor(lang)
  const days = DAYS[lang]
  const out: string[] = []
  out.push(c.hi(plan.input.firstName.trim() || (lang === "en" ? "there" : "du")), "", c.intro, "")
  out.push(`${c.start}: ${fmtDate(plan.startDate, lang, true)} | ${c.weeks}: ${plan.weeks.length} | ${c.days}: ${plan.runDays}`, "")
  out.push(c.howTo.toUpperCase(), c.rpeIntro, ...c.rpe.map(([k, v]) => `${k}: ${v}`), ...c.rules.map((r) => `- ${r}`), "")
  if (plan.notes.length) out.push(c.notesTitle.toUpperCase(), ...plan.notes.map((n) => `- ${n}`), "")
  for (const p of plan.phases) {
    out.push(`== ${p.name.toUpperCase()} (${fmtDate(p.from, lang)} - ${fmtDate(p.to, lang, true)}) ==`, p.goal)
    if (p.strength) out.push(`${c.strengthTitle}: A: ${p.strength.A.join("; ")} | B: ${p.strength.B.join("; ")}`)
    out.push("")
    for (const w of plan.weeks.filter((x) => x.phase === p.phase)) {
      out.push(`${c.week} ${w.number}, ${fmtDate(w.start, lang)}${w.phase === "camp" ? "" : `, ${c.runTime} ${fmtMinutes(w.runMinutes, lang)}`}${w.deload ? `, ${c.deload}` : ""}`)
      for (const s of w.sessions) out.push(`  ${days[s.day]}: ${s.title}. ${s.detail}`)
      out.push("")
    }
  }
  out.push(c.whyTitle.toUpperCase(), ...c.why.map((r) => `- ${r}`), "", c.health, "", `${c.ctaText} https://themountaincamp.de/tickets`, "", c.sign, "Mountaincamp")
  return out.join("\n")
}

export { CAMP_START }
