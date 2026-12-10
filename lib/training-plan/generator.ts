/**
 * Regelbasierter Trainingsplan zur Vorbereitung auf das Mountaincamp.
 *
 * Grundlagen (Kurzfassung, Quellen im Mail-Text):
 * - Intensitätsverteilung: der Großteil locker; zuerst pyramidal (etwas Tempo),
 *   dann polarisiert (wenig, dafür hart). Filipas et al. 2022, Oliveira et al. 2024.
 * - Langer Lauf: nie mehr als 10 % über dem längsten Lauf der letzten 30 Tage.
 *   Frandsen et al. 2025 (BJSM, 5.200 Läufer:innen).
 * - Kraft: 2x pro Woche, schwere Lasten plus Sprünge kombiniert.
 *   Llanos-Lagos et al. 2024 (Sports Medicine, Metaanalysen).
 * - Bergab-Training: wiederholte Bergab-Einheiten senken den Muskelkater
 *   nach späteren Bergab-Läufen (Bontemps et al. 2025).
 * - 3 Belastungswochen, 1 Entlastungswoche; Back-to-back-Läufe für
 *   aufeinanderfolgende Camp-Tage; 1 Woche Taper.
 *
 * Keine externen Abhängigkeiten, damit der Generator auch in Skripten läuft.
 */

export const CAMP_START = "2027-08-18"
export const CAMP_END = "2027-08-22"
/** Montag der Camp-Woche, ab hier gibt es nur noch die Camp-Woche */
export const CAMP_WEEK_MONDAY = "2027-08-16"

export type Lang = "de" | "en"

export const WEEKLY_KM = ["0-10", "10-25", "25-40", "40-60", "60+"] as const
export const RUN_DAYS = [3, 4, 5, 6] as const
export const EXPERIENCE = ["lt1", "1to3", "gt3"] as const
export const STRENGTH = ["none", "some", "regular"] as const
export const TERRAIN = ["mountains", "hills", "flat"] as const
export const GOALS = ["short", "medium", "long"] as const

export type Goal = (typeof GOALS)[number]

/**
 * Camp-Runden. longMin: längster Trainingslauf, peakMin: Wochenumfang in der
 * spezifischen Phase, longHm: Höhenmeter im längsten Trainingslauf.
 */
export const GOAL_INFO: Record<Goal, { km: string; hm: string; longMin: number; peakMin: number; longHm: number; de: string; en: string }> = {
  short: { km: "8-12", hm: "600-1000", longMin: 120, peakMin: 270, longHm: 900, de: "Kurze Runde", en: "Short route" },
  medium: { km: "10-16", hm: "800-1300", longMin: 150, peakMin: 330, longHm: 1200, de: "Mittlere Runde", en: "Medium route" },
  long: { km: "14-22", hm: "1000-1900", longMin: 195, peakMin: 430, longHm: 1600, de: "Lange Runde", en: "Long route" },
}

export function goalName(goal: Goal, lang: Lang) {
  return lang === "en" ? GOAL_INFO[goal].en : GOAL_INFO[goal].de
}

export function goalRoute(goal: Goal, lang: Lang) {
  const g = GOAL_INFO[goal]
  return `${g.km} km · ${g.hm} ${lang === "en" ? "m" : "Hm"}`
}

export function goalLabel(goal: Goal, lang: Lang) {
  const g = GOAL_INFO[goal]
  return `${lang === "en" ? g.en : g.de} (${g.km} km, ${g.hm} ${lang === "en" ? "m climbing" : "Hm"})`
}

export type WeeklyKm = (typeof WEEKLY_KM)[number]
export type Experience = (typeof EXPERIENCE)[number]
export type StrengthLevel = (typeof STRENGTH)[number]
export type Terrain = (typeof TERRAIN)[number]

export interface PlanInput {
  firstName: string
  lang: Lang
  weeklyKm: WeeklyKm
  /** Längster Lauf der letzten 30 Tage in km */
  longestRunKm: number
  runDays: number
  experience: Experience
  strength: StrengthLevel
  terrain: Terrain
  /** Welche Camp-Runde gut geschafft werden soll */
  goal: Goal
  /** ISO-Datum (YYYY-MM-DD), Standard: nächster Montag */
  today?: string
}

export type Phase = "base" | "build" | "specific" | "taper" | "camp"
export type SessionKind = "easy" | "recovery" | "long" | "b2b" | "quality" | "quality2" | "strength" | "rest" | "camp"

export interface Session {
  /** 0 = Montag ... 6 = Sonntag */
  day: number
  kind: SessionKind
  title: string
  detail: string
  /** Laufminuten (0 bei Kraft) */
  minutes: number
}

export interface PlanWeek {
  number: number
  start: string
  phase: Phase
  deload: boolean
  runMinutes: number
  sessions: Session[]
}

export interface StrengthProgram {
  A: string[]
  B: string[]
}

export interface PhaseInfo {
  phase: Phase
  name: string
  weeks: number
  from: string
  to: string
  goal: string
  strength: StrengthProgram | null
}

export interface TrainingPlan {
  input: PlanInput
  startDate: string
  runDays: number
  peakMinutes: number
  longestLongRun: number
  weeks: PlanWeek[]
  phases: PhaseInfo[]
  notes: string[]
}

export class PlanError extends Error {}

/* ------------------------------------------------------------------ */
/* Datum                                                               */
/* ------------------------------------------------------------------ */

const DAY_MS = 86_400_000
const toDate = (iso: string) => new Date(iso + "T00:00:00Z")
const toIso = (d: Date) => d.toISOString().slice(0, 10)
export const addDays = (iso: string, n: number) => toIso(new Date(toDate(iso).getTime() + n * DAY_MS))

/** Heute in Wiener Zeit als YYYY-MM-DD */
export function todayVienna(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Vienna" }).format(now)
}

/** Montag, an dem der Plan startet: heute, falls Montag, sonst der nächste */
export function startMonday(today: string) {
  const dow = (toDate(today).getUTCDay() + 6) % 7 // 0 = Montag
  return dow === 0 ? today : addDays(today, 7 - dow)
}

/* ------------------------------------------------------------------ */
/* Hilfen                                                              */
/* ------------------------------------------------------------------ */

const r5 = (n: number) => Math.max(5, Math.round(n / 5) * 5)
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n))

export function fmtMinutes(min: number, lang: Lang) {
  if (min < 90) return `${min} min`
  const h = Math.floor(min / 60)
  const m = min % 60
  return `${h}:${String(m).padStart(2, "0")} h`
}

function levelOf(km: WeeklyKm) {
  return WEEKLY_KM.indexOf(km)
}

/* Kennwerte je Level (0 = 0-10 km ... 4 = 60+ km pro Woche) */
const PACE = [7.5, 7, 6.5, 6, 5.5] // min/km im lockeren Tempo, nur für die Umrechnung
const MID_KM = [6, 17, 32, 50, 70]
const PEAK_MIN = [210, 270, 330, 420, 510] // Wochenumfang in der spezifischen Phase
const LONG_CAP = [120, 150, 180, 210, 240] // längster Lauf
const MAX_DAYS = [4, 5, 6, 6, 6]
const PHASE_CAP: Record<string, number> = { base: 0.8, build: 0.9, specific: 1 }
const LONG_PHASE_CAP: Record<string, number> = { base: 0.75, build: 0.85, specific: 1 }

/* ------------------------------------------------------------------ */
/* Phasen                                                              */
/* ------------------------------------------------------------------ */

function phaseLayout(n: number): Phase[] {
  if (n <= 1) return ["taper"]
  const base = Math.max(0, n - 17)
  const rest = n - 1 - base
  const specific = Math.ceil(rest / 2)
  const build = rest - specific
  return [
    ...Array<Phase>(base).fill("base"),
    ...Array<Phase>(build).fill("build"),
    ...Array<Phase>(specific).fill("specific"),
    "taper",
  ]
}

/* ------------------------------------------------------------------ */
/* Texte                                                               */
/* ------------------------------------------------------------------ */

type T = (de: string, en: string) => string

function texts(lang: Lang) {
  const t: T = (de, en) => (lang === "en" ? en : de)
  return { t }
}

/* ------------------------------------------------------------------ */
/* Einheiten                                                           */
/* ------------------------------------------------------------------ */

interface Ctx {
  t: T
  L: number
  terrain: Terrain
  lang: Lang
  goal: Goal
}

interface Workout {
  title: string
  detail: string
  minutes: number
}

function warm(c: Ctx) {
  const wu = c.L === 0 ? 10 : 15
  const cd = 10
  return { wu, cd, text: c.t(`${wu} min ein-, ${cd} min auslaufen.`, `${wu} min warm-up, ${cd} min cool-down.`) }
}

function uphillWhere(c: Ctx) {
  if (c.terrain === "flat")
    return c.t(
      " Ohne Berg: Laufband mit 6-8 % Steigung, Treppen oder Brückenrampen.",
      " No hills nearby: treadmill at 6-8 % incline, stairs or bridge ramps.",
    )
  return ""
}

function stridesDeload(c: Ctx, trail: boolean): Workout {
  const min = c.L === 0 ? 30 : 40
  return {
    title: c.t("Locker mit Steigerungen", "Easy run with strides"),
    detail: c.t(
      `${min} min locker (RPE 3)${trail ? " auf Trail" : ""}, am Ende 6 × 20 s Steigerungen: langsam schneller werden bis fast zum Sprint, dazwischen gehen, bis du erholt bist.`,
      `${min} min easy (RPE 3)${trail ? " on trail" : ""}, then 6 × 20 s strides: speed up gradually to almost a sprint, walk between until recovered.`,
    ),
    minutes: min + 4,
  }
}

function baseWorkout(c: Ctx, idx: number): Workout {
  const type = idx % 3
  const p = Math.floor(idx / 3)
  const w = warm(c)
  if (type === 0) {
    const reps = Math.min(6 + p * 2, c.L === 0 ? 10 : 12)
    const on = c.L === 0 ? c.t("30 s", "30 s") : "1 min"
    const off = c.L === 0 ? c.t("90 s locker traben oder gehen", "90 s easy jog or walk") : c.t("1 min locker traben", "1 min easy jog")
    return {
      title: c.t("Fahrtspiel (Tempowechsel)", "Fartlek (speed play)"),
      detail: c.t(
        `${reps} × ${on} zügig (RPE 7), danach ${off}. ${w.text}`,
        `${reps} × ${on} brisk (RPE 7), then ${off}. ${w.text}`,
      ),
      minutes: reps * 2 + w.wu + w.cd,
    }
  }
  if (type === 1) {
    const run = Math.min(30 + p * 5, 45)
    const reps = Math.min(6 + p, 10)
    const hill = c.terrain !== "flat"
    return {
      title: hill ? c.t("Bergsprints", "Hill sprints") : c.t("Steigerungen", "Strides"),
      detail: hill
        ? c.t(
            `${run} min locker, danach ${reps} × 10 s Sprint einen steilen Hang hinauf, 2 min gehen zur Erholung. Kurz und schnell, keine Ermüdung.`,
            `${run} min easy, then ${reps} × 10 s sprint up a steep hill, walk 2 min to recover. Short and fast, no fatigue.`,
          )
        : c.t(
            `${run} min locker, danach ${reps} × 20 s Steigerung: langsam schneller werden bis fast zum Sprint, 2 min gehen zur Erholung.`,
            `${run} min easy, then ${reps} × 20 s strides: speed up gradually to almost a sprint, walk 2 min to recover.`,
          ),
      minutes: run + reps * 2,
    }
  }
  const len = c.L === 0 ? Math.min(5 + p, 8) : Math.min(6 + p * 2, 12)
  return {
    title: c.t("Tempo", "Tempo"),
    detail: c.t(
      `3 × ${len} min zügig (RPE 6-7, nur noch kurze Sätze möglich), dazwischen 2 min locker traben. ${w.text}`,
      `3 × ${len} min comfortably hard (RPE 6-7, short sentences only), 2 min easy jog between. ${w.text}`,
    ),
    minutes: 3 * len + 4 + w.wu + w.cd,
  }
}

function buildWorkout(c: Ctx, idx: number): Workout {
  const type = idx % 3
  const p = Math.floor(idx / 3)
  const w = warm(c)
  if (type === 0) {
    const reps = c.L === 0 ? Math.min(4 + p, 6) : Math.min(5 + p, 8)
    const dur = c.L === 0 ? 2 : 3
    return {
      title: c.t("Bergintervalle", "Hill intervals"),
      detail: c.t(
        `${reps} × ${dur} min bergauf hart (RPE 8), locker zurück traben. ${w.text}${uphillWhere(c)}`,
        `${reps} × ${dur} min uphill hard (RPE 8), easy jog back down. ${w.text}${uphillWhere(c)}`,
      ),
      minutes: reps * dur * 2 + w.wu + w.cd,
    }
  }
  if (type === 1) {
    const dur = c.L === 0 ? 2 : c.L === 1 ? 3 : 4
    const reps = c.L >= 2 && p >= 1 ? 5 : 4
    const pause = c.L === 0 ? 2 : 3
    return {
      title: c.t("Intervalle", "Intervals"),
      detail: c.t(
        `${reps} × ${dur} min hart (RPE 8-9, nur einzelne Wörter möglich), dazwischen ${pause} min locker traben. ${w.text}`,
        `${reps} × ${dur} min hard (RPE 8-9, single words only), ${pause} min easy jog. ${w.text}`,
      ),
      minutes: reps * (dur + pause) + w.wu + w.cd,
    }
  }
  const len = c.L === 0 ? 6 : 8
  const reps = c.L >= 2 && p >= 1 ? 4 : 3
  return {
    title: c.t("Schwelle", "Threshold"),
    detail: c.t(
      `${reps} × ${len} min an der Schwelle (RPE 7: so schnell, wie du etwa eine Stunde durchhalten könntest), dazwischen 2 min locker traben. Kontrolliert, nicht am Limit. ${w.text}`,
      `${reps} × ${len} min at threshold (RPE 7: the pace you could hold for about an hour), 2 min easy jog between. Controlled, not all-out. ${w.text}`,
    ),
    minutes: reps * (len + 2) + w.wu + w.cd,
  }
}

function specificWorkout(c: Ctx, idx: number): Workout {
  const type = idx % 3
  const p = Math.floor(idx / 3)
  const w = warm(c)
  if (type === 0) {
    const reps = c.L === 0 ? Math.min(3 + p, 4) : Math.min(3 + p, 6)
    const dur = c.L === 0 ? 4 : 6
    return {
      title: c.t("Lange Anstiege", "Long climbs"),
      detail: c.t(
        `${reps} × ${dur} min bergauf (RPE 7-8). Wo es steil wird, zügig gehen statt laufen. Bergab locker. ${w.text}${uphillWhere(c)}`,
        `${reps} × ${dur} min uphill (RPE 7-8). Where it gets steep, power hike instead of running. Easy on the way down. ${w.text}${uphillWhere(c)}`,
      ),
      minutes: reps * dur * 2 + w.wu + w.cd,
    }
  }
  if (type === 1) {
    const reps = Math.min(4 + 2 * p, 8)
    const dur = c.L >= 2 ? 3 : 2
    const where =
      c.terrain === "flat"
        ? c.t(" Ohne Berg: Treppen oder steile Rampen bergab.", " No hills: run down stairs or steep ramps.")
        : ""
    return {
      title: c.t("Bergab-Training", "Downhill training"),
      detail: c.t(
        `${reps} × ${dur} min kontrolliert bergab (RPE 5-6), kurze schnelle Schritte, Blick 3-4 m voraus. Bergauf zügig gehen. ${w.text}${where} Muskelkater nach den ersten Malen ist normal, er wird mit der Zeit kleiner.`,
        `${reps} × ${dur} min controlled downhill (RPE 5-6), short quick steps, eyes 3-4 m ahead. Power hike back up. ${w.text}${where} Soreness after the first sessions is normal and fades over time.`,
      ),
      minutes: Math.round(reps * dur * 2.5) + w.wu + w.cd,
    }
  }
  const len = c.L === 0 ? 10 : 12
  const reps = c.L >= 2 && p >= 1 ? 3 : 2
  return {
    title: c.t("Tempo bergauf", "Uphill tempo"),
    detail: c.t(
      `${reps} × ${len} min gleichmäßig bergauf (RPE 7), bergab locker zurück. ${w.text}${uphillWhere(c)}`,
      `${reps} × ${len} min steady uphill (RPE 7), easy back down. ${w.text}${uphillWhere(c)}`,
    ),
    minutes: reps * len * 2 + w.wu + w.cd,
  }
}

function secondQuality(c: Ctx, phase: Phase): Workout {
  if (phase === "build")
    return {
      title: c.t("Hügeliger Lauf", "Hilly run"),
      detail: c.t(
        "50 min im welligen Gelände, die Anstiege zügig (RPE 6), sonst locker.",
        "50 min on rolling terrain, push the climbs (RPE 6), easy otherwise.",
      ),
      minutes: 50,
    }
  return {
    title: c.t("Trail mit Power Hiking", "Trail with power hiking"),
    detail: c.t(
      "60 min auf Trail. Steile Anstiege zügig gehen (Power Hiking: kräftige Schritte, Hände auf die Oberschenkel, RPE 5-6), flach und bergab locker laufen.",
      "60 min on trail. Power hike the steep climbs (hands on thighs, RPE 5-6), run easy on the flats and downhills.",
    ),
    minutes: 60,
  }
}

function easyRun(c: Ctx, min: number, phase: Phase): Workout {
  const trail = phase === "specific" && c.terrain !== "flat"
  return {
    title: c.t("Lockerer Lauf", "Easy run"),
    detail: c.t(
      `${min} min locker (RPE 3-4)${trail ? ", gern auf Trail" : ""}.`,
      `${min} min easy (RPE 3-4)${trail ? ", ideally on trail" : ""}.`,
    ),
    minutes: min,
  }
}

function recoveryRun(c: Ctx, min: number): Workout {
  return {
    title: c.t("Regeneration", "Recovery run"),
    detail: c.t(`${min} min sehr locker (RPE 2-3). Langsamer als du denkst.`, `${min} min very easy (RPE 2-3). Slower than you think.`),
    minutes: min,
  }
}

function hmPerHour(terrain: Terrain) {
  return terrain === "mountains" ? 400 : terrain === "hills" ? 250 : 0
}

/** Höhenmeter für einen Lauf: wächst mit der Dauer bis zum Ziel der gewählten Runde */
function targetHm(c: Ctx, min: number) {
  if (c.terrain === "flat") return 0
  const g = GOAL_INFO[c.goal]
  const byGoal = g.longHm * Math.min(1, min / g.longMin)
  const byTerrain = (min / 60) * (c.terrain === "hills" ? 300 : 600)
  return Math.round(Math.min(byGoal, byTerrain) / 50) * 50
}

function longRun(c: Ctx, min: number, phase: Phase): Workout {
  const hm = targetHm(c, min)
  const fuel =
    min >= 90
      ? c.t(
          " Verpflegung üben: 30-60 g Kohlenhydrate pro Stunde, z. B. Gels, Riegel oder Iso-Getränk.",
          " Practise fuelling: 30-60 g of carbs per hour, e.g. gels, bars or sports drink.",
        )
      : ""
  let where = ""
  if (phase === "base") where = c.t(" Flach oder hügelig.", " Flat or rolling.")
  if (phase === "build") where = c.t(" Im hügeligen Gelände, steile Stücke gehen.", " On rolling terrain, walk the steep sections.")
  if (phase === "specific" || phase === "taper") {
    where =
      hm > 0
        ? c.t(
            ` Auf Trail, etwa ${hm} Hm. Bergauf zügig gehen, bergab kontrolliert laufen.`,
            ` On trail, about ${hm} m of climbing. Power hike up, run down under control.`,
          )
        : c.t(
            " Möglichst auf Trail. Ohne Berge: 2-3 Blöcke Treppen oder Laufband mit Steigung einbauen.",
            " On trail if you can. No hills: add 2-3 blocks of stairs or incline treadmill.",
          )
  }
  return {
    title: c.t("Langer Lauf", "Long run"),
    detail: c.t(
      `${fmtMinutes(min, c.lang)} locker (RPE 3-4).${where}${fuel}`,
      `${fmtMinutes(min, c.lang)} easy (RPE 3-4).${where}${fuel}`,
    ),
    minutes: min,
  }
}

function backToBack(c: Ctx, min: number): Workout {
  const hm = targetHm(c, min)
  const hmDe = hm > 0 ? `, etwa ${hm} Hm` : ""
  const hmEn = hm > 0 ? `, about ${hm} m of climbing` : ""
  return {
    title: c.t("Zweiter langer Tag", "Back-to-back day"),
    detail: c.t(
      `${fmtMinutes(min, c.lang)} locker auf Trail (RPE 3-4)${hmDe}, mit müden Beinen vom Vortag. So fühlen sich die Camp-Tage an.`,
      `${fmtMinutes(min, c.lang)} easy on trail (RPE 3-4)${hmEn}, on tired legs from yesterday. This is what the camp days feel like.`,
    ),
    minutes: min,
  }
}

/* ------------------------------------------------------------------ */
/* Kraft                                                               */
/* ------------------------------------------------------------------ */

function strengthPrograms(c: Ctx, phase: Phase, level: StrengthLevel): StrengthProgram | null {
  const t = c.t
  const novice = level === "none"
  if (phase === "base")
    return {
      A: [
        novice ? t("Kniebeuge mit Körpergewicht 3 × 12", "Bodyweight squat 3 × 12") : t("Goblet Squat (Kniebeuge, Kurzhantel vor der Brust) 3 × 10", "Goblet squat 3 × 10"),
        novice ? t("Beckenheben (Hip Bridge) 3 × 12", "Glute bridge 3 × 12") : t("Rumänisches Kreuzheben (Kurzhantel) 3 × 10", "Romanian deadlift (dumbbells) 3 × 10"),
        t("Split Squat (Ausfallschritt auf der Stelle) 3 × 8 pro Seite", "Split squat 3 × 8 per side"),
        t("Wadenheben, Knie gestreckt, 3 × 15", "Calf raise, straight knee, 3 × 15"),
        t("Seitstütz 3 × 30 s pro Seite", "Side plank 3 × 30 s per side"),
      ],
      B: [
        t("Step-up auf Bank 3 × 8 pro Seite", "Step-up onto bench 3 × 8 per side"),
        t("Einbeiniges Kreuzheben 3 × 8 pro Seite", "Single-leg deadlift 3 × 8 per side"),
        t("Step-down (langsam von einer Stufe absteigen, 3 s) 3 × 8 pro Seite", "Step-down (lower slowly off a step, 3 s) 3 × 8 per side"),
        t("Wadenheben, Knie gebeugt, 3 × 15", "Calf raise, bent knee, 3 × 15"),
        t("Dead Bug (Rückenlage, Arm und Bein gegengleich strecken) 3 × 10", "Dead bug 3 × 10"),
      ],
    }
  if (phase === "build")
    return {
      A: [
        novice
          ? t("Goblet Squat 3 × 8, schwerer werdend", "Goblet squat 3 × 8, getting heavier")
          : t("Kniebeuge mit Langhantel 4 × 5 (schwer, 2 Wiederholungen in Reserve)", "Barbell back squat 4 × 5 (heavy, 2 reps in reserve)"),
        t("Bulgarian Split Squat (hinterer Fuß auf der Bank) 3 × 6 pro Seite, mit Gewicht", "Bulgarian split squat 3 × 6 per side, weighted"),
        t("Einbeiniges Wadenheben mit Gewicht 3 × 8", "Single-leg calf raise, weighted, 3 × 8"),
        t("Pogo Jumps (kleine, schnelle Sprünge aus dem Sprunggelenk) 3 × 20", "Pogo jumps (small, quick ankle hops) 3 × 20"),
      ],
      B: [
        novice
          ? t("Rumänisches Kreuzheben 3 × 8, schwerer werdend", "Romanian deadlift 3 × 8, getting heavier")
          : t("Kreuzheben mit Trap Bar 4 × 5 (schwer, 2 Wiederholungen in Reserve)", "Trap bar deadlift 4 × 5 (heavy, 2 reps in reserve)"),
        t("Step-up mit Gewicht 3 × 6 pro Seite", "Weighted step-up 3 × 6 per side"),
        t("Box Jumps (Sprung auf eine Kiste) 3 × 5, leise landen", "Box jumps 3 × 5, land softly"),
        t("Copenhagen Plank (Seitstütz, oberes Bein auf der Bank) 3 × 20 s pro Seite", "Copenhagen plank 3 × 20 s per side"),
      ],
    }
  if (phase === "specific")
    return {
      A: [
        novice ? t("Goblet Squat 3 × 6, schwer", "Goblet squat 3 × 6, heavy") : t("Kniebeuge 3 × 4 (schwer)", "Back squat 3 × 4 (heavy)"),
        t("Step-down (langsam von einer Stufe absteigen, 4 s) 3 × 8 pro Seite", "Step-down (lower slowly off a step, 4 s) 3 × 8 per side"),
        t("Einbeiniges Wadenheben mit Gewicht 3 × 8", "Single-leg calf raise, weighted, 3 × 8"),
        t("Sprungläufe bergauf (lange, federnde Schritte) 4 × 20 m", "Uphill bounding (long, springy strides) 4 × 20 m"),
      ],
      B: [
        t("Einbeiniges Kreuzheben mit Gewicht 3 × 6 pro Seite", "Weighted single-leg deadlift 3 × 6 per side"),
        t("Bulgarian Split Squat (hinterer Fuß auf der Bank) 2 × 6 pro Seite", "Bulgarian split squat 2 × 6 per side"),
        t("Nordic Hamstring Curl (aus dem Knien langsam nach vorne absenken, mit Hilfe) 3 × 4", "Assisted Nordic hamstring curl 3 × 4"),
        t("Seitstütz 3 × 40 s pro Seite", "Side plank 3 × 40 s per side"),
      ],
    }
  return null
}

/* ------------------------------------------------------------------ */
/* Plan                                                                */
/* ------------------------------------------------------------------ */

export function generatePlan(input: PlanInput): TrainingPlan {
  const { t } = texts(input.lang)
  const L = levelOf(input.weeklyKm)
  if (L < 0) throw new PlanError("invalid_level")
  const goal: Goal = GOALS.includes(input.goal) ? input.goal : "medium"
  const G = GOAL_INFO[goal]
  const c: Ctx = { t, L, terrain: input.terrain, lang: input.lang, goal }

  const start = startMonday(input.today ?? todayVienna())
  const n = Math.floor((toDate(CAMP_WEEK_MONDAY).getTime() - toDate(start).getTime()) / (7 * DAY_MS))
  if (n < 1) throw new PlanError("too_late")

  const runDays = clamp(Math.round(input.runDays), 3, MAX_DAYS[L])
  const pace = PACE[L]
  // Spitzenumfang: so viel, wie die Camp-Runde braucht, aber nie weniger, als jemand schon läuft
  const currentVol = MID_KM[L] * PACE[L]
  const peak = Math.max(G.peakMin, Math.min(PEAK_MIN[L], currentVol * 1.15))
  const growth = input.experience === "lt1" ? 0.06 : 0.08
  const minEasy = L === 0 ? 20 : 25
  const maxEasy = L >= 3 ? 80 : 70
  const longShare = L <= 1 ? 0.42 : 0.38

  const layout = phaseLayout(n)
  const weeks: PlanWeek[] = []

  let lastLoadVol = Math.min(Math.max(MID_KM[L] * pace, runDays * minEasy + 20), peak)
  let lastLong = clamp(r5(Math.max(input.longestRunKm, 0) * pace), 30, LONG_CAP[L])
  // Längster Lauf: Ziel der Camp-Runde; wer schon länger läuft, wird nicht gekürzt
  const longGoal = Math.max(G.longMin, Math.min(LONG_CAP[L], lastLong))
  let peakMinutes = 0
  let longestLongRun = 0
  const loadIdx: Record<string, number> = {}
  let cycle = 0

  const baseLen = layout.filter((x) => x === "base").length

  for (let i = 0; i < n; i++) {
    const phase = layout[i]
    const weekStart = addDays(start, i * 7)
    // Entlastung jede 4. Woche je Phase, aber nicht direkt vor dem Taper
    if (i > 0 && layout[i - 1] !== phase) cycle = 0
    cycle++
    const deload = phase !== "taper" && cycle === 4 && i !== n - 2
    if (cycle >= 4) cycle = 0

    let vol: number
    let long: number
    if (phase === "taper") {
      vol = lastLoadVol * 0.6
      long = Math.max(45, r5(lastLong * 0.6))
    } else if (deload) {
      vol = lastLoadVol * 0.7
      long = Math.max(30, r5(lastLong * 0.75))
    } else {
      // In der Grundlage steigt die Obergrenze gleichmäßig, damit der Umfang nicht früh stagniert
      const cap = phase === "base" && baseLen > 0 ? peak * (0.6 + (0.2 * (i + 1)) / baseLen) : peak * PHASE_CAP[phase]
      vol = i === 0 ? lastLoadVol : Math.min(lastLoadVol * (1 + growth), Math.max(cap, lastLoadVol))
      // Langer Lauf: höchstens 10 % über dem bisher längsten (Frandsen et al. 2025)
      const longCap = longGoal * LONG_PHASE_CAP[phase]
      const grown = i === 0 ? lastLong : Math.floor(lastLong * 1.1)
      // In der spezifischen Phase darf der lange Lauf mehr Anteil haben: das Wochenende ist dort wie im Camp
      const share = phase === "specific" ? 0.45 : longShare
      long = Math.max(30, Math.min(grown, r5(longCap), Math.round(vol * share)))
      // nicht kürzer werden lassen als bisher, wenn es der Umfang erlaubt
      if (long < lastLong && lastLong <= vol * share) long = lastLong
      lastLoadVol = vol
      lastLong = long
    }

    const sessions: Session[] = []
    const add = (day: number, kind: SessionKind, w: Workout) =>
      sessions.push({ day, kind, title: w.title, detail: w.detail, minutes: w.minutes })

    if (phase === "taper") {
      add(1, "quality", {
        title: t("Kurz und knackig", "Short and sharp"),
        detail: t(
          "4 × 2 min zügig (RPE 8), 2 min locker traben. 15 min ein-, 10 min auslaufen. Die Beine sollen sich danach frisch anfühlen.",
          "4 × 2 min brisk (RPE 8), 2 min easy jog. 15 min warm-up, 10 min cool-down. Your legs should feel fresh afterwards.",
        ),
        minutes: 41,
      })
      add(3, "easy", {
        title: t("Locker mit Steigerungen", "Easy run with strides"),
        detail: t("30 min locker, am Ende 4 × 20 s Steigerungen.", "30 min easy, finish with 4 × 20 s strides."),
        minutes: 32,
      })
      add(5, "long", longRun(c, long, "taper"))
      if (runDays >= 4) add(6, "easy", easyRun(c, 30, "specific"))
      if (runDays >= 5) add(0, "easy", easyRun(c, 30, "specific"))
      if (runDays >= 6) add(2, "recovery", recoveryRun(c, 20))
      add(1, "strength", { title: t("Kraft A, 2 leichte Sätze", "Strength A, 2 light sets"), detail: "", minutes: 0 })
    } else {
      const li = deload ? -1 : (loadIdx[phase] = (loadIdx[phase] ?? -1) + 1)
      const q: Workout = deload
        ? stridesDeload(c, phase === "specific")
        : phase === "base"
          ? baseWorkout(c, li)
          : phase === "build"
            ? buildWorkout(c, li)
            : specificWorkout(c, li)

      const withQ2 = !deload && L >= 3 && runDays >= 5 && (phase === "build" || phase === "specific")
      const withB2B = !deload && phase === "specific" && runDays >= 4
      const b2bMin = withB2B ? Math.max(45, r5(long * 0.6)) : 0
      const q2 = withQ2 ? secondQuality(c, phase) : null

      // freie Tage für lockere Läufe
      const easyDays: { day: number; weight: number; recovery?: boolean }[] = [{ day: 3, weight: 1 }]
      if (runDays >= 4 && !withB2B) easyDays.push({ day: 6, weight: 1 })
      if (runDays >= 5) easyDays.push({ day: 0, weight: 1 })
      if (runDays >= 6) easyDays.push({ day: 2, weight: 0.6, recovery: true })
      if (withQ2) easyDays.splice(0, 1) // Donnerstag wird zweite Qualität

      const restVol = vol - long - b2bMin - q.minutes - (q2?.minutes ?? 0)
      const wsum = easyDays.reduce((s, d) => s + d.weight, 0)

      add(1, "quality", q)
      if (q2) add(3, "quality2", q2)
      for (const d of easyDays) {
        const min = clamp(r5(wsum ? (restVol * d.weight) / wsum : minEasy), d.recovery ? 20 : minEasy, d.recovery ? 40 : maxEasy)
        add(d.day, d.recovery ? "recovery" : "easy", d.recovery ? recoveryRun(c, min) : easyRun(c, min, phase))
      }
      add(5, "long", longRun(c, long, phase))
      if (withB2B) add(6, "b2b", backToBack(c, b2bMin))

      // Kraft: an harten Tagen, damit lockere Tage locker bleiben (Erklärung steht einmal in der Mail)
      if (deload) {
        add(1, "strength", { title: t("Kraft A, halbe Sätze", "Strength A, half the sets"), detail: "", minutes: 0 })
      } else {
        add(1, "strength", { title: t("Kraft A", "Strength A"), detail: "", minutes: 0 })
        add(3, "strength", { title: t("Kraft B", "Strength B"), detail: "", minutes: 0 })
      }
    }

    sessions.sort((a, b) => a.day - b.day || (a.kind === "strength" ? 1 : 0) - (b.kind === "strength" ? 1 : 0))
    const runMinutes = sessions.reduce((s, x) => s + x.minutes, 0)
    if (!deload && phase !== "taper") peakMinutes = Math.max(peakMinutes, runMinutes)
    longestLongRun = Math.max(longestLongRun, long)
    weeks.push({ number: i + 1, start: weekStart, phase, deload, runMinutes, sessions })
  }

  // Camp-Woche
  const campSessions: Session[] = [
    {
      day: 0,
      kind: "easy",
      title: t("Locker mit Steigerungen", "Easy run with strides"),
      detail: t("25-30 min locker, 4 × 20 s Steigerungen. Danach nur noch packen.", "25-30 min easy, 4 × 20 s strides. Then just pack."),
      minutes: 30,
    },
    {
      day: 1,
      kind: "rest",
      title: t("Anreise", "Travel"),
      detail: t("Ruhetag oder 15 min Auslockern nach der Anreise.", "Rest day or a 15 min shake-out after travelling."),
      minutes: 0,
    },
    {
      day: 2,
      kind: "camp",
      title: t("Mountaincamp", "Mountaincamp"),
      detail: t(
        "18. bis 22. August in Hochkrimml. Die Captains teilen die Gruppen nach Tempo ein. Wähle am ersten Tag lieber die ruhigere Gruppe.",
        "18 to 22 August in Hochkrimml. The Captains sort the groups by pace. On day one, choose the slower group.",
      ),
      minutes: 0,
    },
  ]
  weeks.push({ number: n + 1, start: CAMP_WEEK_MONDAY, phase: "camp", deload: false, runMinutes: 30, sessions: campSessions })

  /* Phasen-Übersicht */
  const names: Record<Phase, string> = {
    base: t("Grundlage", "Base"),
    build: t("Aufbau", "Build"),
    specific: t("Spezifisch", "Specific"),
    taper: t("Taper", "Taper"),
    camp: t("Camp-Woche", "Camp week"),
  }
  const goals: Record<Phase, string> = {
    base: t(
      "Umfang langsam steigern, fast alles locker. Dazu Fahrtspiel, kurze Bergsprints und etwas Tempo. Im Kraftraum legst du das Fundament.",
      "Build volume slowly, almost everything easy. Add fartlek, short hill sprints and some tempo. In the gym you lay the foundation.",
    ),
    build: t(
      "Weniger mittlere Belastung, dafür einmal pro Woche eine richtig harte Einheit. Bergintervalle und Intervalle verbessern deine maximale Sauerstoffaufnahme. Im Kraftraum wird es schwerer, dazu kommen Sprünge.",
      "Less moderate running, one properly hard session per week instead. Hill intervals and intervals improve your maximum oxygen uptake. Strength work gets heavier and jumps are added.",
    ),
    specific: t(
      "Training wie im Camp: lange Anstiege, Bergab-Training und zwei lange Tage am Stück. Die Kraft hältst du, der Schwerpunkt liegt auf dem Abbremsen bergab.",
      "Train like the camp: long climbs, downhill work and two long days in a row. You maintain your strength, with a focus on braking on descents.",
    ),
    taper: t(
      "Weniger Umfang, aber eine kurze zügige Einheit bleibt. So kommst du erholt an.",
      "Less volume, but one short brisk session stays. That way you arrive rested.",
    ),
    camp: t("Ankommen, laufen, genießen.", "Arrive, run, enjoy."),
  }
  const phases: PhaseInfo[] = []
  for (const w of weeks) {
    const last = phases[phases.length - 1]
    if (last && last.phase === w.phase) {
      last.weeks++
      last.to = addDays(w.start, 6)
    } else {
      phases.push({
        phase: w.phase,
        name: names[w.phase],
        weeks: 1,
        from: w.start,
        to: addDays(w.start, 6),
        goal: goals[w.phase],
        strength: strengthPrograms(c, w.phase, input.strength),
      })
    }
  }
  const campPhase = phases.find((p) => p.phase === "camp")
  if (campPhase) campPhase.to = CAMP_END

  /* Hinweise */
  const notes: string[] = []
  if (runDays < input.runDays)
    notes.push(
      t(
        `Du hast ${input.runDays} Lauftage angegeben. Bei deinem aktuellen Umfang planen wir mit ${runDays}. Mehr Tage bringen erst etwas, wenn der Umfang gewachsen ist. An den übrigen Tagen passen Radfahren, Wandern oder Schwimmen.`,
        `You chose ${input.runDays} running days. At your current volume we plan with ${runDays}. More days only pay off once your volume has grown. On the other days, cycling, hiking or swimming are good options.`,
      ),
    )
  if (goal === "long" && L <= 1 && longestLongRun >= G.longMin * 0.85)
    notes.push(
      t(
        "Die lange Runde ist von deinem Startniveau aus ein großer Schritt. Der Plan steigert dich langsam. Wenn sich eine Woche zu schwer anfühlt, wiederhole sie. Die mittlere Runde ist im Camp jederzeit eine gute Wahl.",
        "The long route is a big step from your starting level. The plan builds you up slowly. If a week feels too hard, repeat it. The medium route is always a good choice at the camp.",
      ),
    )
  if (longestLongRun < G.longMin * 0.85)
    notes.push(
      t(
        `Für die ${G.de.charAt(0).toLowerCase() + G.de.slice(1)} wird es mit deinem Startniveau und der Zeit bis August knapp: Dein längster Lauf erreicht ${fmtMinutes(longestLongRun, "de")} statt etwa ${fmtMinutes(G.longMin, "de")}. Trainiere trotzdem nach Plan und entscheide im Camp mit den Captains, welche Runde passt.`,
        `The ${G.en.toLowerCase()} is a stretch from your starting level and the time left until August: your longest run reaches ${fmtMinutes(longestLongRun, "en")} instead of about ${fmtMinutes(G.longMin, "en")}. Train the plan anyway and decide with the Captains at the camp which route fits.`,
      ),
    )
  if (L === 0)
    notes.push(
      t(
        "Gehpausen gehören zum Training. Wenn die Anstrengung über RPE 4 steigt, geh eine Minute.",
        "Walk breaks are part of the training. When effort rises above RPE 4, walk for a minute.",
      ),
    )
  const startMonth = toDate(start).getUTCMonth()
  if (layout[0] === "base" && (startMonth >= 10 || startMonth <= 2))
    notes.push(
      t(
        "Winter: Langlaufen oder Skitouren können lockere Läufe nach Zeit 1:1 ersetzen. Der lange Lauf und die Intervalle bleiben Laufen.",
        "Winter: cross-country skiing or ski touring can replace easy runs 1:1 by time. Keep the long run and the intervals as running.",
      ),
    )
  if (input.terrain === "flat")
    notes.push(
      t(
        "Ohne Berge in der Nähe: Treppenhäuser, Brückenrampen und Laufband mit Steigung ersetzen die Anstiege. Für das Bergab-Training reichen Treppen.",
        "No mountains nearby: stairwells, bridge ramps and an incline treadmill replace the climbs. Stairs are enough for downhill training.",
      ),
    )
  if (input.strength === "none")
    notes.push(
      t(
        "Neu im Kraftraum: Technik vor Gewicht. Wähle das Gewicht so, dass du noch 2-3 Wiederholungen mehr schaffen würdest. Schwer wird es erst, wenn die Bewegung sitzt.",
        "New to the gym: technique before load. Pick a weight that leaves 2-3 more reps in the tank. Go heavy only once the movement feels solid.",
      ),
    )

  return { input: { ...input, goal }, startDate: start, runDays, peakMinutes, longestLongRun, weeks, phases, notes }
}
