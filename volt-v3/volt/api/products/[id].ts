import type { VercelRequest, VercelResponse } from '@vercel/node'
import { db, HttpError } from '../_lib/db'
import { body, fail, ok, queryParam } from '../_lib/http'
import { requireAdmin } from '../_lib/auth'
import {
  ensureUniqueSlug,
  getProduct,
  normalizeProductInput,
  replacePhotos,
  slugify,
} from '../_lib/products'

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    const sql = db()
    const id = queryParam(req.query.id)
    if (!id) throw new HttpError(400, 'Identifiant produit manquant.')

    const existing = await getProduct(sql, id)
    if (!existing) throw new HttpError(404, 'Produit introuvable.')

    // Lecture publique d'un produit
    if (req.method === 'GET') {
      return ok(res, existing)
    }

    requireAdmin(req)

    if (req.method === 'DELETE') {
      await sql.query(`delete from products where id = $1::uuid`, [id])
      return ok(res, { deleted: true, id })
    }

    if (req.method === 'PUT' || req.method === 'PATCH') {
      const raw = body<Record<string, unknown>>(req)
      // En PATCH, on fusionne avec l'existant ; en PUT, le formulaire envoie tout.
      const merged =
        req.method === 'PATCH'
          ? {
              slug: existing.slug,
              name: existing.name,
              color: existing.color,
              price: existing.price,
              capacity: existing.capacity,
              power: existing.power,
              cables: existing.cables,
              active: existing.active,
              sortOrder: existing.sortOrder,
              photos: existing.photos,
              ...raw,
            }
          : raw

      const input = normalizeProductInput(merged as never)
      if (!input.name) throw new HttpError(400, 'Le nom du produit est obligatoire.')

      const slug = await ensureUniqueSlug(
        sql,
        slugify(String((merged as { slug?: string }).slug || input.name)),
        id
      )

      await sql.query(
        `update products
           set slug = $2, name = $3, color = $4, price = $5, capacity = $6,
               power = $7, cables = $8, active = $9, sort_order = $10, updated_at = now()
         where id = $1::uuid`,
        [
          id,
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

      if (Array.isArray((merged as { photos?: unknown }).photos)) {
        await replacePhotos(sql, id, input.photos)
      }

      const updated = await getProduct(sql, id)
      return ok(res, updated)
    }

    throw new HttpError(405, 'Méthode non autorisée.')
  } catch (error) {
    return fail(res, error)
  }
}
