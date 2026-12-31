import type { VercelRequest, VercelResponse } from '@vercel/node'
import { sql, initError } from './_lib/db'

export default async function handler(_req: VercelRequest, res: VercelResponse) {
  let dbOk = false
  let dbError: string | null = null
  if (sql) {
    try {
      await sql`select 1`
      dbOk = true
    } catch (error) {
      dbError = error instanceof Error ? error.message : String(error)
      console.error('[health] connexion Neon impossible :', error)
    }
  }
  return res.status(200).json({
    ok: true,
    db: dbOk,
    configured: Boolean(process.env.DATABASE_URL),
    initError,
    dbError,
    time: new Date().toISOString(),
  })
}
