import type { VercelRequest, VercelResponse } from '@vercel/node'
import { db } from '../_lib/db'
import { queryParam } from '../_lib/http'

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    const sql = db()
    const id = queryParam(req.query.id)
    if (!id) {
      res.status(400).end('Identifiant manquant')
      return
    }

    const rows = await sql.query(
      `select content_type, data_base64 from images where id = $1::uuid limit 1`,
      [id]
    )
    const image = rows[0]
    if (!image) {
      res.status(404).end('Image introuvable')
      return
    }

    const buffer = Buffer.from(String(image.data_base64), 'base64')
    res.setHeader('Content-Type', image.content_type || 'image/jpeg')
    // Les images sont immuables (nouvel identifiant à chaque upload).
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable')
    res.setHeader('Content-Length', buffer.length)
    res.status(200).send(buffer)
  } catch (error) {
    console.error('[image] erreur :', error)
    res.status(500).end('Erreur image')
  }
}
