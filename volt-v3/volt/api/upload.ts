import type { VercelRequest, VercelResponse } from '@vercel/node'
import { db, HttpError } from './_lib/db'
import { body, fail, ok, requireMethod } from './_lib/http'
import { requireAdmin } from './_lib/auth'

// Taille maximale acceptée côté fonction (les images sont compressées dans le navigateur).
const MAX_BASE64_LENGTH = 7_000_000 // ~5,2 Mo décodés

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    requireMethod(req, 'POST')
    requireAdmin(req)
    const sql = db()

    const { contentType, dataBase64 } = body<{
      filename?: string
      contentType?: string
      dataBase64?: string
    }>(req)

    if (!dataBase64 || typeof dataBase64 !== 'string') {
      throw new HttpError(400, 'Image manquante (dataBase64).')
    }
    if (dataBase64.length > MAX_BASE64_LENGTH) {
      throw new HttpError(413, 'Image trop volumineuse après compression.')
    }
    const type = /^image\/(jpeg|jpg|png|webp|gif)$/i.test(contentType ?? '')
      ? contentType!.toLowerCase().replace('jpg', 'jpeg')
      : 'image/jpeg'

    // Vérifie que le contenu est bien du base64 exploitable.
    let buffer: Buffer
    try {
      buffer = Buffer.from(dataBase64, 'base64')
    } catch {
      throw new HttpError(400, 'Données image illisibles.')
    }
    if (buffer.length < 64) throw new HttpError(400, 'Image vide ou invalide.')

    const inserted = await sql.query(
      `insert into images (content_type, data_base64, size_bytes)
       values ($1, $2, $3)
       returning id`,
      [type, dataBase64, buffer.length]
    )
    const id = inserted[0].id

    return ok(res, { id, url: `/api/images/${id}` }, 201)
  } catch (error) {
    return fail(res, error)
  }
}
