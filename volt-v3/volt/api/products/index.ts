import type { VercelRequest, VercelResponse } from '@vercel/node'
import { db, HttpError } from '../_lib/db'
import { body, fail, ok, queryParam, requireMethod } from '../_lib/http'
import { requireAdmin } from '../_lib/auth'
import {
  ensureUniqueSlug,
  listProducts,
  normalizeProductInput,
  replacePhotos,
  slugify,
} from '../_lib/products'

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    const sql = db()

    // Liste publique (produits actifs) ou liste admin complète (?all=1)
    if (req.method === 'GET') {
      const wantsAll = queryParam(req.query.all) === '1' || queryParam(req.query.all) === 'true'
      if (wantsAll) requireAdmin(req)
      const products = await listProducts(sql, wantsAll)
      return ok(res, products)
    }

    requireMethod(req, 'POST')
    requireAdmin(req)

    const input = normalizeProductInput(body(req))
    if (!input.name) throw new HttpError(400, 'Le nom du produit est obligatoire.')

    const rawSlug = String(body<{ slug?: string }>(req).slug ?? '')
    const slug = await ensureUniqueSlug(sql, slugify(rawSlug || input.name))

    const inserted = await sql.query(
      `insert into products (slug, name, color, price, capacity, power, cables, active, sort_order)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       returning id`,
      [
        slug,
        input.name,
        input.color,
        input.price,
        input.capacity,
        input.power,
        input.cables,
        input.active,
        input.sortOrder,
      ]
    )
    const productId = inserted[0].id
    await replacePhotos(sql, productId, input.photos)

    const products = await listProducts(sql, true)
    const created = products.find((p) => p.id === productId)
    return ok(res, created, 201)
  } catch (error) {
    return fail(res, error)
  }
}
