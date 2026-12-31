import type { VercelRequest, VercelResponse } from '@vercel/node'
import { db, HttpError } from '../_lib/db'
import { body, fail, ok, queryParam } from '../_lib/http'
import { requireAdmin } from '../_lib/auth'

const ALLOWED_STATUSES = ['nouvelle', 'confirmee', 'en_preparation', 'livree', 'annulee']

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    if (req.method !== 'PATCH' && req.method !== 'PUT') {
      throw new HttpError(405, 'Méthode non autorisée.')
    }
    requireAdmin(req)

    const sql = db()
    const id = queryParam(req.query.id)
    const { status } = body<{ status?: string }>(req)

    if (!id) throw new HttpError(400, 'Identifiant commande manquant.')
    if (!status || !ALLOWED_STATUSES.includes(status)) {
      throw new HttpError(400, `Statut invalide. Autorisés : ${ALLOWED_STATUSES.join(', ')}`)
    }

    const rows = await sql.query(
      `update orders set status = $2 where id = $1::uuid returning id, code, status`,
      [id, status]
    )
    if (rows.length === 0) throw new HttpError(404, 'Commande introuvable.')

    return ok(res, rows[0])
  } catch (error) {
    return fail(res, error)
  }
}
