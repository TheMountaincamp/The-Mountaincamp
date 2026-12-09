import { NextResponse } from "next/server"
import { z } from "zod"
import { pool } from "@/lib/db"
import { ensureTables } from "@/lib/db/setup"
import { sendBrevoEmail } from "@/lib/brevo"
import { addLead, EMAIL_REGEX } from "@/lib/leads"
import { EXPERIENCE, GOALS, generatePlan, PlanError, RUN_DAYS, STRENGTH, TERRAIN, WEEKLY_KM } from "@/lib/training-plan/generator"
import { renderPlanEmail } from "@/lib/training-plan/email"
import { pdfFileName, renderPlanPdf } from "@/lib/training-plan/pdf"

export const dynamic = "force-dynamic"
export const runtime = "nodejs"
export const maxDuration = 30

const schema = z.object({
  firstName: z.string().trim().min(1).max(60),
  email: z.string().trim().toLowerCase().max(254).regex(EMAIL_REGEX),
  lang: z.enum(["de", "en"]).default("de"),
  weeklyKm: z.enum(WEEKLY_KM),
  longestRunKm: z.coerce.number().min(0).max(120),
  runDays: z.coerce.number().refine((n) => (RUN_DAYS as readonly number[]).includes(n)),
  experience: z.enum(EXPERIENCE),
  strength: z.enum(STRENGTH),
  terrain: z.enum(TERRAIN),
  goal: z.enum(GOALS),
  health: z.literal(true),
  newsletter: z.boolean().optional().default(false),
  // Honeypot: echte Menschen lassen das Feld leer
  website: z.string().max(0).optional(),
})

// Einfache Bremse pro Server-Instanz gegen Massenanfragen
const hits = new Map<string, number[]>()
function limited(ip: string) {
  const now = Date.now()
  const list = (hits.get(ip) ?? []).filter((t) => now - t < 60 * 60_000)
  list.push(now)
  hits.set(ip, list)
  return list.length > 5
}

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null)
    if (body?.website) return NextResponse.json({ ok: true }) // Bot, still ignorieren
    const parsed = schema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ error: "invalid_input", fields: parsed.error.issues.map((i) => i.path.join(".")) }, { status: 400 })
    }
    const d = parsed.data

    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown"
    if (limited(ip)) return NextResponse.json({ error: "rate_limited" }, { status: 429 })

    await ensureTables()
    const { rows } = await pool.query<{ n: string }>(
      "SELECT count(*) AS n FROM training_plan_requests WHERE email = $1 AND sent AND created_at > now() - interval '1 day'",
      [d.email],
    )
    if (Number(rows[0]?.n ?? 0) >= 3) return NextResponse.json({ error: "rate_limited" }, { status: 429 })

    const plan = generatePlan({
      firstName: d.firstName,
      lang: d.lang,
      weeklyKm: d.weeklyKm,
      longestRunKm: d.longestRunKm,
      runDays: d.runDays,
      experience: d.experience,
      strength: d.strength,
      terrain: d.terrain,
      goal: d.goal,
    })
    const mail = renderPlanEmail(plan)
    const pdf = await renderPlanPdf(plan)

    // Antworten ohne Namen speichern, damit sich später auswerten lässt, wer den Plan nutzt
    const answers = {
      weeklyKm: d.weeklyKm,
      longestRunKm: d.longestRunKm,
      runDays: d.runDays,
      experience: d.experience,
      strength: d.strength,
      terrain: d.terrain,
      goal: d.goal,
      newsletter: d.newsletter,
    }
    const { rows: inserted } = await pool.query<{ id: number }>(
      "INSERT INTO training_plan_requests (email, locale, answers) VALUES ($1, $2, $3::jsonb) RETURNING id",
      [d.email, d.lang, JSON.stringify(answers)],
    )

    await sendBrevoEmail({ to: d.email, toName: d.firstName, subject: mail.subject, html: mail.html, text: mail.text, tags: ["trainingsplan"], attachments: [{ name: pdfFileName(plan), content: pdf.toString("base64") }] })
    await pool.query("UPDATE training_plan_requests SET sent = true WHERE id = $1", [inserted[0].id])

    if (d.newsletter) {
      await addLead({ email: d.email, interest: "trainingsplan", locale: d.lang, source: "trainingsplan" }).catch((e) =>
        console.error("[training-plan] lead", e),
      )
    }

    return NextResponse.json({ ok: true })
  } catch (error) {
    if (error instanceof PlanError) return NextResponse.json({ error: error.message }, { status: 400 })
    console.error("[training-plan]", error)
    return NextResponse.json({ error: "server_error" }, { status: 500 })
  }
}
