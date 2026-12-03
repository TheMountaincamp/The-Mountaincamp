/**
 * Optional: neue Leads in eine Brevo-Liste eintragen.
 * Aktiv nur, wenn in Vercel BREVO_API_KEY und für das jeweilige Interesse
 * eine Listen-ID gesetzt ist, z. B. BREVO_LIST_WAITLIST=12,
 * BREVO_LIST_PERFORMANCE=13, BREVO_LIST_ADVENTURE=14, BREVO_LIST_TICKET_NOTIFY=15.
 */
export async function addToBrevo(email: string, interest: string, locale?: string) {
  const key = process.env.BREVO_API_KEY
  const listId = Number(process.env[`BREVO_LIST_${interest.toUpperCase().replace(/-/g, "_")}`])
  if (!key || !listId) return
  const res = await fetch("https://api.brevo.com/v3/contacts", {
    method: "POST",
    headers: { "api-key": key, "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({
      email,
      listIds: [listId],
      updateEnabled: true,
      attributes: locale ? { LANGUAGE: locale } : undefined,
    }),
  })
  if (!res.ok && res.status !== 204) throw new Error(`Brevo ${res.status}: ${await res.text()}`)
}

/**
 * Transaktionale Mail über Brevo (z. B. Trainingsplan).
 * Braucht BREVO_API_KEY; Absender über BREVO_SENDER_EMAIL / BREVO_SENDER_NAME,
 * Standard hello@themountaincamp.de. Die Absenderadresse muss in Brevo verifiziert sein.
 */
export async function sendBrevoEmail(input: { to: string; toName?: string; subject: string; html: string; text: string; tags?: string[]; attachments?: { name: string; content: string }[] }) {
  const key = process.env.BREVO_API_KEY
  if (!key) throw new Error("BREVO_API_KEY fehlt")
  const res = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: { "api-key": key, "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({
      sender: {
        email: process.env.BREVO_SENDER_EMAIL || "hello@themountaincamp.de",
        name: process.env.BREVO_SENDER_NAME || "Mountaincamp",
      },
      replyTo: { email: process.env.BREVO_SENDER_EMAIL || "hello@themountaincamp.de" },
      to: [{ email: input.to, ...(input.toName ? { name: input.toName } : {}) }],
      subject: input.subject,
      htmlContent: input.html,
      textContent: input.text,
      tags: input.tags,
      ...(input.attachments?.length ? { attachment: input.attachments } : {}),
    }),
  })
  if (!res.ok) throw new Error(`Brevo ${res.status}: ${await res.text()}`)
}
