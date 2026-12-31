import type { VercelRequest, VercelResponse } from '@vercel/node'
import { sql } from './_lib/db'

export default async function handler(_req: VercelRequest, res: VercelResponse) {
  let dbOk = false
  if (sql) {
    try {
      await sql`select 1`
      dbOk = true
    } catch (error) {
      console.error('[health] connexion Neon impossible :', error)
    }
  }
  return res.status(200).json({
    ok: true,
    db: dbOk,
    configured: Boolean(sql),
    time: new Date().toISOString(),
  })
}
