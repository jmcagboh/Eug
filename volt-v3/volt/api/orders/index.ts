import type { VercelRequest, VercelResponse } from '@vercel/node'
import { db, HttpError } from '../_lib/db'
import { body, fail, ok, requireMethod } from '../_lib/http'
import { requireAdmin } from '../_lib/auth'

type OrderItemInput = {
  productId?: string
  name?: string
  color?: string
  qty?: number
  unitPrice?: number | null
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    const sql = db()

    // Liste des commandes (admin)
    if (req.method === 'GET') {
      requireAdmin(req)
      const rows = await sql`
        select id, code, items, total, customer_name, customer_phone,
               customer_address, message, status, created_at
          from orders
         order by created_at desc
         limit 300
      `
      return ok(res, rows)
    }

    requireMethod(req, 'POST')

    // Création publique (depuis le panier, avant ouverture de WhatsApp)
    const payload = body<{
      items?: OrderItemInput[]
      total?: number | null
      customerName?: string
      customerPhone?: string
      customerAddress?: string
      message?: string
    }>(req)

    const items = Array.isArray(payload.items) ? payload.items : []
    if (items.length === 0) throw new HttpError(400, 'Aucun article dans la commande.')

    const cleanItems = items
      .map((item) => ({
        productId: item.productId ? String(item.productId) : null,
        name: String(item.name ?? '').slice(0, 160),
        color: item.color ? String(item.color).slice(0, 80) : null,
        qty: Math.max(1, Math.min(99, Math.round(Number(item.qty) || 1))),
        unitPrice:
          item.unitPrice === null || item.unitPrice === undefined || Number.isNaN(Number(item.unitPrice))
            ? null
            : Math.max(0, Math.round(Number(item.unitPrice))),
      }))
      .filter((item) => item.name)

    if (cleanItems.length === 0) throw new HttpError(400, 'Articles invalides.')

    const total =
      payload.total === null || payload.total === undefined || Number.isNaN(Number(payload.total))
        ? null
        : Math.max(0, Math.round(Number(payload.total)))

    const result = await sql.query(
      `insert into orders
         (code, items, total, customer_name, customer_phone, customer_address, message)
       values (
         'V-' || lpad(nextval('order_code_seq')::text, 4, '0'),
         $1::jsonb, $2, $3, $4, $5, $6
       )
       returning id, code, status, created_at`,
      [
        JSON.stringify(cleanItems),
        total,
        payload.customerName ? String(payload.customerName).slice(0, 120) : null,
        payload.customerPhone ? String(payload.customerPhone).slice(0, 40) : null,
        payload.customerAddress ? String(payload.customerAddress).slice(0, 240) : null,
        payload.message ? String(payload.message).slice(0, 2000) : null,
      ]
    )

    return ok(res, result[0], 201)
  } catch (error) {
    return fail(res, error)
  }
}
