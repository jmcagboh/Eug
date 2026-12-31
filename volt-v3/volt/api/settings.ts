import type { VercelRequest, VercelResponse } from '@vercel/node'
import { db, HttpError } from './_lib/db'
import { body, fail, ok, requireMethod } from './_lib/http'
import { requireAdmin } from './_lib/auth'

const DEFAULTS = { whatsappNumber: '22898606917', currency: 'FCFA' }

function mapSettings(row: Record<string, unknown> | undefined) {
  return {
    whatsappNumber: (row?.whatsapp_number as string) ?? DEFAULTS.whatsappNumber,
    currency: (row?.currency as string) ?? DEFAULTS.currency,
  }
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    const sql = db()

    if (req.method === 'GET') {
      const rows = await sql`select whatsapp_number, currency from settings where id = 1`
      return ok(res, mapSettings(rows[0]))
    }

    requireMethod(req, 'PUT')
    requireAdmin(req)

    const { whatsappNumber, currency } = body<{
      whatsappNumber?: string
      currency?: string
    }>(req)

    const cleanNumber = String(whatsappNumber ?? '')
      .replace(/[^\d]/g, '')
      .trim()
    const cleanCurrency = String(currency ?? 'FCFA').trim().slice(0, 8) || 'FCFA'

    if (cleanNumber.length < 8) {
      throw new HttpError(400, 'Numéro WhatsApp invalide (chiffres uniquement, avec indicatif pays).')
    }

    await sql.query(
      `insert into settings (id, whatsapp_number, currency, updated_at)
       values (1, $1, $2, now())
       on conflict (id) do update
         set whatsapp_number = excluded.whatsapp_number,
             currency = excluded.currency,
             updated_at = now()`,
      [cleanNumber, cleanCurrency]
    )

    return ok(res, { whatsappNumber: cleanNumber, currency: cleanCurrency })
  } catch (error) {
    return fail(res, error)
  }
}
